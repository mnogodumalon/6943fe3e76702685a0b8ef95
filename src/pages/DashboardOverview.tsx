import { useState, useMemo } from 'react';
import { useDashboardData } from '@/hooks/useDashboardData';
import { enrichWerkzeugausgabe, enrichWerkzeugzuweisungen, enrichWartungsprotokolle } from '@/lib/enrich';
import type { EnrichedWerkzeugzuweisungen, EnrichedWartungsprotokolle } from '@/types/enriched';
import type { Werkzeuge, Werkzeugausgabe, Werkzeugzuweisungen, Wartungsprotokolle } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { LivingAppsService, createRecordUrl, extractRecordId } from '@/services/livingAppsService';
import { formatDate, formatCurrency } from '@/lib/formatters';
import { AI_PHOTO_SCAN, AI_PHOTO_LOCATION } from '@/config/ai-features';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { StatCard } from '@/components/StatCard';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { WerkzeugeDialog } from '@/components/dialogs/WerkzeugeDialog';
import { WerkzeugausgabeDialog } from '@/components/dialogs/WerkzeugausgabeDialog';
import { WerkzeugzuweisungenDialog } from '@/components/dialogs/WerkzeugzuweisungenDialog';
import { WartungsprotokolleDialog } from '@/components/dialogs/WartungsprotokolleDialog';
import {
  IconAlertCircle, IconPlus, IconPencil, IconTrash, IconSearch,
  IconTool, IconTools, IconUsers, IconArrowRight, IconArrowLeft,
  IconAlertTriangle, IconCalendar, IconPackage, IconClipboardList,
  IconCheck,
} from '@tabler/icons-react';

// ─── Status helpers ──────────────────────────────────────────────────────────

function getZustandColor(key: string | undefined): string {
  switch (key) {
    case 'neu': return 'bg-emerald-100 text-emerald-800';
    case 'sehr_gut': return 'bg-green-100 text-green-800';
    case 'gut': return 'bg-lime-100 text-lime-800';
    case 'befriedigend': return 'bg-amber-100 text-amber-800';
    case 'reparaturbeduerftig': return 'bg-orange-100 text-orange-800';
    case 'defekt': return 'bg-red-100 text-red-800';
    default: return 'bg-muted text-muted-foreground';
  }
}

function getKategorieColor(key: string | undefined): string {
  switch (key) {
    case 'messwerkzeug': return 'bg-blue-100 text-blue-700';
    case 'pruefgeraet': return 'bg-violet-100 text-violet-700';
    case 'elektrowerkzeug': return 'bg-yellow-100 text-yellow-800';
    case 'handwerkzeug': return 'bg-orange-100 text-orange-700';
    case 'leiter_geruest': return 'bg-cyan-100 text-cyan-700';
    case 'kabel_leitungen': return 'bg-indigo-100 text-indigo-700';
    default: return 'bg-muted text-muted-foreground';
  }
}

function isOverdue(dateStr: string | undefined): boolean {
  if (!dateStr) return false;
  return new Date(dateStr) < new Date();
}

// ─── Main Dashboard ───────────────────────────────────────────────────────────

