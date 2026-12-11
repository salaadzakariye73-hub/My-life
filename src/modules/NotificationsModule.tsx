import React, { useMemo, useState } from 'react';
import { Bell, Plus, Check, X, Clock, AlertTriangle } from 'lucide-react';
import { useLifeOS } from '../context/LifeOSContext';
import { Button, Card, EmptyState, Input, Modal, Select, TextArea } from '../components/ui/DesignSystem';
import type { ModuleId, NotificationItem } from '../shared/types';

export const NotificationsModule: React.FC = () => {
  const { data, dict, language, saveRecord, removeRecord, notify, setActiveModule } = useLifeOS();
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState('Reminder');
  const [dueAt, setDueAt] = useState(() => new Date().toISOString().slice(0, 16));

  const todayStr = new Date().toISOString().slice(0, 10);

  // Live computed system alerts derived deterministically from real user records
  const liveAlerts = useMemo(() => {
    const alerts: Array<{ id: string; title: string; detail: string; module: ModuleId; tone: 'amber' | 'blue' }> = [];

    const overdueTasks = data.tasks.filter((t) => !t.completed && t.date < todayStr);
    if (overdueTasks.length > 0) {
      alerts.push({
        id: 'live-overdue-tasks',
        title:
          language === 'so'
            ? `${overdueTasks.length} hawlood oo waqtigoodii dhaafay`
            : `${overdueTasks.length} overdue task(s)`,
        detail: overdueTasks
          .slice(0, 3)
          .map((t) => t.title)
          .join(' · '),
        module: 'routine',
        tone: 'amber',
      });
    }

    const dueDebts = data.debts.filter(
      (d) => d.status !== 'settled' && d.dueDate && d.dueDate <= todayStr
    );
    if (dueDebts.length > 0) {
      alerts.push({
        id: 'live-due-debts',
        title:
          language === 'so'
            ? `${dueDebts.length} deyn oo gaadhay waqtiga bixinta`
            : `${dueDebts.length} debt record(s) due or past due`,
        detail: dueDebts.map((d) => `${d.counterparty} (${d.remainingAmount} ${d.currency})`).join(' · '),
        module: 'finance',
        tone: 'amber',
      });
    }

    const todayPrayer = data.prayerLogs.find((p) => p.date === todayStr);
    if (!todayPrayer) {
      alerts.push({
        id: 'live-prayer',
        title:
          language === 'so'
            ? 'Weli ma diiwaangelin salaadaha maanta'
            : "Today's prayer checklist is pending",
        detail: language === 'so' ? 'Fadlan furo qaybta Cibaadada.' : 'Log your daily prayers in Worship.',
        module: 'worship',
        tone: 'blue',
      });
    }

    return alerts;
  }, [data.tasks, data.debts, data.prayerLogs, todayStr, language]);

  const activeReminders = useMemo(
    () =>
      data.notifications
        .filter((n) => !n.dismissed)
        .slice()
        .sort((a, b) => b.clientUpdatedAtMs - a.clientUpdatedAtMs),
    [data.notifications]
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await saveRecord<Omit<NotificationItem, 'id' | 'ownerId' | 'clientUpdatedAtMs'>>('notifications', {
      title: title.trim(),
      body: body.trim() || undefined,
      category: category.trim() || 'Reminder',
      dueAt: dueAt || undefined,
      read: false,
      dismissed: false,
      sourceModule: 'notifications',
    });
    setTitle('');
    setBody('');
    setModalOpen(false);
    notify(dict.common.savedSuccess, 'success');
  };

  const markRead = async (item: NotificationItem) => {
    await saveRecord('notifications', { ...item, read: true });
  };

  const dismiss = async (item: NotificationItem) => {
    await saveRecord('notifications', { ...item, dismissed: true, read: true });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Bell className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            {dict.nav.notifications}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {language === 'so'
              ? 'Xusuusinta muhiimka ah iyo ogeysiisyada ka imanaya qaybaha noloshaada.'
              : 'Centralized reminders, cross-module due alerts, and quiet-hours aware notifications.'}
          </p>
        </div>
        <Button onClick={() => setModalOpen(true)}>
          <Plus className="w-4 h-4" />
          {language === 'so' ? 'Ku dar Xusuusin' : 'Add Reminder'}
        </Button>
      </div>

      {data.profile?.quietHoursStart && data.profile?.quietHoursEnd && (
        <Card padding="sm" className="flex items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-300">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-slate-400" />
            <span>
              {dict.settings.quietHours}: {data.profile.quietHoursStart} – {data.profile.quietHoursEnd}
            </span>
          </div>
          <span className="font-medium">
            {data.profile.notificationsEnabled !== false ? 'Active' : 'Paused'}
          </span>
        </Card>
      )}

      {/* Live Attention Alerts */}
      {liveAlerts.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {language === 'so' ? 'Digniinaha Tooska ah' : 'Live System Attention'}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {liveAlerts.map((a) => (
              <Card key={a.id} padding="sm" className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5 min-w-0">
                  <AlertTriangle
                    className={`w-4 h-4 shrink-0 mt-0.5 ${
                      a.tone === 'amber' ? 'text-amber-500' : 'text-blue-500'
                    }`}
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{a.title}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{a.detail}</p>
                  </div>
                </div>
                <Button size="sm" variant="secondary" onClick={() => setActiveModule(a.module)}>
                  {dict.common.edit}
                </Button>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Custom Reminders */}
      <div className="space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          {language === 'so' ? 'Xusuusinta La Keydiyay' : 'Saved Reminders'}
        </h3>
        {activeReminders.length === 0 ? (
          <EmptyState
            icon={<Bell className="w-5 h-5" />}
            title={dict.common.noData}
            description={
              language === 'so'
                ? 'Abuur xusuusin gaar ah si aanad u illoobin ballan ama hawl muhiim ah.'
                : 'Create custom reminders for appointments, renewals, study targets, or personal commitments.'
            }
            actionLabel={language === 'so' ? 'Ku dar Xusuusin' : 'Add Reminder'}
            onAction={() => setModalOpen(true)}
          />
        ) : (
          <div className="space-y-2.5">
            {activeReminders.map((item) => (
              <Card key={item.id} padding="sm" className="flex items-start justify-between gap-4">
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-medium">{item.category}</span>
                    {item.dueAt && (
                      <>
                        <span>·</span>
                        <span className="font-mono">{item.dueAt.replace('T', ' ')}</span>
                      </>
                    )}
                    {!item.read && (
                      <>
                        <span>·</span>
                        <span className="text-blue-600 dark:text-blue-400 font-semibold">Unread</span>
                      </>
                    )}
                  </div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">{item.title}</p>
                  {item.body && <p className="text-xs text-slate-600 dark:text-slate-300">{item.body}</p>}
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {!item.read && (
                    <Button size="sm" variant="secondary" onClick={() => void markRead(item)}>
                      <Check className="w-3.5 h-3.5" />
                    </Button>
                  )}
                  <Button size="sm" variant="ghost" onClick={() => void dismiss(item)} aria-label={dict.common.close}>
                    <X className="w-3.5 h-3.5" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => void removeRecord('notifications', item.id)}
                    aria-label={dict.common.delete}
                  >
                    {dict.common.delete}
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={language === 'so' ? 'Ku dar Xusuusin' : 'Add Reminder'}
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <Input
            label={dict.common.title}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
          <Select label={dict.common.category} value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="Reminder">General Reminder</option>
            <option value="Education">Education</option>
            <option value="Finance">Finance</option>
            <option value="Health">Health</option>
            <option value="Worship">Worship</option>
            <option value="Routine">Routine</option>
          </Select>
          <Input
            label={language === 'so' ? 'Waqtiga Xusuusinta' : 'Due Date & Time'}
            type="datetime-local"
            value={dueAt}
            onChange={(e) => setDueAt(e.target.value)}
          />
          <TextArea label={dict.common.notes} value={body} onChange={(e) => setBody(e.target.value)} />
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
