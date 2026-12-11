import React, { useState } from 'react';
import { Target, Plus, Trash2, CheckCircle2, Circle, Sparkles, BookOpen } from 'lucide-react';
import { useLifeOS } from '../context/LifeOSContext';
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Input,
  Modal,
  ProgressBar,
  SegmentedTabs,
  Select,
  TextArea,
} from '../components/ui/DesignSystem';
import { generateId } from '../lib/syncEngine';
import type { Goal, JournalEntry, Priority } from '../shared/types';

export const GoalsModule: React.FC = () => {
  const { data, dict, saveRecord, removeRecord, notify, setActiveModule } = useLifeOS();

  const [tab, setTab] = useState<'goals' | 'journal'>('goals');
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [journalModalOpen, setJournalModalOpen] = useState(false);
  const [milestoneInputs, setMilestoneInputs] = useState<Record<string, string>>({});
  const [deleteTarget, setDeleteTarget] = useState<{ col: 'goals' | 'journalEntries'; id: string } | null>(null);

  // Goal form
  const [gTitle, setGTitle] = useState('');
  const [gDesc, setGDesc] = useState('');
  const [gHorizon, setGHorizon] = useState<Goal['horizon']>('medium');
  const [gCategory, setGCategory] = useState<Goal['category']>('personal');
  const [gPriority, setGPriority] = useState<Priority>('medium');
  const [gDate, setGDate] = useState('');

  // Journal form
  const [jType, setJType] = useState<JournalEntry['entryType']>('reflection');
  const [jTitle, setJTitle] = useState('');
  const [jContent, setJContent] = useState('');
  const [jDate, setJDate] = useState(new Date().toISOString().slice(0, 10));

  const handleSaveGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gTitle.trim()) return;
    await saveRecord<Omit<Goal, 'id' | 'ownerId' | 'clientUpdatedAtMs'>>('goals', {
      title: gTitle.trim(),
      description: gDesc.trim() || undefined,
      horizon: gHorizon,
      category: gCategory,
      targetDate: gDate || undefined,
      priority: gPriority,
      status: 'active',
      progress: 0,
      milestones: [],
    });
    setGTitle('');
    setGDesc('');
    setGoalModalOpen(false);
    notify(dict.common.savedSuccess, 'success');
  };

  const addMilestone = async (goal: Goal) => {
    const title = (milestoneInputs[goal.id] || '').trim();
    if (!title) return;
    const nextMilestones = [...goal.milestones, { id: generateId(), title, completed: false }];
    const done = nextMilestones.filter((m) => m.completed).length;
    const progress = Math.round((done / nextMilestones.length) * 100);
    await saveRecord('goals', { ...goal, milestones: nextMilestones, progress });
    setMilestoneInputs((prev) => ({ ...prev, [goal.id]: '' }));
  };

  const toggleMilestone = async (goal: Goal, milestoneId: string) => {
    const nextMilestones = goal.milestones.map((m) =>
      m.id === milestoneId ? { ...m, completed: !m.completed } : m
    );
    const done = nextMilestones.filter((m) => m.completed).length;
    const progress = nextMilestones.length > 0 ? Math.round((done / nextMilestones.length) * 100) : goal.progress;
    const status = progress === 100 ? 'completed' : goal.status === 'completed' ? 'active' : goal.status;
    await saveRecord('goals', { ...goal, milestones: nextMilestones, progress, status });
  };

  const handleSaveJournal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!jTitle.trim() || !jContent.trim()) return;
    await saveRecord<Omit<JournalEntry, 'id' | 'ownerId' | 'clientUpdatedAtMs'>>('journalEntries', {
      date: jDate,
      entryType: jType,
      title: jTitle.trim(),
      content: jContent.trim(),
    });
    setJTitle('');
    setJContent('');
    setJournalModalOpen(false);
    notify(dict.common.savedSuccess, 'success');
  };

  const askGoalsAI = () => {
    sessionStorage.setItem(
      'lifeos_ai_prefill',
      JSON.stringify({
        mode: 'goals',
        prompt:
          'Review my active and delayed goals, identify unrealistic timelines or neglected goals, and propose achievable milestones for my approval.',
      })
    );
    setActiveModule('ai');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">{dict.goals.title}</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">{dict.goals.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="ai" onClick={askGoalsAI}>
            <Sparkles className="w-3.5 h-3.5" />
            {dict.goals.askGoalsAI}
          </Button>
          <Button size="sm" variant="secondary" onClick={() => setJournalModalOpen(true)}>
            <Plus className="w-3.5 h-3.5" />
            {dict.goals.addJournal}
          </Button>
          <Button size="sm" onClick={() => setGoalModalOpen(true)}>
            <Plus className="w-3.5 h-3.5" />
            {dict.goals.addGoal}
          </Button>
        </div>
      </div>

      <SegmentedTabs
        active={tab}
        onChange={(id) => setTab(id as typeof tab)}
        tabs={[
          { id: 'goals', label: dict.goals.goalsTab, count: data.goals.length },
          { id: 'journal', label: dict.goals.journalTab, count: data.journalEntries.length },
        ]}
      />

      {tab === 'goals' && (
        <>
          {data.goals.length === 0 ? (
            <EmptyState
              icon={<Target className="w-6 h-6" />}
              title={dict.common.noData}
              description="Define short, medium, and long-term goals with measurable milestones."
              actionLabel={dict.goals.addGoal}
              onAction={() => setGoalModalOpen(true)}
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {data.goals.map((goal) => (
                <Card key={goal.id} className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-slate-500">
                        {goal.category} · {goal.horizon}-term · {goal.status}
                        {goal.targetDate ? ` · ${goal.targetDate}` : ''}
                      </p>
                      <h3 className="mt-1 font-display text-base font-semibold">{goal.title}</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget({ col: 'goals', id: goal.id })}
                      className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  {goal.description && (
                    <p className="text-xs text-slate-600 dark:text-slate-400">{goal.description}</p>
                  )}
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs font-mono">
                      <span>{dict.goals.milestones}</span>
                      <span>{goal.progress}%</span>
                    </div>
                    <ProgressBar value={goal.progress} tone={goal.status === 'completed' ? 'emerald' : 'blue'} />
                  </div>

                  <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    {goal.milestones.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => void toggleMilestone(goal, m.id)}
                        className="w-full flex items-center gap-2.5 text-left text-xs cursor-pointer py-1"
                      >
                        {m.completed ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        ) : (
                          <Circle className="w-4 h-4 text-slate-400 shrink-0" />
                        )}
                        <span className={m.completed ? 'line-through text-slate-400' : ''}>{m.title}</span>
                      </button>
                    ))}
                    <div className="flex gap-2 pt-1">
                      <input
                        type="text"
                        placeholder={dict.goals.addMilestone}
                        value={milestoneInputs[goal.id] || ''}
                        onChange={(e) =>
                          setMilestoneInputs((prev) => ({ ...prev, [goal.id]: e.target.value }))
                        }
                        className="flex-1 min-h-[36px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs"
                      />
                      <Button size="sm" variant="secondary" onClick={() => void addMilestone(goal)}>
                        {dict.common.add}
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </>
      )}

      {tab === 'journal' && (
        <Card className="space-y-4">
          {data.journalEntries.length === 0 ? (
            <EmptyState
              icon={<BookOpen className="w-6 h-6" />}
              title={dict.common.noData}
              description="Record daily reflections, lessons learned, achievements, and future plans."
              actionLabel={dict.goals.addJournal}
              onAction={() => setJournalModalOpen(true)}
            />
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {data.journalEntries.map((entry) => (
                <div key={entry.id} className="py-4 flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-xs text-slate-500 font-mono">
                      {entry.date} · {entry.entryType}
                    </p>
                    <h4 className="text-sm font-semibold">{entry.title}</h4>
                    <p className="text-sm text-slate-600 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
                      {entry.content}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget({ col: 'journalEntries', id: entry.id })}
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

      {/* Goal Modal */}
      <Modal open={goalModalOpen} onClose={() => setGoalModalOpen(false)} title={dict.goals.addGoal}>
        <form onSubmit={handleSaveGoal} className="space-y-4">
          <Input label={dict.common.title} value={gTitle} onChange={(e) => setGTitle(e.target.value)} required />
          <div className="grid grid-cols-2 gap-3">
            <Select label={dict.goals.horizon} value={gHorizon} onChange={(e) => setGHorizon(e.target.value as Goal['horizon'])}>
              <option value="short">{dict.goals.shortTerm}</option>
              <option value="medium">{dict.goals.mediumTerm}</option>
              <option value="long">{dict.goals.longTerm}</option>
            </Select>
            <Select label={dict.common.category} value={gCategory} onChange={(e) => setGCategory(e.target.value as Goal['category'])}>
              <option value="personal">Personal</option>
              <option value="education">Education</option>
              <option value="skills">Skills</option>
              <option value="finance">Finance</option>
              <option value="health">Health</option>
              <option value="worship">Worship</option>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Select label={dict.common.priority} value={gPriority} onChange={(e) => setGPriority(e.target.value as Priority)}>
              <option value="low">{dict.common.low}</option>
              <option value="medium">{dict.common.medium}</option>
              <option value="high">{dict.common.high}</option>
            </Select>
            <Input label={dict.skills.targetDate} type="date" value={gDate} onChange={(e) => setGDate(e.target.value)} />
          </div>
          <TextArea label={dict.common.description} value={gDesc} onChange={(e) => setGDesc(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setGoalModalOpen(false)}>{dict.common.cancel}</Button>
            <Button type="submit">{dict.common.save}</Button>
          </div>
        </form>
      </Modal>

      {/* Journal Modal */}
      <Modal open={journalModalOpen} onClose={() => setJournalModalOpen(false)} title={dict.goals.addJournal}>
        <form onSubmit={handleSaveJournal} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Select label={dict.goals.entryType} value={jType} onChange={(e) => setJType(e.target.value as JournalEntry['entryType'])}>
              <option value="reflection">Reflection</option>
              <option value="lesson">Lesson Learned</option>
              <option value="achievement">Achievement</option>
              <option value="challenge">Challenge</option>
              <option value="plan">Future Plan</option>
            </Select>
            <Input label={dict.common.date} type="date" value={jDate} onChange={(e) => setJDate(e.target.value)} required />
          </div>
          <Input label={dict.common.title} value={jTitle} onChange={(e) => setJTitle(e.target.value)} required />
          <TextArea label={dict.common.notes} value={jContent} onChange={(e) => setJContent(e.target.value)} rows={5} required />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setJournalModalOpen(false)}>{dict.common.cancel}</Button>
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