export default function DashboardOverview() {
  const {
    werkzeuge, mitarbeiter, werkzeugausgabe, werkzeugzuweisungen, wartungsprotokolle,
    werkzeugeMap, mitarbeiterMap,
    loading, error, fetchAll,
  } = useDashboardData();

  const enrichedWerkzeugausgabe = enrichWerkzeugausgabe(werkzeugausgabe, { werkzeugeMap, mitarbeiterMap });
  const enrichedWerkzeugzuweisungen = enrichWerkzeugzuweisungen(werkzeugzuweisungen, { werkzeugeMap, mitarbeiterMap });
  const enrichedWartungsprotokolle = enrichWartungsprotokolle(wartungsprotokolle, { werkzeugeMap });

  // ── UI State ──
  const [activeTab, setActiveTab] = useState<'werkzeuge' | 'zuweisungen' | 'ausgabe' | 'wartung'>('werkzeuge');
  const [search, setSearch] = useState('');
  const [kategFilter, setKategFilter] = useState<string>('alle');

  // Werkzeuge dialog
  const [werkzeugDialog, setWerkzeugDialog] = useState(false);
  const [editWerkzeug, setEditWerkzeug] = useState<Werkzeuge | null>(null);
  const [deleteWerkzeug, setDeleteWerkzeug] = useState<Werkzeuge | null>(null);

  // Ausgabe dialog
  const [ausgabeDialog, setAusgabeDialog] = useState(false);
  const [editAusgabe, setEditAusgabe] = useState<Werkzeugausgabe | null>(null);
  const [deleteAusgabe, setDeleteAusgabe] = useState<Werkzeugausgabe | null>(null);
  const [prefillWerkzeugId, setPrefillWerkzeugId] = useState<string | null>(null);

  // Zuweisung dialog
  const [zuweisungDialog, setZuweisungDialog] = useState(false);
  const [editZuweisung, setEditZuweisung] = useState<Werkzeugzuweisungen | null>(null);
  const [deleteZuweisung, setDeleteZuweisung] = useState<EnrichedWerkzeugzuweisungen | null>(null);

  // Wartung dialog
  const [wartungDialog, setWartungDialog] = useState(false);
  const [editWartung, setEditWartung] = useState<Wartungsprotokolle | null>(null);
  const [deleteWartung, setDeleteWartung] = useState<EnrichedWartungsprotokolle | null>(null);

  // ── Derived data ──
  // Tools currently assigned (no rueckgabedatum)
  const assignedWerkzeugIds = useMemo(() => {
    const ids = new Set<string>();
    enrichedWerkzeugzuweisungen.forEach(z => {
      if (!z.fields.rueckgabedatum) {
        const id = extractRecordId(z.fields.werkzeug);
        if (id) ids.add(id);
      }
    });
    return ids;
  }, [enrichedWerkzeugzuweisungen]);

  const activeAssignments = useMemo(
    () => enrichedWerkzeugzuweisungen.filter(z => !z.fields.rueckgabedatum),
    [enrichedWerkzeugzuweisungen]
  );

  const overdueAssignments = useMemo(
    () => activeAssignments.filter(z => isOverdue(z.fields.geplante_rueckgabe)),
    [activeAssignments]
  );

  const upcomingMaintenance = useMemo(() => {
    const in30days = new Date();
    in30days.setDate(in30days.getDate() + 30);
    return enrichedWartungsprotokolle.filter(w => {
      if (!w.fields.naechste_wartung) return false;
      const d = new Date(w.fields.naechste_wartung);
      return d <= in30days;
    });
  }, [enrichedWartungsprotokolle]);

  const defektTools = useMemo(
    () => werkzeuge.filter(w => w.fields.zustand?.key === 'defekt' || w.fields.zustand?.key === 'reparaturbeduerftig'),
    [werkzeuge]
  );

  const filteredWerkzeuge = useMemo(() => {
    return werkzeuge.filter(w => {
      const matchSearch = !search ||
        (w.fields.werkzeugname ?? '').toLowerCase().includes(search.toLowerCase()) ||
        (w.fields.hersteller ?? '').toLowerCase().includes(search.toLowerCase()) ||
        (w.fields.lagerort ?? '').toLowerCase().includes(search.toLowerCase());
      const matchKateg = kategFilter === 'alle' || w.fields.kategorie?.key === kategFilter;
      return matchSearch && matchKateg;
    });
  }, [werkzeuge, search, kategFilter]);

  const filteredZuweisungen = useMemo(() => {
    return enrichedWerkzeugzuweisungen.filter(z => {
      return !search ||
        z.werkzeugName.toLowerCase().includes(search.toLowerCase()) ||
        z.mitarbeiterName.toLowerCase().includes(search.toLowerCase());
    });
  }, [enrichedWerkzeugzuweisungen, search]);

  const filteredAusgabe = useMemo(() => {
    return enrichedWerkzeugausgabe.filter(a => {
      return !search ||
        a.werkzeugName.toLowerCase().includes(search.toLowerCase()) ||
        a.mitarbeiterName.toLowerCase().includes(search.toLowerCase());
    });
  }, [enrichedWerkzeugausgabe, search]);

  const filteredWartung = useMemo(() => {
    return enrichedWartungsprotokolle.filter(w => {
      return !search ||
        w.werkzeugName.toLowerCase().includes(search.toLowerCase()) ||
        (w.fields.beschreibung ?? '').toLowerCase().includes(search.toLowerCase());
    });
  }, [enrichedWartungsprotokolle, search]);

  // ── CRUD handlers ──
  const handleWerkzeugSubmit = async (fields: Werkzeuge['fields']) => {
    if (editWerkzeug) {
      await LivingAppsService.updateWerkzeugeEntry(editWerkzeug.record_id, fields);
    } else {
      await LivingAppsService.createWerkzeugeEntry(fields);
    }
    fetchAll();
    setEditWerkzeug(null);
  };

  const handleDeleteWerkzeug = async () => {
    if (!deleteWerkzeug) return;
    await LivingAppsService.deleteWerkzeugeEntry(deleteWerkzeug.record_id);
    fetchAll();
    setDeleteWerkzeug(null);
  };

  const handleAusgabeSubmit = async (fields: Werkzeugausgabe['fields']) => {
    if (editAusgabe) {
      await LivingAppsService.updateWerkzeugausgabeEntry(editAusgabe.record_id, fields);
    } else {
      await LivingAppsService.createWerkzeugausgabeEntry(fields);
    }
    fetchAll();
    setEditAusgabe(null);
    setPrefillWerkzeugId(null);
  };

  const handleDeleteAusgabe = async () => {
    if (!deleteAusgabe) return;
    await LivingAppsService.deleteWerkzeugausgabeEntry(deleteAusgabe.record_id);
    fetchAll();
    setDeleteAusgabe(null);
  };

  const handleZuweisungSubmit = async (fields: Werkzeugzuweisungen['fields']) => {
    if (editZuweisung) {
      await LivingAppsService.updateWerkzeugzuweisungenEntry(editZuweisung.record_id, fields);
    } else {
      await LivingAppsService.createWerkzeugzuweisungenEntry(fields);
    }
    fetchAll();
    setEditZuweisung(null);
  };

  const handleDeleteZuweisung = async () => {
    if (!deleteZuweisung) return;
    await LivingAppsService.deleteWerkzeugzuweisungenEntry(deleteZuweisung.record_id);
    fetchAll();
    setDeleteZuweisung(null);
  };

  const handleWartungSubmit = async (fields: Wartungsprotokolle['fields']) => {
    if (editWartung) {
      await LivingAppsService.updateWartungsprotokolleEntry(editWartung.record_id, fields);
    } else {
      await LivingAppsService.createWartungsprotokolleEntry(fields);
    }
    fetchAll();
    setEditWartung(null);
  };

  const handleDeleteWartung = async () => {
    if (!deleteWartung) return;
    await LivingAppsService.deleteWartungsprotokolleEntry(deleteWartung.record_id);
    fetchAll();
    setDeleteWartung(null);
  };

  if (loading) return <DashboardSkeleton />;
  if (error) return <DashboardError error={error} onRetry={fetchAll} />;

  const kategorien = ['alle', 'messwerkzeug', 'pruefgeraet', 'elektrowerkzeug', 'handwerkzeug', 'leiter_geruest', 'kabel_leitungen', 'sonstiges'];
  const kategorienLabels: Record<string, string> = {
    alle: 'Alle', messwerkzeug: 'Messwerkzeug', pruefgeraet: 'Prüfgerät',
    elektrowerkzeug: 'Elektrowerkzeug', handwerkzeug: 'Handwerkzeug',
    leiter_geruest: 'Leiter/Gerüst', kabel_leitungen: 'Kabel/Leitungen', sonstiges: 'Sonstiges',
  };

  return (
    <div className="space-y-6">
      {/* ── KPI Strip ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          title="Werkzeuge"
          value={String(werkzeuge.length)}
          description="Gesamt im Bestand"
          icon={<IconTool size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Ausgegeben"
          value={String(assignedWerkzeugIds.size)}
          description={`${overdueAssignments.length > 0 ? `${overdueAssignments.length} überfällig` : 'Aktive Zuweisungen'}`}
          icon={<IconArrowRight size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Wartung fällig"
          value={String(upcomingMaintenance.length)}
          description="In den nächsten 30 Tagen"
          icon={<IconTools size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Defekt/Reparatur"
          value={String(defektTools.length)}
          description="Werkzeuge außer Betrieb"
          icon={<IconAlertTriangle size={18} className="text-muted-foreground" />}
        />
      </div>

      {/* ── Alerts ── */}
      {(overdueAssignments.length > 0 || upcomingMaintenance.length > 0) && (
        <div className="flex flex-col sm:flex-row gap-3">
          {overdueAssignments.length > 0 && (
            <div className="flex-1 flex items-start gap-3 p-4 rounded-2xl bg-red-50 border border-red-200">
              <IconAlertTriangle size={18} className="text-red-600 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-red-800">
                  {overdueAssignments.length} überfällige Rückgabe{overdueAssignments.length > 1 ? 'n' : ''}
                </p>
                <p className="text-xs text-red-600 mt-0.5 truncate">
                  {overdueAssignments.slice(0, 2).map(z => z.werkzeugName || 'Unbekannt').join(', ')}
                  {overdueAssignments.length > 2 ? ` +${overdueAssignments.length - 2} weitere` : ''}
                </p>
              </div>
            </div>
          )}
          {upcomingMaintenance.length > 0 && (
            <div className="flex-1 flex items-start gap-3 p-4 rounded-2xl bg-amber-50 border border-amber-200">
              <IconTools size={18} className="text-amber-700 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-amber-800">
                  {upcomingMaintenance.length} Wartung{upcomingMaintenance.length > 1 ? 'en' : ''} fällig
                </p>
                <p className="text-xs text-amber-700 mt-0.5 truncate">
                  {upcomingMaintenance.slice(0, 2).map(w => w.werkzeugName || 'Unbekannt').join(', ')}
                  {upcomingMaintenance.length > 2 ? ` +${upcomingMaintenance.length - 2} weitere` : ''}
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── Tab Navigation + Search + Add ── */}
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <div className="flex gap-1 bg-muted/50 p-1 rounded-xl flex-wrap">
          {([
            { id: 'werkzeuge', label: 'Werkzeuge', icon: IconTool, count: werkzeuge.length },
            { id: 'zuweisungen', label: 'Zuweisungen', icon: IconUsers, count: activeAssignments.length },
            { id: 'ausgabe', label: 'Ausgabe/Rückgabe', icon: IconClipboardList, count: werkzeugausgabe.length },
            { id: 'wartung', label: 'Wartung', icon: IconTools, count: wartungsprotokolle.length },
          ] as const).map(tab => (
            <button
              key={tab.id}
              onClick={() => { setActiveTab(tab.id); setSearch(''); setKategFilter('alle'); }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                activeTab === tab.id
                  ? 'bg-white shadow-sm text-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <tab.icon size={14} className="shrink-0" />
              <span className="hidden sm:inline">{tab.label}</span>
              <span className="sm:hidden">{tab.label.split('/')[0]}</span>
              <span className="text-xs bg-muted rounded-full px-1.5">{tab.count}</span>
            </button>
          ))}
        </div>

        <div className="flex gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-56">
            <IconSearch size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground shrink-0" />
            <Input
              placeholder="Suchen…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-8 h-9 text-sm"
            />
          </div>
          <Button
            size="sm"
            className="shrink-0"
            onClick={() => {
              if (activeTab === 'werkzeuge') { setEditWerkzeug(null); setWerkzeugDialog(true); }
              else if (activeTab === 'ausgabe') { setEditAusgabe(null); setAusgabeDialog(true); }
              else if (activeTab === 'zuweisungen') { setEditZuweisung(null); setZuweisungDialog(true); }
              else { setEditWartung(null); setWartungDialog(true); }
            }}
          >
            <IconPlus size={14} className="shrink-0" />
            <span className="hidden sm:inline ml-1">Neu</span>
          </Button>
        </div>
      </div>

      {/* ── Tab Content ── */}

      {/* Werkzeuge Grid */}
      {activeTab === 'werkzeuge' && (
        <div className="space-y-4">
          {/* Category filter */}
          <div className="flex gap-2 flex-wrap">
            {kategorien.map(k => (
              <button
                key={k}
                onClick={() => setKategFilter(k)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                  kategFilter === k
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-muted-foreground hover:bg-muted/70'
                }`}
              >
                {kategorienLabels[k]}
              </button>
            ))}
          </div>

          {filteredWerkzeuge.length === 0 ? (
            <EmptyState icon={<IconPackage size={48} stroke={1.5} className="text-muted-foreground" />} label="Keine Werkzeuge gefunden" />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
              {filteredWerkzeuge.map(w => {
                const isAssigned = assignedWerkzeugIds.has(w.record_id);
                const zustandKey = w.fields.zustand?.key;
                return (
                  <div key={w.record_id} className="bg-card border border-border rounded-2xl p-4 flex flex-col gap-3 overflow-hidden hover:shadow-md transition-shadow">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-sm truncate">{w.fields.werkzeugname || '—'}</p>
                        <p className="text-xs text-muted-foreground truncate">{w.fields.hersteller || ''} {w.fields.modellnummer || ''}</p>
                      </div>
                      <div className="flex gap-1 shrink-0">
                        <button
                          onClick={() => { setEditWerkzeug(w); setWerkzeugDialog(true); }}
                          className="p-1.5 rounded-lg hover:bg-accent transition-colors text-muted-foreground hover:text-foreground"
                        >
                          <IconPencil size={13} />
                        </button>
                        <button
                          onClick={() => setDeleteWerkzeug(w)}
                          className="p-1.5 rounded-lg hover:bg-destructive/10 transition-colors text-muted-foreground hover:text-destructive"
                        >
                          <IconTrash size={13} />
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {w.fields.kategorie && (
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${getKategorieColor(w.fields.kategorie.key)}`}>
                          {w.fields.kategorie.label}
                        </span>
                      )}
                      {w.fields.zustand && (
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${getZustandColor(zustandKey)}`}>
                          {w.fields.zustand.label}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      {w.fields.lagerort && (
                        <span className="truncate">📍 {w.fields.lagerort}</span>
                      )}
                    </div>

                    <div className="flex items-center justify-between mt-auto pt-2 border-t border-border/50 gap-2 flex-wrap">
                      <span className={`text-xs font-medium px-2 py-1 rounded-full flex items-center gap-1 ${
                        isAssigned ? 'bg-orange-100 text-orange-700' : 'bg-green-100 text-green-700'
                      }`}>
                        {isAssigned ? <><IconArrowRight size={11} /> Ausgegeben</> : <><IconCheck size={11} /> Verfügbar</>}
                      </span>
                      <button
                        onClick={() => {
                          setPrefillWerkzeugId(w.record_id);
                          setEditAusgabe(null);
                          setAusgabeDialog(true);
                        }}
                        className="text-xs text-primary hover:underline flex items-center gap-1 shrink-0"
                      >
                        <IconArrowRight size={12} />
                        {isAssigned ? 'Rückgabe' : 'Ausgeben'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Zuweisungen */}
      {activeTab === 'zuweisungen' && (
        <div className="space-y-2">
          {filteredZuweisungen.length === 0 ? (
            <EmptyState icon={<IconUsers size={48} stroke={1.5} className="text-muted-foreground" />} label="Keine Zuweisungen gefunden" />
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-border">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/30">
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground text-xs">Werkzeug</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground text-xs">Mitarbeiter</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground text-xs hidden sm:table-cell">Ausgabedatum</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground text-xs hidden md:table-cell">Geplante Rückgabe</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground text-xs hidden lg:table-cell">Tats. Rückgabe</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground text-xs">Status</th>
                    <th className="px-4 py-3"></th>
                  </tr>
                </thead>
                <tbody>
                  {filteredZuweisungen.map(z => {
                    const isActive = !z.fields.rueckgabedatum;
                    const overdue = isActive && isOverdue(z.fields.geplante_rueckgabe);
                    return (
                      <tr key={z.record_id} className="border-b border-border/50 hover:bg-muted/20 transition-colors">
                        <td className="px-4 py-3 font-medium truncate max-w-[150px]">{z.werkzeugName || '—'}</td>
                        <td className="px-4 py-3 text-muted-foreground truncate max-w-[130px]">{z.mitarbeiterName || '—'}</td>
                        <td className="px-4 py-3 text-muted-foreground hidden sm:table-cell whitespace-nowrap">{formatDate(z.fields.ausgabedatum)}</td>
                        <td className="px-4 py-3 hidden md:table-cell whitespace-nowrap">
                          <span className={overdue ? 'text-red-600 font-medium' : 'text-muted-foreground'}>
                            {formatDate(z.fields.geplante_rueckgabe)}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground hidden lg:table-cell whitespace-nowrap">{formatDate(z.fields.rueckgabedatum)}</td>
                        <td className="px-4 py-3">
                          {isActive ? (
                            <span className={`text-xs px-2 py-1 rounded-full font-medium ${overdue ? 'bg-red-100 text-red-700' : 'bg-orange-100 text-orange-700'}`}>
                              {overdue ? 'Überfällig' : 'Aktiv'}
                            </span>
                          ) : (
                            <span className="text-xs px-2 py-1 rounded-full font-medium bg-green-100 text-green-700">Zurückgegeben</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1 justify-end">
                            <button
                              onClick={() => { setEditZuweisung(z); setZuweisungDialog(true); }}
                              className="p-1.5 rounded-lg hover:bg-accent transition-colors text-muted-foreground hover:text-foreground"
                            >
                              <IconPencil size={13} />
                            </button>
                            <button
                              onClick={() => setDeleteZuweisung(z)}
                              className="p-1.5 rounded-lg hover:bg-destructive/10 transition-colors text-muted-foreground hover:text-destructive"
                            >
                              <IconTrash size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Ausgabe/Rückgabe */}
      {activeTab === 'ausgabe' && (
        <div className="space-y-2">
          {filteredAusgabe.length === 0 ? (
            <EmptyState icon={<IconClipboardList size={48} stroke={1.5} className="text-muted-foreground" />} label="Keine Einträge gefunden" />
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-border">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/30">
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground text-xs">Aktion</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground text-xs">Werkzeug</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground text-xs hidden sm:table-cell">Mitarbeiter</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground text-xs hidden md:table-cell">Datum</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground text-xs hidden lg:table-cell">Notizen</th>
                    <th className="px-4 py-3"></th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAusgabe.map(a => {
                    const isAusgabe = a.fields.aktion?.key === 'ausgabe';
                    return (
                      <tr key={a.record_id} className="border-b border-border/50 hover:bg-muted/20 transition-colors">
                        <td className="px-4 py-3">
                          <span className={`text-xs px-2 py-1 rounded-full font-medium flex items-center gap-1 w-fit ${
                            isAusgabe ? 'bg-orange-100 text-orange-700' : 'bg-green-100 text-green-700'
                          }`}>
                            {isAusgabe ? <IconArrowRight size={11} /> : <IconArrowLeft size={11} />}
                            {isAusgabe ? 'Ausgabe' : 'Rückgabe'}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-medium truncate max-w-[130px]">{a.werkzeugName || '—'}</td>
                        <td className="px-4 py-3 text-muted-foreground hidden sm:table-cell truncate max-w-[120px]">{a.mitarbeiterName || '—'}</td>
                        <td className="px-4 py-3 text-muted-foreground hidden md:table-cell whitespace-nowrap">{formatDate(a.fields.datum)}</td>
                        <td className="px-4 py-3 text-muted-foreground hidden lg:table-cell">
                          <span className="line-clamp-1 max-w-[200px]">{a.fields.zustandsnotizen || '—'}</span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1 justify-end">
                            <button
                              onClick={() => { setEditAusgabe(a); setAusgabeDialog(true); }}
                              className="p-1.5 rounded-lg hover:bg-accent transition-colors text-muted-foreground hover:text-foreground"
                            >
                              <IconPencil size={13} />
                            </button>
                            <button
                              onClick={() => setDeleteAusgabe(a)}
                              className="p-1.5 rounded-lg hover:bg-destructive/10 transition-colors text-muted-foreground hover:text-destructive"
                            >
                              <IconTrash size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Wartung */}
      {activeTab === 'wartung' && (
        <div className="space-y-2">
          {filteredWartung.length === 0 ? (
            <EmptyState icon={<IconTools size={48} stroke={1.5} className="text-muted-foreground" />} label="Keine Wartungsprotokolle gefunden" />
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-border">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/30">
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground text-xs">Werkzeug</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground text-xs hidden sm:table-cell">Wartungsart</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground text-xs hidden md:table-cell">Datum</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground text-xs hidden lg:table-cell">Nächste Wartung</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground text-xs hidden xl:table-cell">Kosten</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground text-xs hidden sm:table-cell">Beschreibung</th>
                    <th className="px-4 py-3"></th>
                  </tr>
                </thead>
                <tbody>
                  {filteredWartung.map(w => {
                    const nextDue = isOverdue(w.fields.naechste_wartung);
                    return (
                      <tr key={w.record_id} className="border-b border-border/50 hover:bg-muted/20 transition-colors">
                        <td className="px-4 py-3 font-medium truncate max-w-[140px]">{w.werkzeugName || '—'}</td>
                        <td className="px-4 py-3 hidden sm:table-cell">
                          {w.fields.wartungsart && (
                            <span className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground font-medium">
                              {w.fields.wartungsart.label}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground hidden md:table-cell whitespace-nowrap">{formatDate(w.fields.wartungsdatum)}</td>
                        <td className="px-4 py-3 hidden lg:table-cell whitespace-nowrap">
                          {w.fields.naechste_wartung ? (
                            <span className={`flex items-center gap-1 text-xs font-medium ${nextDue ? 'text-red-600' : 'text-muted-foreground'}`}>
                              <IconCalendar size={11} />
                              {formatDate(w.fields.naechste_wartung)}
                            </span>
                          ) : '—'}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground hidden xl:table-cell whitespace-nowrap">{formatCurrency(w.fields.kosten)}</td>
                        <td className="px-4 py-3 text-muted-foreground hidden sm:table-cell">
                          <span className="line-clamp-1 max-w-[180px]">{w.fields.beschreibung || '—'}</span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1 justify-end">
                            <button
                              onClick={() => { setEditWartung(w); setWartungDialog(true); }}
                              className="p-1.5 rounded-lg hover:bg-accent transition-colors text-muted-foreground hover:text-foreground"
                            >
                              <IconPencil size={13} />
                            </button>
                            <button
                              onClick={() => setDeleteWartung(w)}
                              className="p-1.5 rounded-lg hover:bg-destructive/10 transition-colors text-muted-foreground hover:text-destructive"
                            >
                              <IconTrash size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ── Dialogs ── */}
      <WerkzeugeDialog
        open={werkzeugDialog}
        onClose={() => { setWerkzeugDialog(false); setEditWerkzeug(null); }}
        onSubmit={handleWerkzeugSubmit}
        defaultValues={editWerkzeug?.fields}
        enablePhotoScan={AI_PHOTO_SCAN['Werkzeuge']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Werkzeuge']}
      />

      <WerkzeugausgabeDialog
        open={ausgabeDialog}
        onClose={() => { setAusgabeDialog(false); setEditAusgabe(null); setPrefillWerkzeugId(null); }}
        onSubmit={handleAusgabeSubmit}
        defaultValues={editAusgabe
          ? editAusgabe.fields
          : prefillWerkzeugId
            ? { werkzeug: createRecordUrl(APP_IDS.WERKZEUGE, prefillWerkzeugId) }
            : undefined
        }
        werkzeugeList={werkzeuge}
        mitarbeiterList={mitarbeiter}
        enablePhotoScan={AI_PHOTO_SCAN['Werkzeugausgabe']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Werkzeugausgabe']}
      />

      <WerkzeugzuweisungenDialog
        open={zuweisungDialog}
        onClose={() => { setZuweisungDialog(false); setEditZuweisung(null); }}
        onSubmit={handleZuweisungSubmit}
        defaultValues={editZuweisung?.fields}
        werkzeugeList={werkzeuge}
        mitarbeiterList={mitarbeiter}
        enablePhotoScan={AI_PHOTO_SCAN['Werkzeugzuweisungen']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Werkzeugzuweisungen']}
      />

      <WartungsprotokolleDialog
        open={wartungDialog}
        onClose={() => { setWartungDialog(false); setEditWartung(null); }}
        onSubmit={handleWartungSubmit}
        defaultValues={editWartung?.fields}
        werkzeugeList={werkzeuge}
        enablePhotoScan={AI_PHOTO_SCAN['Wartungsprotokolle']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Wartungsprotokolle']}
      />

      <ConfirmDialog
        open={!!deleteWerkzeug}
        title="Werkzeug löschen"
        description={`„${deleteWerkzeug?.fields.werkzeugname}" wirklich löschen? Diese Aktion kann nicht rückgängig gemacht werden.`}
        onConfirm={handleDeleteWerkzeug}
        onClose={() => setDeleteWerkzeug(null)}
      />

      <ConfirmDialog
        open={!!deleteAusgabe}
        title="Eintrag löschen"
        description="Diesen Ausgabe-/Rückgabeeintrag wirklich löschen?"
        onConfirm={handleDeleteAusgabe}
        onClose={() => setDeleteAusgabe(null)}
      />

      <ConfirmDialog
        open={!!deleteZuweisung}
        title="Zuweisung löschen"
        description={`Zuweisung von „${deleteZuweisung?.werkzeugName}" wirklich löschen?`}
        onConfirm={handleDeleteZuweisung}
        onClose={() => setDeleteZuweisung(null)}
      />

      <ConfirmDialog
        open={!!deleteWartung}
        title="Wartungsprotokoll löschen"
        description={`Wartungsprotokoll für „${deleteWartung?.werkzeugName}" wirklich löschen?`}
        onConfirm={handleDeleteWartung}
        onClose={() => setDeleteWartung(null)}
      />
    </div>
  );
}

// ─── Helper components ────────────────────────────────────────────────────────

function EmptyState({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-3 text-center">
      {icon}
      <p className="text-sm text-muted-foreground">{label}</p>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-9 w-36" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
      </div>
      <Skeleton className="h-64 rounded-2xl" />
    </div>
  );
}

function DashboardError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="w-12 h-12 rounded-2xl bg-destructive/10 flex items-center justify-center">
        <IconAlertCircle size={22} className="text-destructive" />
      </div>
      <div className="text-center">
        <h3 className="font-semibold text-foreground mb-1">Fehler beim Laden</h3>
        <p className="text-sm text-muted-foreground max-w-xs">{error.message}</p>
      </div>
      <Button variant="outline" size="sm" onClick={onRetry}>Erneut versuchen</Button>
    </div>
  );
}
