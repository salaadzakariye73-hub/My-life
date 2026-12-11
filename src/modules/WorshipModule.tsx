import React, { useMemo, useState } from 'react';
import { MoonStar, Plus, Trash2, Sparkles, CheckCircle2, Circle, BookOpen, ExternalLink } from 'lucide-react';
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
import type { AdhkarLog, PrayerLog, PrayerStatus, QuranLog } from '../shared/types';

type PrayerName = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export const WorshipModule: React.FC = () => {
  const { data, dict, saveRecord, removeRecord, notify, setActiveModule } = useLifeOS();

  const [tab, setTab] = useState<'prayers' | 'quran' | 'adhkar' | 'courses'>('prayers');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().slice(0, 10));
  const [quranModalOpen, setQuranModalOpen] = useState(false);
  const [adhkarModalOpen, setAdhkarModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ col: 'quranLogs' | 'adhkarLogs'; id: string } | null>(null);

  // Quran form
  const [surah, setSurah] = useState('');
  const [ayahFrom, setAyahFrom] = useState('1');
  const [ayahTo, setAyahTo] = useState('10');
  const [mode, setMode] = useState<QuranLog['mode']>('reading');
  const [completedAyahs, setCompletedAyahs] = useState('10');
  const [reflection, setReflection] = useState('');

  // Adhkar / Course form
  const [adhType, setAdhType] = useState<AdhkarLog['type']>('morning_adhkar');
  const [adhTitle, setAdhTitle] = useState('');
  const [adhUrl, setAdhUrl] = useState('');
  const [adhTarget, setAdhTarget] = useState('33');
  const [adhNotes, setAdhNotes] = useState('');

  const prayerLog = useMemo(
    () => data.prayerLogs.find((p) => p.date === selectedDate),
    [data.prayerLogs, selectedDate]
  );

  const setPrayerStatus = async (prayer: PrayerName, status: PrayerStatus) => {
    const base: Omit<PrayerLog, 'id' | 'ownerId' | 'clientUpdatedAtMs'> = prayerLog || {
      date: selectedDate,
      fajr: 'pending',
      dhuhr: 'pending',
      asr: 'pending',
      maghrib: 'pending',
      isha: 'pending',
    };
    await saveRecord('prayerLogs', {
      ...base,
      id: prayerLog?.id || `prayer_${selectedDate}`,
      [prayer]: status,
    });
  };

  const weeklyPrayerStats = useMemo(() => {
    const last7 = data.prayerLogs.slice(0, 7);
    let totalDone = 0;
    for (const p of last7) {
      (['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const).forEach((k) => {
        if (p[k] === 'on_time' || p[k] === 'late') totalDone += 1;
      });
    }
    return { days: last7.length, completed: totalDone, total: last7.length * 5 };
  }, [data.prayerLogs]);

  const handleSaveQuran = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!surah.trim()) return;
    await saveRecord<Omit<QuranLog, 'id' | 'ownerId' | 'clientUpdatedAtMs'>>('quranLogs', {
      surah: surah.trim(),
      ayahFrom: Number(ayahFrom) || undefined,
      ayahTo: Number(ayahTo) || undefined,
      mode,
      completedAyahs: Number(completedAyahs) || 0,
      reflection: reflection.trim() || undefined,
      date: selectedDate,
    });
    setSurah('');
    setReflection('');
    setQuranModalOpen(false);
    notify(dict.common.savedSuccess, 'success');
  };

  const handleSaveAdhkar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adhTitle.trim()) return;
    await saveRecord<Omit<AdhkarLog, 'id' | 'ownerId' | 'clientUpdatedAtMs'>>('adhkarLogs', {
      type: adhType,
      title: adhTitle.trim(),
      url: adhUrl.trim() || undefined,
      targetCount: Number(adhTarget) || undefined,
      completedCount: 0,
      notes: adhNotes.trim() || undefined,
      completed: false,
      date: selectedDate,
    });
    setAdhTitle('');
    setAdhUrl('');
    setAdhNotes('');
    setAdhkarModalOpen(false);
    notify(dict.common.savedSuccess, 'success');
  };

  const askWorshipAI = () => {
    sessionStorage.setItem(
      'lifeos_ai_prefill',
      JSON.stringify({
        mode: 'worship',
        prompt:
          "Help organize my daily worship routine, Qur'an memorization & revision schedule, and review my recent Qur'an and prayer logs respectfully.",
      })
    );
    setActiveModule('ai');
  };

  const prayersList: Array<{ key: PrayerName; label: string }> = [
    { key: 'fajr', label: dict.worship.fajr },
    { key: 'dhuhr', label: dict.worship.dhuhr },
    { key: 'asr', label: dict.worship.asr },
    { key: 'maghrib', label: dict.worship.maghrib },
    { key: 'isha', label: dict.worship.isha },
  ];

  const adhkarItems = data.adhkarLogs.filter((a) => a.type !== 'islamic_course');
  const courseItems = data.adhkarLogs.filter((a) => a.type === 'islamic_course');

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">{dict.worship.title}</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">{dict.worship.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="ai" onClick={askWorshipAI}>
            <Sparkles className="w-3.5 h-3.5" />
            {dict.worship.askWorshipAI}
          </Button>
          <Input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="!w-auto"
          />
        </div>
      </div>

      <p className="text-xs text-slate-500 dark:text-slate-400">{dict.worship.scholarDisclaimer}</p>

      <SegmentedTabs
        active={tab}
        onChange={(id) => setTab(id as typeof tab)}
        tabs={[
          { id: 'prayers', label: dict.worship.prayers },
          { id: 'quran', label: dict.worship.quran, count: data.quranLogs.length },
          { id: 'adhkar', label: dict.worship.adhkar, count: adhkarItems.length },
          { id: 'courses', label: dict.worship.courses, count: courseItems.length },
        ]}
      />

      {tab === 'prayers' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-8 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold">
                {dict.worship.prayers} · <span className="font-mono">{selectedDate}</span>
              </h3>
              <span className="text-xs text-slate-500">
                Method: {data.profile?.prayerMethod || 'Muslim World League'}
              </span>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {prayersList.map((p) => {
                const currentStatus: PrayerStatus = prayerLog ? prayerLog[p.key] : 'pending';
                return (
                  <div key={p.key} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-sm font-semibold text-slate-900 dark:text-white">{p.label}</span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(
                        [
                          { id: 'on_time', label: dict.worship.onTime },
                          { id: 'late', label: dict.worship.late },
                          { id: 'missed', label: dict.worship.missed },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => void setPrayerStatus(p.key, opt.id)}
                          className={`min-h-[36px] px-3 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                            currentStatus === opt.id
                              ? opt.id === 'on_time'
                                ? 'bg-emerald-600 text-white border-emerald-600'
                                : opt.id === 'late'
                                ? 'bg-amber-500 text-white border-amber-500'
                                : 'bg-red-600 text-white border-red-600'
                              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          <Card className="lg:col-span-4 space-y-4">
            <h3 className="font-display text-base font-semibold">Recent Summary</h3>
            <p className="font-mono text-2xl font-bold tabular-nums">
              {weeklyPrayerStats.completed} / {weeklyPrayerStats.total || 5}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Recorded across {weeklyPrayerStats.days} logged day{weeklyPrayerStats.days === 1 ? '' : 's'}.
            </p>
          </Card>
        </div>
      )}

      {tab === 'quran' && (
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-semibold">{dict.worship.quran}</h3>
            <Button size="sm" onClick={() => setQuranModalOpen(true)}>
              <Plus className="w-3.5 h-3.5" />
              Log Qur&apos;an Session
            </Button>
          </div>
          {data.quranLogs.length === 0 ? (
            <EmptyState
              icon={<BookOpen className="w-6 h-6" />}
              title={dict.common.noData}
              description="Track surahs, ayah ranges, memorization, revision, and reflections."
            />
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {data.quranLogs.map((q) => (
                <div key={q.id} className="py-3.5 flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold">
                      {q.surah}{' '}
                      {q.ayahFrom && q.ayahTo ? (
                        <span className="font-mono text-xs text-slate-500">
                          ({q.ayahFrom}–{q.ayahTo})
                        </span>
                      ) : null}
                    </p>
                    <p className="text-xs text-slate-500">
                      {q.date} · {q.mode} · {q.completedAyahs} ayahs
                    </p>
                    {q.reflection && (
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{q.reflection}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget({ col: 'quranLogs', id: q.id })}
                    className="p-2 text-slate-400 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {(tab === 'adhkar' || tab === 'courses') && (
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-semibold">
              {tab === 'adhkar' ? dict.worship.adhkar : dict.worship.courses}
            </h3>
            <Button
              size="sm"
              onClick={() => {
                setAdhType(tab === 'courses' ? 'islamic_course' : 'morning_adhkar');
                setAdhkarModalOpen(true);
              }}
            >
              <Plus className="w-3.5 h-3.5" />
              {dict.common.add}
            </Button>
          </div>
          {(tab === 'adhkar' ? adhkarItems : courseItems).length === 0 ? (
            <EmptyState
              icon={<MoonStar className="w-6 h-6" />}
              title={dict.common.noData}
              description={
                tab === 'adhkar'
                  ? 'Track morning/evening adhkar and daily dhikr goals.'
                  : 'Save Islamic courses, lectures, and study notes.'
              }
            />
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {(tab === 'adhkar' ? adhkarItems : courseItems).map((item) => (
                <div key={item.id} className="py-3.5 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => void saveRecord('adhkarLogs', { ...item, completed: !item.completed })}
                    className="flex items-center gap-3 text-left flex-1 min-w-0 cursor-pointer"
                  >
                    {item.completed ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    ) : (
                      <Circle className="w-5 h-5 text-slate-400 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p className={`text-sm font-medium ${item.completed ? 'line-through text-slate-400' : ''}`}>
                        {item.title}
                      </p>
                      <p className="text-xs text-slate-500">
                        {item.date} · {item.type.replace('_', ' ')}
                        {item.targetCount ? ` · Target ${item.targetCount}` : ''}
                      </p>
                    </div>
                  </button>
                  <div className="flex items-center gap-1">
                    {item.url && /^https?:\/\//i.test(item.url) && (
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 text-blue-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => setDeleteTarget({ col: 'adhkarLogs', id: item.id })}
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

      {/* Quran Modal */}
      <Modal open={quranModalOpen} onClose={() => setQuranModalOpen(false)} title={dict.worship.quran}>
        <form onSubmit={handleSaveQuran} className="space-y-4">
          <Input label={dict.worship.surah} value={surah} onChange={(e) => setSurah(e.target.value)} required />
          <div className="grid grid-cols-3 gap-3">
            <Input label={dict.worship.ayahFrom} type="number" min="1" value={ayahFrom} onChange={(e) => setAyahFrom(e.target.value)} />
            <Input label={dict.worship.ayahTo} type="number" min="1" value={ayahTo} onChange={(e) => setAyahTo(e.target.value)} />
            <Input label={dict.worship.completedAyahs} type="number" min="0" value={completedAyahs} onChange={(e) => setCompletedAyahs(e.target.value)} />
          </div>
          <Select label={dict.worship.mode} value={mode} onChange={(e) => setMode(e.target.value as QuranLog['mode'])}>
            <option value="reading">{dict.worship.reading}</option>
            <option value="memorization">{dict.worship.memorization}</option>
            <option value="revision">{dict.worship.revision}</option>
          </Select>
          <TextArea label={dict.worship.reflection} value={reflection} onChange={(e) => setReflection(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setQuranModalOpen(false)}>{dict.common.cancel}</Button>
            <Button type="submit">{dict.common.save}</Button>
          </div>
        </form>
      </Modal>

      {/* Adhkar / Course Modal */}
      <Modal open={adhkarModalOpen} onClose={() => setAdhkarModalOpen(false)} title={dict.common.add}>
        <form onSubmit={handleSaveAdhkar} className="space-y-4">
          <Select label="Type" value={adhType} onChange={(e) => setAdhType(e.target.value as AdhkarLog['type'])}>
            <option value="morning_adhkar">{dict.worship.morningAdhkar}</option>
            <option value="evening_adhkar">{dict.worship.eveningAdhkar}</option>
            <option value="dhikr_goal">{dict.worship.dhikrGoal}</option>
            <option value="islamic_course">{dict.worship.islamicCourse}</option>
          </Select>
          <Input label={dict.common.title} value={adhTitle} onChange={(e) => setAdhTitle(e.target.value)} required />
          {adhType === 'islamic_course' ? (
            <Input label={dict.skills.url} type="url" placeholder="https://..." value={adhUrl} onChange={(e) => setAdhUrl(e.target.value)} />
          ) : (
            <Input label="Target Count" type="number" min="1" value={adhTarget} onChange={(e) => setAdhTarget(e.target.value)} />
          )}
          <TextArea label={dict.common.notes} value={adhNotes} onChange={(e) => setAdhNotes(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setAdhkarModalOpen(false)}>{dict.common.cancel}</Button>
            <Button type="submit">{dict.common.save}</Button>
          </div>
        </form>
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
