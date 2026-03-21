import { useState, useEffect, useMemo, useCallback } from 'react';
import type { Werkzeuge, Mitarbeiter, Werkzeugausgabe, Werkzeugzuweisungen, Wartungsprotokolle } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';

export function useDashboardData() {
  const [werkzeuge, setWerkzeuge] = useState<Werkzeuge[]>([]);
  const [mitarbeiter, setMitarbeiter] = useState<Mitarbeiter[]>([]);
  const [werkzeugausgabe, setWerkzeugausgabe] = useState<Werkzeugausgabe[]>([]);
  const [werkzeugzuweisungen, setWerkzeugzuweisungen] = useState<Werkzeugzuweisungen[]>([]);
  const [wartungsprotokolle, setWartungsprotokolle] = useState<Wartungsprotokolle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchAll = useCallback(async () => {
    setError(null);
    try {
      const [werkzeugeData, mitarbeiterData, werkzeugausgabeData, werkzeugzuweisungenData, wartungsprotokolleData] = await Promise.all([
        LivingAppsService.getWerkzeuge(),
        LivingAppsService.getMitarbeiter(),
        LivingAppsService.getWerkzeugausgabe(),
        LivingAppsService.getWerkzeugzuweisungen(),
        LivingAppsService.getWartungsprotokolle(),
      ]);
      setWerkzeuge(werkzeugeData);
      setMitarbeiter(mitarbeiterData);
      setWerkzeugausgabe(werkzeugausgabeData);
      setWerkzeugzuweisungen(werkzeugzuweisungenData);
      setWartungsprotokolle(wartungsprotokolleData);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Fehler beim Laden der Daten'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const werkzeugeMap = useMemo(() => {
    const m = new Map<string, Werkzeuge>();
    werkzeuge.forEach(r => m.set(r.record_id, r));
    return m;
  }, [werkzeuge]);

  const mitarbeiterMap = useMemo(() => {
    const m = new Map<string, Mitarbeiter>();
    mitarbeiter.forEach(r => m.set(r.record_id, r));
    return m;
  }, [mitarbeiter]);

  return { werkzeuge, setWerkzeuge, mitarbeiter, setMitarbeiter, werkzeugausgabe, setWerkzeugausgabe, werkzeugzuweisungen, setWerkzeugzuweisungen, wartungsprotokolle, setWartungsprotokolle, loading, error, fetchAll, werkzeugeMap, mitarbeiterMap };
}