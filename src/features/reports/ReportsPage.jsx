// /report — Báo cáo & Thống kê (bản gốc: PlatformReportPage / Reports).
import { useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { api, useApi, listOf, unwrap } from '@/lib/api';
import ControlBar from './components/ControlBar';
import KpiStrip from './components/KpiStrip';
import Charts from './components/Charts';
import EventsTable, { EventDetail } from './components/EventsTable';
import TemplateModal from './components/TemplateModal';
import { DOMAINS, DEFAULT_SECTIONS, rangeOf, mapEvent, exportCsv } from './reportUtils';

export default function ReportsPage() {
  const qc = useQueryClient();
  const initRange = rangeOf('month') ?? { from: '', to: '' };
  const [domain, setDomain] = useState('all');
  const [timeMode, setTimeMode] = useState('month');
  const [from, setFrom] = useState(initRange.from);
  const [to, setTo] = useState(initRange.to);
  const [filters, setFilters] = useState({ search: '', area: '', zone: '', severity: '', status: '' });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sections, setSections] = useState(DEFAULT_SECTIONS);
  const [activeTpl, setActiveTpl] = useState('general_management');
  const [tplOpen, setTplOpen] = useState(false);
  const [newTplName, setNewTplName] = useState('');
  const [savingTpl, setSavingTpl] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [exporting, setExporting] = useState('');

  const tplQ = useApi('/reports/templates');
  const fltQ = useApi('/reports/filters');

  const queryParams = {
    domain,
    time_range: timeMode,
    from_date: from || undefined,
    to_date: to || undefined,
    area_id: filters.area || undefined,
    zone_id: filters.zone || undefined,
    severity: filters.severity || undefined,
    status: filters.status || undefined,
  };
  const sumQ = useApi('/reports/summary', queryParams);
  const evQ = useApi('/reports/events', { ...queryParams, limit: pageSize, offset: (page - 1) * pageSize });

  const templates = listOf(tplQ.data);
  const flt = unwrap(fltQ.data) ?? {};
  const sum = unwrap(sumQ.data) ?? {};

  const domains = useMemo(() => {
    const ids = (flt.domains || []).map((d) => d.id);
    return ids.length ? ids : DOMAINS.map((d) => d.id);
  }, [flt.domains]);

  const areaOptions = useMemo(() => {
    const arr = (flt.areas || []).filter((a) => a.id !== 0);
    return [{ value: '', label: 'Tất cả khu vực' }, ...arr.map((a) => ({ value: String(a.id), label: a.name }))];
  }, [flt.areas]);

  const zoneOptions = useMemo(() => {
    const arr = (flt.zones || []).filter((z) => z.id !== 0 && (!filters.area || String(z.area_id) === String(filters.area)));
    return [{ value: '', label: 'Tất cả phân khu' }, ...arr.map((z) => ({ value: String(z.id), label: z.name }))];
  }, [flt.zones, filters.area]);

  const allEvents = useMemo(() => listOf(evQ.data).map(mapEvent), [evQ.data]);
  const filteredEvents = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return allEvents.filter((e) => {
      if (domain !== 'all' && e.domain && e.domain !== domain) return false;
      if (filters.area && e.areaId != null && String(e.areaId) !== String(filters.area)) return false;
      if (filters.zone && e.zoneId != null && String(e.zoneId) !== String(filters.zone)) return false;
      if (filters.severity && e.sev !== filters.severity) return false;
      if (filters.status && e.st !== filters.status) return false;
      if (q && !`${e.code} ${e.zone} ${e.cat} ${e.text} ${e.domainName}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [allEvents, domain, filters]);

  const totalEvents = Number(evQ.data?.total ?? evQ.data?.count ?? filteredEvents.length);
  const kpi = useMemo(() => {
    const k = sum.kpi || sum.summary || {};
    const total = Number(k.total ?? k.total_events ?? totalEvents);
    const critical = Number(k.critical_events ?? k.critical ?? k.high_severity ?? filteredEvents.filter((e) => e.sev === 'critical' || e.sev === 'high').length);
    const processing = Number(k.in_progress_events ?? k.processing ?? k.in_progress ?? filteredEvents.filter((e) => e.st === 'in_progress' || e.st === 'new').length);
    const resolved = Number(k.resolved_events ?? k.resolved ?? filteredEvents.filter((e) => e.st === 'resolved').length);
    return { total, critical, processing, resolved, rate: k.resolution_rate ?? k.rate };
  }, [sum, totalEvents, filteredEvents]);

  const trend = useMemo(() => (sum.trendline || sum.trend || sum.time_series || []).map((t) => ({ time: t.label || t.time || t.date, count: Number(t.total ?? t.count ?? t.value ?? 0) })), [sum]);
  const composition = useMemo(() => {
    const raw = (sum.composition || sum.by_domain || []).map((c) => ({ id: c.key || c.id || c.domain, name: c.name || c.label || c.key, value: Number(c.count ?? c.value ?? 0) })).filter((c) => c.value > 0);
    const tot = raw.reduce((s, c) => s + c.value, 0);
    return raw.map((c) => ({ ...c, percentage: tot ? Math.round((c.value / tot) * 100) : 0 }));
  }, [sum]);
  const areaData = useMemo(() => (sum.area_distribution || sum.by_area || []).map((a) => ({ name: a.name, count: Number(a.count ?? 0) })).filter((a) => a.count > 0), [sum]);

  const activeTemplate = templates.find((t) => String(t.id) === String(activeTpl));
  const activeCount = Object.values(filters).filter(Boolean).length;

  const setFilter = (k, v) => { setFilters((f) => ({ ...f, [k]: v, ...(k === 'area' ? { zone: '' } : {}) })); setPage(1); };
  const onTimeMode = (m) => {
    setTimeMode(m);
    const r = rangeOf(m);
    if (r) { setFrom(r.from); setTo(r.to); }
    setPage(1);
  };
  const reset = () => { setFilters({ search: '', area: '', zone: '', severity: '', status: '' }); setPage(1); };

  const selectTemplate = (t) => {
    setActiveTpl(t.id);
    if (t.domain) setDomain(t.domain);
    if (t.timeMode) onTimeMode(t.timeMode);
    if (t.sections) setSections({ ...DEFAULT_SECTIONS, ...t.sections });
  };

  const saveNewTemplate = async () => {
    if (!newTplName.trim()) return;
    setSavingTpl(true);
    try {
      await api.post('/reports/templates', { name: newTplName.trim(), domain, timeMode, sections });
      setNewTplName('');
      qc.invalidateQueries({ predicate: (q) => String(q.queryKey[0]).startsWith('/reports/templates') });
    } finally { setSavingTpl(false); }
  };

  const updateTemplate = async () => {
    if (!activeTemplate || activeTemplate.is_system) return;
    setSavingTpl(true);
    try {
      await api.put(`/reports/templates/${activeTemplate.id}`, { ...activeTemplate, domain, timeMode, sections });
      qc.invalidateQueries({ predicate: (q) => String(q.queryKey[0]).startsWith('/reports/templates') });
    } finally { setSavingTpl(false); }
  };

  const deleteTemplate = async (id) => {
    await api.del(`/reports/templates/${id}`);
    qc.invalidateQueries({ predicate: (q) => String(q.queryKey[0]).startsWith('/reports/templates') });
  };

  const handleExport = (fmt) => {
    setExporting(fmt);
    try {
      exportCsv({ meta: sum.meta || { label: `${from} – ${to}` }, kpi, rows: filteredEvents, templateName: activeTemplate?.name });
    } finally {
      setTimeout(() => setExporting(''), 300);
    }
  };

  return (
    <div className="flex w-full flex-col gap-4">
      <ControlBar
        domains={domains}
        domain={domain}
        onDomain={(d) => { setDomain(d); setPage(1); }}
        timeMode={timeMode}
        onTimeMode={onTimeMode}
        from={from}
        to={to}
        setFrom={setFrom}
        setTo={setTo}
        filters={filters}
        setFilter={setFilter}
        areaOptions={areaOptions}
        zoneOptions={zoneOptions}
        activeCount={activeCount}
        onReset={reset}
        templateName={activeTemplate?.name}
        periodLabel={sum.meta?.label || (from && to ? `${from} → ${to}` : '')}
        loading={sumQ.isFetching || evQ.isFetching}
        onRefresh={() => { sumQ.refetch(); evQ.refetch(); }}
        onTemplates={() => setTplOpen(true)}
        exporting={exporting}
        onExport={handleExport}
      />

      {sections.showKpi !== false && <KpiStrip kpi={kpi} periodLabel={sum.meta?.label} />}

      <Charts
        showTrend={sections.showTrendChart !== false}
        showComposition={sections.showCompositionChart !== false}
        showArea={sections.showAreaChart !== false}
        trend={trend}
        composition={composition}
        area={areaData}
        onSelectDomain={(id) => { if (domains.includes(id)) { setDomain(id); setPage(1); } }}
      />

      {sections.showDetailTable !== false && (
        <EventsTable
          rows={filteredEvents}
          total={totalEvents}
          page={page}
          pageSize={pageSize}
          onPage={setPage}
          onPageSize={(s) => { setPageSize(s); setPage(1); }}
          loading={evQ.isFetching}
          onSelect={setSelectedEvent}
        />
      )}

      <EventDetail ev={selectedEvent} onClose={() => setSelectedEvent(null)} />

      <TemplateModal
        open={tplOpen}
        onClose={() => setTplOpen(false)}
        templates={templates}
        activeId={activeTpl}
        onSelect={selectTemplate}
        onDelete={deleteTemplate}
        newName={newTplName}
        setNewName={setNewTplName}
        saving={savingTpl}
        onSaveNew={saveNewTemplate}
        onUpdate={updateTemplate}
        sections={sections}
        onToggle={(k) => setSections((s) => ({ ...s, [k]: s[k] === false }))}
      />
    </div>
  );
}
