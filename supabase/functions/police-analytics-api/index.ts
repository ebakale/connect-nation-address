import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.7.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const caller = await requireCaller(req, ['admin', 'police_supervisor']);
    if (caller instanceof Response) return caller;

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { timeRange = "7d" } = await req.json().catch(() => ({}));

    // Calculate date range
    const now = new Date();
    let startDate: Date;
    switch (timeRange) {
      case "30d":
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      case "90d":
        startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
        break;
      case "180d":
        startDate = new Date(now.getTime() - 180 * 24 * 60 * 60 * 1000);
        break;
      case "360d":
        startDate = new Date(now.getTime() - 360 * 24 * 60 * 60 * 1000);
        break;
      default:
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    }

    console.log(`Fetching analytics for time range: ${timeRange}, from ${startDate.toISOString()}`);

    // Supervisors get the figures of their own service; system admins and the
    // centre manager, those of every service (migration 20270108120000)
    const [{ data: callerRoles }, { data: callerServices, error: servicesError }] = await Promise.all([
      supabase.from("user_roles").select("role, service").eq("user_id", caller.userId),
      supabase.rpc("emergency_services_of", { p_user: caller.userId }),
    ]);
    if (servicesError) throw servicesError;
    const everyService = (callerRoles ?? []).some((r: { role: string; service: string | null }) =>
      r.role === "admin" || r.role === "police_dispatcher" || r.service === "centre");
    const services: string[] = everyService ? ["police", "fire", "ambulance"] : callerServices ?? [];

    // Fetch incidents data
    const { data: incidents, error: incidentsError } = await supabase
      .from("emergency_incidents")
      .select("*")
      .overlaps("services", services)
      .gte("created_at", startDate.toISOString());

    if (incidentsError) {
      console.error("Error fetching incidents:", incidentsError);
      throw incidentsError;
    }

    // Fetch units data
    const { data: units, error: unitsError } = await supabase
      .from("emergency_units")
      .select("*")
      .in("service", services);

    if (unitsError) {
      console.error("Error fetching units:", unitsError);
      throw unitsError;
    }

    // Process incident statistics
    const total = incidents?.length || 0;
    const pending = incidents?.filter(i => 
      ["reported", "dispatched", "responding", "on_scene"].includes(i.status)
    ).length || 0;
    const resolved = incidents?.filter(i => 
      ["resolved", "closed"].includes(i.status)
    ).length || 0;
    const critical = incidents?.filter(i => i.priority_level === 1).length || 0;

    // Group by emergency type
    const byTypeMap = new Map<string, number>();
    incidents?.forEach(i => {
      const type = i.emergency_type || "other";
      byTypeMap.set(type, (byTypeMap.get(type) || 0) + 1);
    });

    const typeColors: Record<string, string> = {
      traffic: "#3b82f6",
      theft: "#ef4444",
      domestic: "#f59e0b",
      police: "#10b981",
      fire: "#f97316",
      medical: "#ec4899",
      rescue: "#8b5cf6",
      other: "#6b7280"
    };

    const byType = Array.from(byTypeMap.entries()).map(([name, value]) => ({
      name,
      value,
      color: typeColors[name] || "#6b7280"
    })).sort((a, b) => b.value - a.value);

    // Group by priority
    const byPriorityMap = new Map<number, number>();
    incidents?.forEach(i => {
      const priority = i.priority_level || 3;
      byPriorityMap.set(priority, (byPriorityMap.get(priority) || 0) + 1);
    });

    const priorityNames: Record<number, string> = {
      1: "critical",
      2: "high",
      3: "medium",
      4: "low",
      5: "low"
    };

    const byPriority = [1, 2, 3, 4].map(level => ({
      name: priorityNames[level] || "unknown",
      value: byPriorityMap.get(level) || 0
    }));

    // Generate timeline data (daily counts)
    const timelineMap = new Map<string, { incidents: number; resolved: number }>();
    const daysInRange = Math.ceil((now.getTime() - startDate.getTime()) / (24 * 60 * 60 * 1000));
    
    for (let i = 0; i < Math.min(daysInRange, 30); i++) {
      const date = new Date(startDate.getTime() + i * 24 * 60 * 60 * 1000);
      const dateStr = date.toISOString().split("T")[0];
      timelineMap.set(dateStr, { incidents: 0, resolved: 0 });
    }

    incidents?.forEach(i => {
      const dateStr = new Date(i.created_at).toISOString().split("T")[0];
      if (timelineMap.has(dateStr)) {
        const entry = timelineMap.get(dateStr)!;
        entry.incidents++;
        if (["resolved", "closed"].includes(i.status)) {
          entry.resolved++;
        }
      }
    });

    const timeline = Array.from(timelineMap.entries())
      .map(([date, data]) => ({ date, ...data }))
      .sort((a, b) => a.date.localeCompare(b.date));

    // Process units statistics
    const activeUnits = units?.filter(u => u.status !== "offline").length || 0;
    const availableUnits = units?.filter(u => u.status === "available").length || 0;
    const busyUnits = units?.filter(u => 
      ["dispatched", "en_route", "on_scene", "busy"].includes(u.status)
    ).length || 0;

    // Unit performance: incidents each unit was assigned to, and how many of
    // those are resolved or closed (real counts, no estimate)
    const unitIncidentMap = new Map<string, { incidents: number; resolved: number }>();
    incidents?.forEach(i => {
      if (i.assigned_units && Array.isArray(i.assigned_units)) {
        const isResolved = ["resolved", "closed"].includes(i.status);
        i.assigned_units.forEach((unitId: string) => {
          const entry = unitIncidentMap.get(unitId) || { incidents: 0, resolved: 0 };
          entry.incidents++;
          if (isResolved) entry.resolved++;
          unitIncidentMap.set(unitId, entry);
        });
      }
    });

    const unitPerformance = (units ?? []).map(u => {
      // Incidents keep units by code; some older ones, by id
      const byCode = unitIncidentMap.get(u.unit_code), byId = unitIncidentMap.get(u.id);
      const counts = {
        incidents: (byCode?.incidents ?? 0) + (byId?.incidents ?? 0),
        resolved: (byCode?.resolved ?? 0) + (byId?.resolved ?? 0),
      };
      return {
        unit: u.unit_name || u.unit_code,
        incidents: counts.incidents,
        resolved: counts.resolved,
        resolutionRate: counts.incidents > 0 ? Math.round((counts.resolved / counts.incidents) * 100) : null,
      };
    }).sort((a, b) => b.incidents - a.incidents).slice(0, 10);

    // Geographic breakdown
    const regionMap = new Map<string, { incidents: number; responseTimes: number[] }>();
    const cityMap = new Map<string, { incidents: number; resolved: number }>();

    incidents?.forEach(i => {
      // By region
      const region = i.region || "Unknown";
      if (!regionMap.has(region)) {
        regionMap.set(region, { incidents: 0, responseTimes: [] });
      }
      const regionData = regionMap.get(region)!;
      regionData.incidents++;
      
      // Calculate response time if available
      if (i.responded_at && i.reported_at) {
        const responseTime = (new Date(i.responded_at).getTime() - new Date(i.reported_at).getTime()) / 60000;
        if (responseTime > 0 && responseTime < 120) {
          regionData.responseTimes.push(responseTime);
        }
      }

      // By city
      const city = i.city || "Unknown";
      if (!cityMap.has(city)) {
        cityMap.set(city, { incidents: 0, resolved: 0 });
      }
      const cityData = cityMap.get(city)!;
      cityData.incidents++;
      if (["resolved", "closed"].includes(i.status)) {
        cityData.resolved++;
      }
    });

    const byRegion = Array.from(regionMap.entries())
      .map(([region, data]) => ({
        region,
        incidents: data.incidents,
        responseTime: data.responseTimes.length > 0
          ? Math.round(data.responseTimes.reduce((a, b) => a + b, 0) / data.responseTimes.length * 10) / 10
          : 0
      }))
      .sort((a, b) => b.incidents - a.incidents)
      .slice(0, 10);

    const byCity = Array.from(cityMap.entries())
      .map(([city, data]) => ({
        city,
        incidents: data.incidents,
        resolved: data.resolved
      }))
      .sort((a, b) => b.incidents - a.incidents)
      .slice(0, 10);

    // Calculate performance metrics
    const allResponseTimes: number[] = [];
    incidents?.forEach(i => {
      if (i.responded_at && i.reported_at) {
        const responseTime = (new Date(i.responded_at).getTime() - new Date(i.reported_at).getTime()) / 60000;
        if (responseTime > 0 && responseTime < 120) {
          allResponseTimes.push(responseTime);
        }
      }
    });

    const avgResponseTime = allResponseTimes.length > 0
      ? Math.round(allResponseTimes.reduce((a, b) => a + b, 0) / allResponseTimes.length * 10) / 10
      : 0;

    const resolutionRate = total > 0 ? Math.round((resolved / total) * 1000) / 10 : 0;
    const unitUtilization = units?.length > 0 
      ? Math.round((busyUnits / units.length) * 1000) / 10 
      : 0;

    const analyticsData = {
      incidents: {
        total,
        pending,
        resolved,
        critical,
        timeline,
        byType,
        byPriority
      },
      units: {
        active: activeUnits,
        available: availableUnits,
        busy: busyUnits,
        performance: unitPerformance
      },
      geographic: {
        byRegion,
        byCity
      },
      performance: {
        avgResponseTime,
        resolutionRate,
        unitUtilization
      },
      lastUpdated: new Date().toISOString()
    };

    console.log("Analytics data generated successfully");

    return new Response(JSON.stringify(analyticsData), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error("Error in police-analytics-api:", error);
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

// --- Caller check -----------------------------------------------------------
// Verifies the caller's login (and role, when allowedRoles is given) before the
// function does any work. With allowInternal, other edge functions calling with
// the service-role key are accepted too. Kept inside this file because each
// edge function is deployed on its own.
async function requireCaller(
  req: Request,
  allowedRoles: string[] | null,
  options: { allowInternal?: boolean } = {},
): Promise<{ userId: string | null; internal: boolean } | Response> {
  const deny = (status: number, error: string) =>
    new Response(JSON.stringify({ error }), {
      status,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '').trim();
  if (!token) return deny(401, 'Unauthorized');
  if (options.allowInternal && serviceKey && token === serviceKey) {
    return { userId: null, internal: true };
  }

  const admin = createClient(Deno.env.get('SUPABASE_URL') ?? '', serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: { user }, error } = await admin.auth.getUser(token);
  if (error || !user) return deny(401, 'Unauthorized');

  if (allowedRoles) {
    const { data: roles, error: rolesError } = await admin
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id);
    if (rolesError) return deny(500, 'Could not verify permissions');
    if (!roles?.some((r: { role: string }) => allowedRoles.includes(r.role))) {
      return deny(403, 'Insufficient permissions');
    }
  }
  return { userId: user.id, internal: false };
}
