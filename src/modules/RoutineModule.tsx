import React, { useMemo, useState } from 'react';
import {
  CalendarCheck,
  Plus,
  Trash2,
  CheckCircle2,
  Circle,
  Flame,
  Sparkles,
  AlertTriangle,
} from 'lucide-react';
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
import type { Habit, Priority, Task } from '../shared/types';

function computeStreak(dates: string[]): number {
  const set = new Set(dates);
  let streak = 0;
  const cursor = new Date();
  for (let i = 0; i < 365; i++) {
    const dStr = cursor.toISOString().slice(0, 10);
    if (set.has(dStr)) {
      streak += 1;
    } else if (i > 0) {
      break;
    }
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export const RoutineModule: React.FC = () => {
  const { data, dict, saveRecord, removeRecord, notify, setActiveModule } = useLifeOS();

  const [tab, setTab] = useState<'planner' | 'habits' | 'calendar'>('planner');
  const [calMode, setCalMode] = useState<'daily' | 'weekly' | 'monthly'>('weekly');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().slice(0, 10));
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [habitModalOpen, setHabitModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ col: 'tasks' | 'habits'; id: string } | null>(null);

  // Task form
  const [tTitle, setTTitle] = useState('');
  const [tDesc, setTDesc] = useState('');
  const [tDate, setTDate] = useState(new Date().toISOString().slice(0, 10));
  const [tStart, setTStart] = useState('09:00');
  const [tEnd, setTEnd] = useState('10:00');
  const [tPriority, setTPriority] = useState<Priority>('medium');
  const [tCategory, setTCategory] = useState('Work');
  const [tRecurring, setTRecurring] = useState<Task['recurring']>('none');

  // Habit form
  const [hTitle, setHTitle] = useState('');
  const [hFreq, setHFreq] = useState<Habit['frequency']>('daily');
  const [hCat, setHCat] = useState('Health');

  const todayStr = new Date().toISOString().slice(0, 10);

  const dayTasks = useMemo(
    () =>
      data.tasks
        .filter((t) => t.date === selectedDate)
        .sort((a, b) => (a.startTime || '99:99').localeCompare(b.startTime || '99:99')),
    [data.tasks, selectedDate]
  );

  // Detect overlapping task times on selectedDate
  const conflicts = useMemo(() => {
    const list: string[] = [];
    for (let i = 0; i < dayTasks.length - 1; i++) {
      const a = dayTasks[i];
      const b = dayTasks[i + 1];
      if (a.startTime && a.endTime && b.startTime && a.endTime > b.startTime) {
        list.push(`"${a.title}" (${a.startTime}–${a.endTime}) overlaps with "${b.title}" (${b.startTime})`);
      }
    }
    return list;
  }, [dayTasks]);

  const completionRate = useMemo(() => {
    if (data.tasks.length === 0) return 0;
    return Math.round((data.tasks.filter((t) => t.completed).length / data.tasks.length) * 100);
  }, [data.tasks]);

  const handleSaveTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tTitle.trim()) return;
    await saveRecord<Omit<Task, 'id' | 'ownerId' | 'clientUpdatedAtMs'>>('tasks', {
      title: tTitle.trim(),
      description: tDesc.trim() || undefined,
      date: tDate,
      startTime: tStart || undefined,
      endTime: tEnd || undefined,
      priority: tPriority,
      category: tCategory.trim() || 'General',
      recurring: tRecurring,
      completed: false,
    });
    setTTitle('');
    setTDesc('');
    setTaskModalOpen(false);
    notify(dict.common.savedSuccess, 'success');
  };

  const handleSaveHabit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hTitle.trim()) return;
    await saveRecord<Omit<Habit, 'id' | 'ownerId' | 'clientUpdatedAtMs'>>('habits', {
      title: hTitle.trim(),
      frequency: hFreq,
      category: hCat.trim() || 'Routine',
      completedDates: [],
      currentStreak: 0,
      bestStreak: 0,
    });
    setHTitle('');
    setHabitModalOpen(false);
    notify(dict.common.savedSuccess, 'success');
  };

  const toggleHabitToday = async (habit: Habit) => {
    const done = habit.completedDates.includes(todayStr);
    const nextDates = done
      ? habit.completedDates.filter((d) => d !== todayStr)
      : [...habit.completedDates, todayStr].slice(-390);
    const nextStreak = computeStreak(nextDates);
    const nextBest = Math.max(habit.bestStreak, nextStreak);
    await saveRecord('habits', {
      ...habit,
      completedDates: nextDates,
      currentStreak: nextStreak,
      bestStreak: nextBest,
    });
  };

  const weekDates = useMemo(() => {
    const base = new Date(selectedDate + 'T12:00:00');
    const day = base.getDay();
    const start = new Date(base);
    start.setDate(base.getDate() - day);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d.toISOString().slice(0, 10);
    });
  }, [selectedDate]);

  const monthDates = useMemo(() => {
    const [y, m] = selectedDate.split('-').map(Number);
    const daysInMonth = new Date(y, m, 0).getDate();
    return Array.from({ length: daysInMonth }, (_, i) => {
      const dd = String(i + 1).padStart(2, '0');
      return `${y}-${String(m).padStart(2, '0')}-${dd}`;
    });
  }, [selectedDate]);

  const askRoutineAI = () => {
    sessionStorage.setItem(
      'lifeos_ai_prefill',
      JSON.stringify({
        mode: 'routine',
        prompt:
          'Analyze my daily tasks, recurring activities, habit consistency, and schedule conflicts. Propose a balanced, realistic daily schedule for my approval.',
      })
    );
    setActiveModule('ai');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">{dict.routine.title}</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {dict.routine.subtitle} · {dict.routine.completionRate}: <span className="font-mono">{completionRate}%</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="ai" onClick={askRoutineAI}>
            <Sparkles className="w-3.5 h-3.5" />
            {dict.routine.askRoutineAI}
          </Button>
          <Button size="sm" variant="secondary" onClick={() => setHabitModalOpen(true)}>
            <Plus className="w-3.5 h-3.5" />
            {dict.routine.addHabit}
          </Button>
          <Button size="sm" onClick={() => setTaskModalOpen(true)}>
            <Plus className="w-3.5 h-3.5" />
            {dict.routine.addTask}
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedTabs
          active={tab}
          onChange={(id) => setTab(id as typeof tab)}
          tabs={[
            { id: 'planner', label: dict.routine.planner, count: dayTasks.length },
            { id: 'habits', label: dict.routine.habits, count: data.habits.length },
            { id: 'calendar', label: dict.routine.calendar },
          ]}
        />
        <Input
          type="date"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
          className="!w-auto"
        />
      </div>

      {conflicts.length > 0 && (
        <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/50 px-4 py-3 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <div className="space-y-1">
            {conflicts.map((c, idx) => (
              <p key={idx}>{c}</p>
            ))}
          </div>
        </div>
      )}

      {tab === 'planner' && (
        <Card className="space-y-4">
          <h3 className="font-display text-base font-semibold">
            {dict.routine.planner} · <span className="font-mono">{selectedDate}</span>
          </h3>
          {dayTasks.length === 0 ? (
            <EmptyState
              icon={<CalendarCheck className="w-6 h-6" />}
              title={dict.common.noData}
              description="Plan tasks with start/end times, categories, and recurring schedules."
              actionLabel={dict.routine.addTask}
              onAction={() => {
                setTDate(selectedDate);
                setTaskModalOpen(true);
              }}
            />
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {dayTasks.map((task) => (
                <div key={task.id} className="py-3.5 flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => void saveRecord('tasks', { ...task, completed: !task.completed })}
                    className="flex items-start gap-3 text-left flex-1 min-w-0 cursor-pointer"
                  >
                    {task.completed ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <Circle className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0">
                      <p className={`text-sm font-medium ${task.completed ? 'line-through text-slate-400' : ''}`}>
                        {task.title}
                      </p>
                      <p className="text-xs text-slate-500 font-mono">
                        {task.startTime || '--:--'}
                        {task.endTime ? `–${task.endTime}` : ''} · {task.priority}
                        {task.category ? ` · ${task.category}` : ''}
                        {task.recurring !== 'none' ? ` · ${task.recurring}` : ''}
                      </p>
                      {task.description && (
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{task.description}</p>
                      )}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget({ col: 'tasks', id: task.id })}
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

      {tab === 'habits' && (
        <Card className="space-y-4">
          {data.habits.length === 0 ? (
            <EmptyState
              icon={<Flame className="w-6 h-6" />}
              title={dict.common.noData}
              description="Track daily or weekly habits and monitor streaks."
              actionLabel={dict.routine.addHabit}
              onAction={() => setHabitModalOpen(true)}
            />
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {data.habits.map((h) => {
                const doneToday = h.completedDates.includes(todayStr);
                return (
                  <div key={h.id} className="py-3.5 flex items-center justify-between gap-4">
                    <button
                      type="button"
                      onClick={() => void toggleHabitToday(h)}
                      className="flex items-center gap-3 text-left flex-1 min-w-0 cursor-pointer"
                    >
                      {doneToday ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                      ) : (
                        <Circle className="w-5 h-5 text-slate-400 shrink-0" />
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-semibold truncate">{h.title}</p>
                        <p className="text-xs text-slate-500">
                          {h.frequency} · {h.category || 'Routine'} · {dict.routine.streak}:{' '}
                          <span className="font-mono font-semibold text-amber-600 dark:text-amber-400">
                            {h.currentStreak}d
                          </span>{' '}
                          · {dict.routine.bestStreak}: <span className="font-mono">{h.bestStreak}d</span>
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget({ col: 'habits', id: h.id })}
                      className="p-2 text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      )}

      {tab === 'calendar' && (
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-semibold">{dict.routine.calendar}</h3>
            <SegmentedTabs
              active={calMode}
              onChange={(v) => setCalMode(v as typeof calMode)}
              tabs={[
                { id: 'daily', label: 'Daily' },
                { id: 'weekly', label: 'Weekly' },
                { id: 'monthly', label: 'Monthly' },
              ]}
            />
          </div>

          {calMode === 'daily' && (
            <div className="space-y-2">
              {dayTasks.length === 0 ? (
                <p className="text-sm text-slate-500 py-6 text-center">{dict.common.noData}</p>
              ) : (
                dayTasks.map((t) => (
                  <div key={t.id} className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 flex justify-between text-sm">
                    <span>{t.title}</span>
                    <span className="font-mono text-xs text-slate-500">{t.startTime || '--:--'}</span>
                  </div>
                ))
              )}
            </div>
          )}

          {calMode === 'weekly' && (
            <div className="grid grid-cols-1 sm:grid-cols-7 gap-3">
              {weekDates.map((d) => {
                const list = data.tasks.filter((t) => t.date === d);
                const isSelected = d === selectedDate;
                return (
                  <div
                    key={d}
                    onClick={() => setSelectedDate(d)}
                    className={`rounded-xl border p-3 min-h-[120px] cursor-pointer transition-colors ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50/40 dark:bg-blue-950/20'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <p className="font-mono text-xs font-semibold mb-2">{d.slice(5)}</p>
                    <div className="space-y-1">
                      {list.slice(0, 4).map((t) => (
                        <p key={t.id} className="text-[11px] truncate text-slate-700 dark:text-slate-300">
                          {t.startTime ? `${t.startTime} ` : ''}
                          {t.title}
                        </p>
                      ))}
                      {list.length > 4 && <p className="text-[10px] text-slate-400">+{list.length - 4} more</p>}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {calMode === 'monthly' && (
            <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
              {monthDates.map((d) => {
                const count = data.tasks.filter((t) => t.date === d).length;
                const isSelected = d === selectedDate;
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setSelectedDate(d)}
                    className={`rounded-xl border p-2.5 text-left cursor-pointer ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50/50 dark:bg-blue-950/30'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <span className="font-mono text-xs font-semibold">{d.slice(8)}</span>
                    {count > 0 && (
                      <p className="mt-1 font-mono text-[11px] text-blue-600 dark:text-blue-400">{count} tasks</p>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </Card>
      )}

      {/* Task Modal */}
      <Modal open={taskModalOpen} onClose={() => setTaskModalOpen(false)} title={dict.routine.addTask}>
        <form onSubmit={handleSaveTask} className="space-y-4">
          <Input label={dict.common.title} value={tTitle} onChange={(e) => setTTitle(e.target.value)} required />
          <div className="grid grid-cols-3 gap-3">
            <Input label={dict.common.date} type="date" value={tDate} onChange={(e) => setTDate(e.target.value)} required />
            <Input label={dict.routine.startTime} type="time" value={tStart} onChange={(e) => setTStart(e.target.value)} />
            <Input label={dict.routine.endTime} type="time" value={tEnd} onChange={(e) => setTEnd(e.target.value)} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Select label={dict.common.priority} value={tPriority} onChange={(e) => setTPriority(e.target.value as Priority)}>
              <option value="low">{dict.common.low}</option>
              <option value="medium">{dict.common.medium}</option>
              <option value="high">{dict.common.high}</option>
            </Select>
            <Input label={dict.common.category} value={tCategory} onChange={(e) => setTCategory(e.target.value)} />
            <Select label={dict.finance.recurring} value={tRecurring} onChange={(e) => setTRecurring(e.target.value as Task['recurring'])}>
              <option value="none">None</option>
              <option value="daily">{dict.routine.daily}</option>
              <option value="weekly">{dict.routine.weekly}</option>
              <option value="monthly">{dict.finance.monthly}</option>
            </Select>
          </div>
          <TextArea label={dict.common.description} value={tDesc} onChange={(e) => setTDesc(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setTaskModalOpen(false)}>{dict.common.cancel}</Button>
            <Button type="submit">{dict.common.save}</Button>
          </div>
        </form>
      </Modal>

      {/* Habit Modal */}
      <Modal open={habitModalOpen} onClose={() => setHabitModalOpen(false)} title={dict.routine.addHabit}>
        <form onSubmit={handleSaveHabit} className="space-y-4">
          <Input label={dict.common.title} value={hTitle} onChange={(e) => setHTitle(e.target.value)} required />
          <div className="grid grid-cols-2 gap-3">
            <Select label={dict.routine.frequency} value={hFreq} onChange={(e) => setHFreq(e.target.value as Habit['frequency'])}>
              <option value="daily">{dict.routine.daily}</option>
              <option value="weekly">{dict.routine.weekly}</option>
              <option value="custom">{dict.routine.custom}</option>
            </Select>
            <Input label={dict.common.category} value={hCat} onChange={(e) => setHCat(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setHabitModalOpen(false)}>{dict.common.cancel}</Button>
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
