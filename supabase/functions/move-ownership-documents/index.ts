// Moves the ownership documents sent before 20270106120000 from the public photo
// bucket (address-photos/proof-documents/<person>/) to the private
// ownership-documents bucket. For administrators, from the admin panel. Moves a
// batch and says whether more are left; safe to run again at any time.
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const answer = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const PUBLIC_BUCKET = "address-photos";
const PRIVATE_BUCKET = "ownership-documents";
const FOLDER = "proof-documents";
const BATCH = 40;
const PAGE = 100;

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const supabase = createClient(Deno.env.get("SUPABASE_URL") ?? "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "", {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const token = (req.headers.get("Authorization") ?? "").replace("Bearer ", "");
    const { data: { user } } = await supabase.auth.getUser(token);
    if (!user) return answer({ error: "Unauthorized" }, 401);
    const { data: roles, error: rolesError } = await supabase.from("user_roles").select("role").eq("user_id", user.id).eq("role", "admin");
    if (rolesError) throw rolesError;
    if (!roles?.length) return answer({ error: "Administrators only" }, 403);

    const publicFiles = supabase.storage.from(PUBLIC_BUCKET);
    const privateFiles = supabase.storage.from(PRIVATE_BUCKET);
    let moved = 0;
    let failed = 0;

    const move = async (person: string, name: string) => {
      const from = `${FOLDER}/${person}/${name}`;
      const to = `${person}/moved-${name}`;
      const { data: file, error: readError } = await publicFiles.download(from);
      if (readError || !file) throw readError ?? new Error("Empty file");
      const { error: writeError } = await privateFiles.upload(to, file, { contentType: file.type, upsert: true });
      if (writeError) throw writeError;
      const { error: rowError } = await supabase.from("address_requests")
        .update({ proof_path: to, proof_of_ownership_url: null })
        .eq("requester_id", person)
        .eq("proof_of_ownership_url", publicFiles.getPublicUrl(from).data.publicUrl);
      if (rowError) throw rowError;
      // The public copy goes last, when the private one is stored and in use
      const { error: removeError } = await publicFiles.remove([from]);
      if (removeError) throw removeError;
    };

    // One folder per person. Read them all first: moving files empties folders
    const people: string[] = [];
    for (let offset = 0; ; offset += PAGE) {
      const { data, error } = await publicFiles.list(FOLDER, { limit: PAGE, offset });
      if (error) throw error;
      people.push(...(data ?? []).map((entry) => entry.name));
      if ((data ?? []).length < PAGE) break;
    }

    for (const person of people) {
      const { data: files, error } = await publicFiles.list(`${FOLDER}/${person}`, { limit: PAGE });
      if (error) throw error;
      for (const file of files ?? []) {
        if (moved + failed >= BATCH) return answer({ moved, failed, more: true });
        try {
          await move(person, file.name);
          moved++;
        } catch (e) {
          console.error("Document not moved:", e);
          failed++;
        }
      }
      if ((files ?? []).length === PAGE) return answer({ moved, failed, more: true });
    }
    return answer({ moved, failed, more: false });
  } catch (error) {
    console.error("move-ownership-documents:", error);
    return answer({ error: "The documents could not be moved" }, 500);
  }
});
