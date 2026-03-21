import type { EnrichedWartungsprotokolle, EnrichedWerkzeugausgabe, EnrichedWerkzeugzuweisungen } from '@/types/enriched';
import type { Mitarbeiter, Wartungsprotokolle, Werkzeugausgabe, Werkzeuge, Werkzeugzuweisungen } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function resolveDisplay(url: unknown, map: Map<string, any>, ...fields: string[]): string {
  if (!url) return '';
  const id = extractRecordId(url);
  if (!id) return '';
  const r = map.get(id);
  if (!r) return '';
  return fields.map(f => String(r.fields[f] ?? '')).join(' ').trim();
}

interface WerkzeugausgabeMaps {
  werkzeugeMap: Map<string, Werkzeuge>;
  mitarbeiterMap: Map<string, Mitarbeiter>;
}

export function enrichWerkzeugausgabe(
  werkzeugausgabe: Werkzeugausgabe[],
  maps: WerkzeugausgabeMaps
): EnrichedWerkzeugausgabe[] {
  return werkzeugausgabe.map(r => ({
    ...r,
    werkzeugName: resolveDisplay(r.fields.werkzeug, maps.werkzeugeMap, 'werkzeugname'),
    mitarbeiterName: resolveDisplay(r.fields.mitarbeiter, maps.mitarbeiterMap, 'vorname', 'nachname'),
  }));
}

interface WerkzeugzuweisungenMaps {
  werkzeugeMap: Map<string, Werkzeuge>;
  mitarbeiterMap: Map<string, Mitarbeiter>;
}

export function enrichWerkzeugzuweisungen(
  werkzeugzuweisungen: Werkzeugzuweisungen[],
  maps: WerkzeugzuweisungenMaps
): EnrichedWerkzeugzuweisungen[] {
  return werkzeugzuweisungen.map(r => ({
    ...r,
    werkzeugName: resolveDisplay(r.fields.werkzeug, maps.werkzeugeMap, 'werkzeugname'),
    mitarbeiterName: resolveDisplay(r.fields.mitarbeiter, maps.mitarbeiterMap, 'vorname', 'nachname'),
  }));
}

interface WartungsprotokolleMaps {
  werkzeugeMap: Map<string, Werkzeuge>;
}

export function enrichWartungsprotokolle(
  wartungsprotokolle: Wartungsprotokolle[],
  maps: WartungsprotokolleMaps
): EnrichedWartungsprotokolle[] {
  return wartungsprotokolle.map(r => ({
    ...r,
    werkzeugName: resolveDisplay(r.fields.werkzeug, maps.werkzeugeMap, 'werkzeugname'),
  }));
}
