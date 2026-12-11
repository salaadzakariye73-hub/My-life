import React, { useMemo, useState } from 'react';
import { HeartPulse, Plus, Trash2, ShieldAlert, Sparkles, Activity, FileText } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { useLifeOS } from '../context/LifeOSContext';
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Input,
  Modal,
  SegmentedTabs,
  Select,
  TextArea,
} from '../components/ui/DesignSystem';
import { loadFileBlobOfflineFirst, uploadFileOfflineFirst } from '../lib/syncEngine';
import type { HealthMeasurement, HealthRecord } from '../shared/types';

export const HealthModule: React.FC = () => {
  const { user, data, dict, isOnline, saveRecord, removeRecord, notify, setActiveModule } = useLifeOS();

  const [tab, setTab] = useState<'records' | 'measurements'>('records');
  const [recModalOpen, setRecModalOpen] = useState(false);
  const [measModalOpen, setMeasModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ col: 'healthRecords' | 'healthMeasurements'; id: string } | null>(
    null
  );
  const [previewUrl, setPreviewUrl] = useState<{ url: string; mime: string; title: string } | null>(null);

  // Record form
  const [title, setTitle] = useState('');
  const [recordDate, setRecordDate] = useState(new Date().toISOString().slice(0, 10));
  const [facility, setFacility] = useState('');
  const [docType, setDocType] = useState<HealthRecord['docType']>('lab_report');
  const [notes, setNotes] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [allowOfflineCache, setAllowOfflineCache] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Measurement form
  const [metricType, setMetricType] = useState<HealthMeasurement['metricType']>('blood_pressure');
  const [customLabel, setCustomLabel] = useState('');
  const [valPrimary, setValPrimary] = useState('');
  const [valSecondary, setValSecondary] = useState('');
  const [unit, setUnit] = useState('mmHg');
  const [measuredAt, setMeasuredAt] = useState(new Date().toISOString().slice(0, 16));
  const [mNotes, setMNotes] = useState('');
  const [chartMetric, setChartMetric] = useState<HealthMeasurement['metricType']>('blood_pressure');

  const handleMetricChange = (next: HealthMeasurement['metricType']) => {
    setMetricType(next);
    if (next === 'blood_pressure') setUnit('mmHg');
    else if (next === 'heart_rate') setUnit('bpm');
    else if (next === 'temperature') setUnit('°C');
    else if (next === 'weight') setUnit('kg');
    else if (next === 'glucose') setUnit('mg/dL');
  };

  const handleSaveRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !title.trim()) return;
    setUploading(true);
    try {
      let fileId: string | undefined;
      let fileName: string | undefined;
      if (file) {
        const up = await uploadFileOfflineFirst({
          ownerId: user.uid,
          file,
          category: 'health',
          allowOfflineCache,
          isSensitive: true,
          isOnline,
        });
        fileId = up.fileId;
        fileName = up.fileName;
      }

      await saveRecord<Omit<HealthRecord, 'id' | 'ownerId' | 'clientUpdatedAtMs'>>('healthRecords', {
        title: title.trim(),
        recordDate,
        facility: facility.trim() || undefined,
        docType,
        notes: notes.trim() || undefined,
        fileId,
        fileName,
        allowOfflineCache,
      });

      setTitle('');
      setFacility('');
      setNotes('');
      setFile(null);
      setAllowOfflineCache(false);
      setRecModalOpen(false);
      notify(dict.common.savedSuccess, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : dict.common.errorOccurred, 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSaveMeasurement = async (e: React.FormEvent) => {
    e.preventDefault();
    const p = Number(valPrimary);
    if (!Number.isFinite(p)) return;
    const s = valSecondary ? Number(valSecondary) : undefined;
    await saveRecord<Omit<HealthMeasurement, 'id' | 'ownerId' | 'clientUpdatedAtMs'>>('healthMeasurements', {
      metricType,
      customLabel: metricType === 'custom' ? customLabel.trim() || 'Custom' : undefined,
      valuePrimary: p,
      valueSecondary: Number.isFinite(s) ? s : undefined,
      unit: unit.trim() || 'unit',
      measuredAt,
      notes: mNotes.trim() || undefined,
    });
    setValPrimary('');
    setValSecondary('');
    setMNotes('');
    setMeasModalOpen(false);
    notify(dict.common.savedSuccess, 'success');
  };

  const openProtectedRecord = async (rec: HealthRecord) => {
    if (!user || !rec.fileId) return;
    const loaded = await loadFileBlobOfflineFirst(user.uid, rec.fileId, rec.allowOfflineCache, true);
    if (!loaded) {
      notify('Connect to internet to view this private health document.', 'info');
      return;
    }
    const url = URL.createObjectURL(loaded.blob);
    setPreviewUrl({ url, mime: loaded.mimeType, title: rec.title });
  };

  const askHealthAI = (rec?: HealthRecord) => {
    sessionStorage.setItem(
      'lifeos_ai_prefill',
      JSON.stringify({
        mode: 'health',
        prompt: rec
          ? `Review my uploaded health record "${rec.title}" (${rec.docType}, ${rec.recordDate}). Extract visible values with exact units/reference ranges, explain medical terms plainly, note urgent warning signs if any, and list questions I should ask my doctor.`
          : 'Review my recent health measurements and records, summarize trends safely, and suggest thoughtful questions for my next doctor visit.',
        attachedFileId: rec?.fileId,
      })
    );
    setActiveModule('ai');
  };

  const trendData = useMemo(
    () =>
      data.healthMeasurements
        .filter((m) => m.metricType === chartMetric)
        .slice()
        .sort((a, b) => a.measuredAt.localeCompare(b.measuredAt))
        .map((m) => ({
          date: m.measuredAt.slice(0, 10),
          primary: m.valuePrimary,
          secondary: m.valueSecondary,
        })),
    [data.healthMeasurements, chartMetric]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">{dict.health.title}</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">{dict.health.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="ai" onClick={() => askHealthAI()}>
            <Sparkles className="w-3.5 h-3.5" />
            {dict.health.askHealthAI}
          </Button>
          <Button size="sm" variant="secondary" onClick={() => setMeasModalOpen(true)}>
            <Plus className="w-3.5 h-3.5" />
            {dict.health.addMeasurement}
          </Button>
          <Button size="sm" onClick={() => setRecModalOpen(true)}>
            <Plus className="w-3.5 h-3.5" />
            {dict.health.addRecord}
          </Button>
        </div>
      </div>

      {/* Medical Safety Notice */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-900/60 px-4 py-3 flex items-start gap-3 text-xs text-slate-700 dark:text-slate-300">
        <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
        <span>{dict.health.medicalDisclaimer}</span>
      </div>

      <SegmentedTabs
        active={tab}
        onChange={(id) => setTab(id as typeof tab)}
        tabs={[
          { id: 'records', label: dict.health.records, count: data.healthRecords.length },
          { id: 'measurements', label: dict.health.measurements, count: data.healthMeasurements.length },
        ]}
      />

      {tab === 'records' && (
        <Card className="space-y-4">
          {data.healthRecords.length === 0 ? (
            <EmptyState
              icon={<HeartPulse className="w-6 h-6" />}
              title={dict.common.noData}
              description="Store lab reports, prescriptions, and clinical notes securely."
              actionLabel={dict.health.addRecord}
              onAction={() => setRecModalOpen(true)}
            />
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {data.healthRecords.map((rec) => (
                <div key={rec.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <p className="text-xs text-slate-500 font-mono">
                      {rec.recordDate} · {rec.docType}
                      {rec.facility ? ` · ${rec.facility}` : ''}
                    </p>
                    <h4 className="text-sm font-semibold text-slate-900 dark:text-white">{rec.title}</h4>
                    {rec.notes && <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">{rec.notes}</p>}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {rec.fileId && (
                      <Button size="sm" variant="secondary" onClick={() => void openProtectedRecord(rec)}>
                        <FileText className="w-3.5 h-3.5" />
                        View
                      </Button>
                    )}
                    <Button size="sm" variant="ghost" onClick={() => askHealthAI(rec)}>
                      <Sparkles className="w-3.5 h-3.5 text-violet-600" />
                      {dict.health.doctorQuestions}
                    </Button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget({ col: 'healthRecords', id: rec.id })}
                      className="p-2 text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {tab === 'measurements' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-base font-semibold">Vitals Trend</h3>
              <Select
                value={chartMetric}
                onChange={(e) => setChartMetric(e.target.value as HealthMeasurement['metricType'])}
                className="!w-auto"
              >
                <option value="blood_pressure">Blood Pressure</option>
                <option value="heart_rate">Heart Rate</option>
                <option value="weight">Weight</option>
                <option value="temperature">Temperature</option>
                <option value="glucose">Blood Glucose</option>
              </Select>
            </div>
            {trendData.length < 2 ? (
              <p className="text-xs text-slate-500 py-14 text-center">
                Log at least 2 measurements for this metric to render a historical trend chart.
              </p>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={trendData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#94a3b825" />
                    <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Line type="monotone" dataKey="primary" stroke="#2563EB" strokeWidth={2} />
                    {chartMetric === 'blood_pressure' && (
                      <Line type="monotone" dataKey="secondary" stroke="#16A34A" strokeWidth={2} />
                    )}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>

          <Card className="lg:col-span-6 space-y-4">
            <h3 className="font-display text-base font-semibold">{dict.health.measurements}</h3>
            {data.healthMeasurements.length === 0 ? (
              <EmptyState
                icon={<Activity className="w-6 h-6" />}
                title={dict.common.noData}
                description="Log blood pressure, heart rate, temperature, weight, or glucose."
                actionLabel={dict.health.addMeasurement}
                onAction={() => setMeasModalOpen(true)}
              />
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-80 overflow-y-auto">
                {data.healthMeasurements.map((m) => (
                  <div key={m.id} className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium capitalize">
                        {m.customLabel || m.metricType.replace('_', ' ')}
                      </p>
                      <p className="text-xs text-slate-500 font-mono">{m.measuredAt.replace('T', ' ')}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-sm font-semibold">
                        {m.valuePrimary}
                        {m.valueSecondary ? `/${m.valueSecondary}` : ''} {m.unit}
                      </span>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget({ col: 'healthMeasurements', id: m.id })}
                        className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* Add Health Record Modal */}
      <Modal open={recModalOpen} onClose={() => setRecModalOpen(false)} title={dict.health.addRecord}>
        <form onSubmit={handleSaveRecord} className="space-y-4">
          <Input label={dict.common.title} value={title} onChange={(e) => setTitle(e.target.value)} required />
          <div className="grid grid-cols-2 gap-3">
            <Input label={dict.common.date} type="date" value={recordDate} onChange={(e) => setRecordDate(e.target.value)} required />
            <Select label={dict.health.docType} value={docType} onChange={(e) => setDocType(e.target.value as HealthRecord['docType'])}>
              <option value="lab_report">Lab Report</option>
              <option value="prescription">Prescription</option>
              <option value="imaging">Imaging</option>
              <option value="clinical_note">Clinical Note</option>
              <option value="other">Other</option>
            </Select>
          </div>
          <Input label={dict.health.facility} value={facility} onChange={(e) => setFacility(e.target.value)} />
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              {dict.common.uploadFile} (PDF / Image)
            </label>
            <input
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.webp,.txt"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="block w-full text-xs text-slate-600 dark:text-slate-300 file:mr-3 file:rounded-xl file:border-0 file:bg-slate-100 dark:file:bg-slate-800 file:px-3 file:py-2 file:text-xs file:font-medium"
            />
          </div>
          <label className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-400 cursor-pointer">
            <input
              type="checkbox"
              className="mt-0.5"
              checked={allowOfflineCache}
              onChange={(e) => setAllowOfflineCache(e.target.checked)}
            />
            <span>
              {dict.health.allowOfflineCache} — {dict.health.privacyWarning}
            </span>
          </label>
          <TextArea label={dict.common.notes} value={notes} onChange={(e) => setNotes(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setRecModalOpen(false)}>{dict.common.cancel}</Button>
            <Button type="submit" disabled={uploading}>{uploading ? dict.common.loading : dict.common.save}</Button>
          </div>
        </form>
      </Modal>

      {/* Add Measurement Modal */}
      <Modal open={measModalOpen} onClose={() => setMeasModalOpen(false)} title={dict.health.addMeasurement}>
        <form onSubmit={handleSaveMeasurement} className="space-y-4">
          <Select
            label={dict.health.metricType}
            value={metricType}
            onChange={(e) => handleMetricChange(e.target.value as HealthMeasurement['metricType'])}
          >
            <option value="blood_pressure">Blood Pressure</option>
            <option value="heart_rate">Heart Rate</option>
            <option value="temperature">Temperature</option>
            <option value="weight">Weight</option>
            <option value="glucose">Blood Glucose</option>
            <option value="custom">Custom</option>
          </Select>
          {metricType === 'custom' && (
            <Input label="Custom Name" value={customLabel} onChange={(e) => setCustomLabel(e.target.value)} required />
          )}
          <div className="grid grid-cols-3 gap-3">
            <Input label={dict.health.valuePrimary} type="number" step="0.1" value={valPrimary} onChange={(e) => setValPrimary(e.target.value)} required />
            <Input label={dict.health.valueSecondary} type="number" step="0.1" value={valSecondary} onChange={(e) => setValSecondary(e.target.value)} />
            <Input label={dict.health.unit} value={unit} onChange={(e) => setUnit(e.target.value)} required />
          </div>
          <Input label={dict.common.date} type="datetime-local" value={measuredAt} onChange={(e) => setMeasuredAt(e.target.value)} required />
          <TextArea label={dict.common.notes} value={mNotes} onChange={(e) => setMNotes(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setMeasModalOpen(false)}>{dict.common.cancel}</Button>
            <Button type="submit">{dict.common.save}</Button>
          </div>
        </form>
      </Modal>

      {/* Protected File Preview Modal */}
      <Modal
        open={Boolean(previewUrl)}
        onClose={() => {
          if (previewUrl) URL.revokeObjectURL(previewUrl.url);
          setPreviewUrl(null);
        }}
        title={previewUrl?.title || 'Health Document'}
        maxWidth="lg"
      >
        {previewUrl && (
          previewUrl.mime.includes('pdf') ? (
            <iframe src={previewUrl.url} title={previewUrl.title} className="w-full h-[65vh] rounded-xl border border-slate-200 dark:border-slate-800" />
          ) : (
            <img src={previewUrl.url} alt={previewUrl.title} className="max-w-full max-h-[65vh] mx-auto rounded-xl" referrerPolicy="no-referrer" />
          )
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={dict.common.confirmDeleteTitle}
        description={dict.common.confirmDeleteDesc}
        confirmLabel={dict.common.delete}
        cancelLabel={dict.common.cancel}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            void removeRecord(deleteTarget.col, deleteTarget.id);
            setDeleteTarget(null);
            notify(dict.common.deletedSuccess, 'info');
          }
        }}
      />
    </div>
  );
};
