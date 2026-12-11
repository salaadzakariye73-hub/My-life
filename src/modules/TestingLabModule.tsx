import React, { useEffect, useState } from 'react';
import { FlaskConical, Plus, CheckCircle2, RefreshCw, Database, Trash2 } from 'lucide-react';
import { useLifeOS } from '../context/LifeOSContext';
import {
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  SegmentedTabs,
  Select,
  TextArea,
} from '../components/ui/DesignSystem';
import { idbGetPendingFileUploads, idbGetSyncQueue } from '../lib/offlineDb';
import type { FeedbackLog, SyncQueueItem } from '../shared/types';

export const TestingLabModule: React.FC = () => {
  const { user, data, dict, language, isOnline, pendingCount, saveRecord, removeRecord, syncNow, notify } =
    useLifeOS();

  const [tab, setTab] = useState<'feedback' | 'audit' | 'offline'>('feedback');
  const [modalOpen, setModalOpen] = useState(false);
  const [fType, setFType] = useState<'bug' | 'feature'>('bug');
  const [fModule, setFModule] = useState('dashboard');
  const [fTitle, setFTitle] = useState('');
  const [fDetails, setFDetails] = useState('');
  const [queueItems, setQueueItems] = useState<Array<SyncQueueItem & { ownerId: string }>>([]);
  const [pendingFilesCount, setPendingFilesCount] = useState(0);

  useEffect(() => {
    if (!user) return;
    void (async () => {
      const q = await idbGetSyncQueue(user.uid);
      const pf = await idbGetPendingFileUploads(user.uid);
      setQueueItems(q);
      setPendingFilesCount(pf.length);
    })();
  }, [user, pendingCount, tab]);

  const bugFeatureLogs = data.feedbackLogs
    .filter((f) => f.type === 'bug' || f.type === 'feature')
    .slice()
    .sort((a, b) => b.clientUpdatedAtMs - a.clientUpdatedAtMs);

  const auditLogs = data.feedbackLogs
    .filter((f) => f.type === 'audit')
    .slice()
    .sort((a, b) => b.clientUpdatedAtMs - a.clientUpdatedAtMs);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fTitle.trim()) return;
    await saveRecord<Omit<FeedbackLog, 'id' | 'ownerId' | 'clientUpdatedAtMs'>>('feedbackLogs', {
      type: fType,
      module: fModule,
      title: fTitle.trim(),
      details: fDetails.trim() || undefined,
      status: 'open',
    });
    setFTitle('');
    setFDetails('');
    setModalOpen(false);
    notify(dict.common.savedSuccess, 'success');
  };

  const toggleResolved = async (item: FeedbackLog) => {
    await saveRecord('feedbackLogs', {
      ...item,
      status: item.status === 'resolved' ? 'open' : 'resolved',
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <FlaskConical className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            {dict.nav.testing}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {language === 'so'
              ? 'Diiwaanka tijaabada bisha 1aad, ciladaha, codsiyada cusub, iyo hubinta midaysiinta offline.'
              : '1-month private testing workspace for bug tracking, improvements, audit trails, and offline sync inspection.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SegmentedTabs
            active={tab}
            onChange={(t) => setTab(t as 'feedback' | 'audit' | 'offline')}
            tabs={[
              { id: 'feedback', label: language === 'so' ? 'Ciladaha & Codsiyada' : 'Bugs & Ideas', count: bugFeatureLogs.length },
              { id: 'audit', label: language === 'so' ? 'Diiwaanka Hawlaha' : 'Audit Log', count: auditLogs.length },
              { id: 'offline', label: language === 'so' ? 'Midaysiinta Offline' : 'Offline Sync', count: queueItems.length },
            ]}
          />
          <Button size="sm" onClick={() => setModalOpen(true)}>
            <Plus className="w-3.5 h-3.5" />
            {language === 'so' ? 'Diiwaangeli' : 'Log Item'}
          </Button>
        </div>
      </div>

      {tab === 'feedback' && (
        <div className="space-y-3">
          {bugFeatureLogs.length === 0 ? (
            <EmptyState
              icon={<FlaskConical className="w-5 h-5" />}
              title={dict.common.noData}
              description={
                language === 'so'
                  ? 'Inta lagu jiro tijaabada 1-biloodka ah, halkan ku qor cilad kasta ama horumarin aad rabto.'
                  : 'Log bugs, UX polish notes, or feature ideas discovered during your 1-month real-world testing.'
              }
              actionLabel={language === 'so' ? 'Diiwaangeli' : 'Log Bug or Feature'}
              onAction={() => setModalOpen(true)}
            />
          ) : (
            bugFeatureLogs.map((item) => (
              <Card key={item.id} padding="sm" className="flex items-start justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-semibold uppercase">{item.type}</span>
                    <span>·</span>
                    <span>{item.module}</span>
                    <span>·</span>
                    <span
                      className={
                        item.status === 'resolved'
                          ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                          : 'text-amber-600 dark:text-amber-400 font-medium'
                      }
                    >
                      {item.status}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">{item.title}</p>
                  {item.details && <p className="text-xs text-slate-600 dark:text-slate-300">{item.details}</p>}
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <Button size="sm" variant="secondary" onClick={() => void toggleResolved(item)}>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {item.status === 'resolved' ? 'Reopen' : 'Resolve'}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => void removeRecord('feedbackLogs', item.id)}
                    aria-label={dict.common.delete}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      {tab === 'audit' && (
        <Card>
          {auditLogs.length === 0 ? (
            <p className="text-sm text-slate-500 py-4 text-center">{dict.common.noData}</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {auditLogs.slice(0, 50).map((log) => (
                <div key={log.id} className="py-3 flex items-start justify-between gap-4 text-xs">
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">{log.title}</p>
                    {log.details && <p className="text-slate-500 dark:text-slate-400 mt-0.5">{log.details}</p>}
                  </div>
                  <span className="text-slate-400 font-mono shrink-0">
                    {new Date(log.clientUpdatedAtMs).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {tab === 'offline' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card>
              <p className="text-xs text-slate-500 dark:text-slate-400">Network State</p>
              <p className="mt-1 font-display text-lg font-bold text-slate-900 dark:text-white">
                {isOnline ? 'Online' : 'Offline'}
              </p>
            </Card>
            <Card>
              <p className="text-xs text-slate-500 dark:text-slate-400">Queued Record Mutations</p>
              <p className="mt-1 font-display text-lg font-bold tabular-nums text-slate-900 dark:text-white">
                {queueItems.length}
              </p>
            </Card>
            <Card>
              <p className="text-xs text-slate-500 dark:text-slate-400">Queued Offline Uploads</p>
              <p className="mt-1 font-display text-lg font-bold tabular-nums text-slate-900 dark:text-white">
                {pendingFilesCount}
              </p>
            </Card>
          </div>

          <Card className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                <Database className="w-4 h-4 text-blue-600" />
                <span>IndexedDB Sync Queue</span>
              </div>
              <Button size="sm" onClick={() => void syncNow()}>
                <RefreshCw className="w-3.5 h-3.5" />
                {dict.sync.syncNow}
              </Button>
            </div>
            {queueItems.length === 0 ? (
              <p className="text-xs text-slate-500">All local IndexedDB writes are currently synchronized with Firestore.</p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {queueItems.map((q) => (
                  <div key={q.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                    <div>
                      <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                        [{q.op}] {q.collectionName}/{q.docId}
                      </span>
                      {q.error && <p className="text-red-500 mt-0.5">{q.error}</p>}
                    </div>
                    <span className="font-mono text-slate-500">{q.status} (retries: {q.retries})</span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={language === 'so' ? 'Diiwaangeli Tijaabo' : 'Log Testing Note'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Select label="Type" value={fType} onChange={(e) => setFType(e.target.value as 'bug' | 'feature')}>
              <option value="bug">Bug Report</option>
              <option value="feature">Feature Request / Idea</option>
            </Select>
            <Select label="Module" value={fModule} onChange={(e) => setFModule(e.target.value)}>
              <option value="dashboard">Dashboard</option>
              <option value="education">Education</option>
              <option value="skills">Skills</option>
              <option value="finance">Finance</option>
              <option value="health">Health</option>
              <option value="worship">Worship</option>
              <option value="routine">Routine</option>
              <option value="goals">Goals</option>
              <option value="memories">Memories</option>
              <option value="ai">AI Assistant</option>
              <option value="offline">Offline Sync</option>
            </Select>
          </div>
          <Input label={dict.common.title} value={fTitle} onChange={(e) => setFTitle(e.target.value)} required />
          <TextArea label={dict.common.description} value={fDetails} onChange={(e) => setFDetails(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              {dict.common.cancel}
            </Button>
            <Button type="submit">{dict.common.save}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
