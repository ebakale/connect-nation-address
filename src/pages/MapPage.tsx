// The shared map: one map for every area a person works in, with a layer for
// each kind of thing (src/lib/mapLayers.ts). The layers switched on are kept
// in the address (?layers=incidents,units), so a link shows the same map.
import { useMemo } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { StaffLayout } from '@/components/staff/StaffLayout';
import { SharedMap } from '@/components/map/SharedMap';
import { useAuth } from '@/hooks/useAuth';
import { useMyUnits } from '@/components/unit/useMyUnits';
import { useUserRole } from '@/hooks/useUserRole';
import { useStaffMenuState } from '@/hooks/useStaffMenu';
import { hasStaffWork } from '@/lib/staffMenu';
import { buildMapLayers, type MapLayerKey } from '@/lib/mapLayers';

import { FIELD_AGENT_ROLES, POLICE_ROLES, POSTAL_ROLES, REGISTRY_ROLES, areaOfRoles, citiesInArea } from '@/lib/roleArea';
const MapPage = () => {
  const { t } = useTranslation();
  const { scopesByRole, roles, rolesReady } = useUserRole();
  const { user } = useAuth();
  const { areas, ready } = useStaffMenuState();
  const [searchParams, setSearchParams] = useSearchParams();
  const layers = useMemo(() => buildMapLayers(areas), [areas]);

  const asked = searchParams.get('layers');
  // Every layer the person may see is on until they choose otherwise
  const enabled = asked === null
    ? layers.map((l) => l.key)
    : layers.map((l) => l.key).filter((key) => asked.split(',').includes(key));

  const setEnabled = (keys: MapLayerKey[]) =>
    setSearchParams((params) => {
      params.set('layers', keys.join(','));
      return params;
    }, { replace: true });

  // The city or region of the person's emergency roles only (src/lib/roleArea.ts)
  const area = areaOfRoles(scopesByRole, POLICE_ROLES);
  const cities = useMemo(() => citiesInArea(area), [area]);
  // A crew works where its unit does, whatever area the person's own role has
  const isCrew = roles.includes('police_operator') && !roles.some((r) => r === 'police_dispatcher' || r === 'police_supervisor');
  const units = useMyUnits(isCrew ? user?.id : undefined);
  const unitTown = units.data?.[0]?.coverage_city ?? units.data?.[0]?.coverage_region ?? null;
  // The map opens once, so it waits for the unit
  const placeKnown = rolesReady && (!isCrew || !units.isPending);
  // Where the map opens: the unit's town, or the area of the person's police, postal or registry role
  const focus = unitTown ?? areaOfRoles(scopesByRole, [...POLICE_ROLES, ...POSTAL_ROLES, ...REGISTRY_ROLES, ...FIELD_AGENT_ROLES])?.scope_value ?? null;

  // Citizens have no staff map: their home is the ConEG app
  if (ready && !hasStaffWork(areas)) return <Navigate to="/citizen" replace />;

  return (
    <StaffLayout title={t('staffMenu.map')} activeItemId="work:map">
      <h2 className="sr-only">{t('sharedMap.heading')}</h2>
      {ready && placeKnown && (
        <SharedMap
          layers={layers}
          enabled={enabled}
          onEnabledChange={setEnabled}
          cities={cities}
          focus={focus}
          className="h-[calc(100dvh-7.5rem)] min-h-[420px]"
        />
      )}
    </StaffLayout>
  );
};

export default MapPage;
