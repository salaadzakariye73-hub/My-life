import React, { useMemo, useState } from 'react';
import {
  CheckSquare,
  Plus,
  Sparkles,
  ArrowUpRight,
  CalendarClock,
  GraduationCap,
  Code2,
  Wallet,
  HeartPulse,
  MoonStar,
  Target,
  Bell,
} from 'lucide-react';
import { useLifeOS } from '../context/LifeOSContext';
import { Button, Card, Input, Modal, ProgressBar, Select } from '../components/ui/DesignSystem';
import { convertCurrency, formatMoney, generateLocalOfflineInsights } from '../lib/offlineAI';
import type { Currency, Priority, Task, Transaction } from '../shared/types';

export const DashboardView: React.FC = () => {
  const {
    data,
    dict,
    language,
    currency,
    exchangeRateSosPerUsd,
    setActiveModule,
    saveRecord,
    notify,
  } = useLifeOS();

  const [quickTaskOpen, setQuickTaskOpen] = useState(false);
  const [quickExpenseOpen, setQuickExpenseOpen] = useState(false);

  const [taskTitle, setTaskTitle] = useState('');
  const [taskTime, setTaskTime] = useState('09:00');
  const [taskPriority, setTaskPriority] = useState<Priority>('medium');

  const [expName, setExpName] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [expCurrency, setExpCurrency] = useState<Currency>(currency);
  const [expCategory, setExpCategory] = useState('Food');

  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  const hour = now.getHours();
  const greeting =
    hour < 12
      ? dict.dashboard.greetingMorning
      : hour < 17
      ? dict.dashboard.greetingAfternoon
      : dict.dashboard.greetingEvening;

  const formattedDate = new Intl.DateTimeFormat(language === 'so' ? 'so-SO' : 'en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(now);

  const todayTasks = useMemo(
    () =>
      data.tasks
        .filter((t) => t.date === todayStr)
        .sort((a, b) => (a.startTime || '99:99').localeCompare(b.startTime || '99:99')),
    [data.tasks, todayStr]
  );

  const priorityTasks = useMemo(
    () => data.tasks.filter((t) => !t.completed && t.priority === 'high').slice(0, 5),
    [data.tasks]
  );

  const tasksCompletedToday = todayTasks.filter((t) => t.completed).length;
  const habitsCompletedToday = data.habits.filter((h) => h.completedDates.includes(todayStr)).length;

  const financeTotals = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const tx of data.transactions) {
      const converted = convertCurrency(tx.amount, tx.currency, currency, exchangeRateSosPerUsd);
      if (tx.type === 'income') income += converted;
      else expense += converted;
    }
    return { income, expense, net: income - expense };
  }, [data.transactions, currency, exchangeRateSosPerUsd]);

  const todayPrayer = data.prayerLogs.find((p) => p.date === todayStr);
  const prayersCount = todayPrayer
    ? (['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const).filter(
        (k) => todayPrayer[k] === 'on_time' || todayPrayer[k] === 'late'
      ).length
    : 0;

  const avgEducationProgress =
    data.subjects.length > 0
      ? Math.round(data.subjects.reduce((s, sub) => s + sub.progress, 0) / data.subjects.length)
      : 0;

  const avgSkillProgress =
    data.skills.length > 0
      ? Math.round(data.skills.reduce((s, sk) => s + sk.progress, 0) / data.skills.length)
      : 0;

  const activeGoals = data.goals.filter((g) => g.status === 'active');
  const latestVital = data.healthMeasurements[0];

  const insights = useMemo(
    () =>
      generateLocalOfflineInsights({
        language,
        currency,
        exchangeRateSosPerUsd,
        todayStr,
        tasks: data.tasks,
        habits: data.habits,
        subjects: data.subjects,
        lessons: data.lessons,
        studySessions: data.studySessions,
        skills: data.skills,
        transactions: data.transactions,
        budgets: data.budgets,
        prayerLogs: data.prayerLogs,
        goals: data.goals,
      }),
    [language, currency, exchangeRateSosPerUsd, todayStr, data]
  );

  const upcomingReminders = data.notifications.filter((n) => !n.dismissed && !n.read).slice(0, 4);

  const toggleTask = async (task: Task) => {
    await saveRecord('tasks', { ...task, completed: !task.completed });
  };

  const handleQuickTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    await saveRecord<Omit<Task, 'id' | 'ownerId' | 'clientUpdatedAtMs'>>('tasks', {
      title: taskTitle.trim(),
      date: todayStr,
      startTime: taskTime,
      priority: taskPriority,
      category: 'Personal',
      recurring: 'none',
      completed: false,
    });
    setTaskTitle('');
    setQuickTaskOpen(false);
    notify(dict.common.savedSuccess, 'success');
  };

  const handleQuickExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(expAmount);
    if (!expName.trim() || !Number.isFinite(num) || num <= 0) return;
    await saveRecord<Omit<Transaction, 'id' | 'ownerId' | 'clientUpdatedAtMs'>>('transactions', {
      type: 'expense',
      name: expName.trim(),
      amount: num,
      currency: expCurrency,
      category: expCategory,
      date: todayStr,
      recurring: false,
    });
    setExpName('');
    setExpAmount('');
    setQuickExpenseOpen(false);
    notify(dict.common.savedSuccess, 'success');
  };

  return (
    <div className="space-y-6">
      {/* Welcome & Quick Actions Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-2 border-b border-slate-200/80 dark:border-slate-800/80">
        <div className="space-y-1">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {formattedDate} · {now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white [text-wrap:balance]">
            {greeting}, {data.profile?.displayName || 'Owner'}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" onClick={() => setQuickTaskOpen(true)}>
            <Plus className="w-3.5 h-3.5" />
            {dict.dashboard.newTask}
          </Button>
          <Button size="sm" variant="secondary" onClick={() => setQuickExpenseOpen(true)}>
            <Plus className="w-3.5 h-3.5" />
            {dict.dashboard.newExpense}
          </Button>
          <Button size="sm" variant="secondary" onClick={() => setActiveModule('worship')}>
            <MoonStar className="w-3.5 h-3.5" />
            {dict.dashboard.logWorship}
          </Button>
          <Button size="sm" variant="ai" onClick={() => setActiveModule('ai')}>
            <Sparkles className="w-3.5 h-3.5" />
            {dict.dashboard.askAssistant}
          </Button>
        </div>
      </div>

      {/* 4-Column Top KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card padding="sm">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{dict.dashboard.tasksDone}</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">
            {tasksCompletedToday} / {todayTasks.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {dict.dashboard.habitsDone}: <span className="font-mono">{habitsCompletedToday}/{data.habits.length}</span>
          </p>
        </Card>

        <Card padding="sm">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{dict.dashboard.netBalance}</p>
          <p
            className={`mt-2 font-mono text-2xl font-semibold tabular-nums ${
              financeTotals.net >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
            }`}
          >
            {formatMoney(financeTotals.net, currency)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            +{formatMoney(financeTotals.income, currency)} · -{formatMoney(financeTotals.expense, currency)}
          </p>
        </Card>

        <Card padding="sm">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{dict.dashboard.prayersLogged}</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">
            {prayersCount} / 5
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {dict.worship.quran}: <span className="font-mono">{data.quranLogs.length}</span>
          </p>
        </Card>

        <Card padding="sm">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{dict.dashboard.activeGoals}</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">
            {activeGoals.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {dict.dashboard.educationProgress}: <span className="font-mono">{avgEducationProgress}%</span>
          </p>
        </Card>
      </div>

      {/* Main Content Split: Today's Schedule + Daily Intelligence */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <h3 className="font-display text-base font-semibold">{dict.dashboard.todaySchedule}</h3>
            </div>
            <button
              type="button"
              onClick={() => setActiveModule('routine')}
              className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 cursor-pointer"
            >
              {dict.nav.routine}
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {todayTasks.length === 0 ? (
            <div className="py-8 text-center space-y-3">
              <p className="text-sm text-slate-500 dark:text-slate-400">{dict.common.noData}</p>
              <Button size="sm" variant="secondary" onClick={() => setQuickTaskOpen(true)}>
                <Plus className="w-3.5 h-3.5" />
                {dict.dashboard.newTask}
              </Button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {todayTasks.map((task) => (
                <div key={task.id} className="py-3 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => void toggleTask(task)}
                    className="flex items-center gap-3 text-left min-w-0 flex-1 cursor-pointer"
                  >
                    <CheckSquare
                      className={`w-4 h-4 shrink-0 ${
                        task.completed ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'
                      }`}
                    />
                    <span
                      className={`text-sm truncate ${
                        task.completed ? 'line-through text-slate-400' : 'text-slate-800 dark:text-slate-100'
                      }`}
                    >
                      {task.title}
                    </span>
                  </button>
                  <span className="font-mono text-xs text-slate-500 dark:text-slate-400 shrink-0">
                    {task.startTime || '--:--'} · {task.priority}
                  </span>
                </div>
              ))}
            </div>
          )}

          {priorityTasks.length > 0 && (
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {dict.dashboard.importantTasks}
              </p>
              <div className="space-y-1.5">
                {priorityTasks.map((t) => (
                  <div key={t.id} className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-300">
                    <span className="truncate">{t.title}</span>
                    <span className="font-mono text-amber-600 dark:text-amber-400 shrink-0">{t.date}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>

        <Card className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-violet-600 dark:text-violet-400" />
              <h3 className="font-display text-base font-semibold">{dict.dashboard.aiInsights}</h3>
            </div>
            <button
              type="button"
              onClick={() => setActiveModule('ai')}
              className="text-xs font-medium text-violet-600 dark:text-violet-400 hover:underline flex items-center gap-1 cursor-pointer"
            >
              {dict.nav.ai}
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <ul className="space-y-2.5 text-sm text-slate-700 dark:text-slate-300">
            {insights.map((ins, i) => (
              <li key={i} className="pb-2.5 border-b border-slate-100 dark:border-slate-800/70 last:border-0 last:pb-0">
                {ins}
              </li>
            ))}
          </ul>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <Bell className="w-3.5 h-3.5" />
                {dict.dashboard.upcomingReminders}
              </span>
              <button
                type="button"
                onClick={() => setActiveModule('notifications')}
                className="text-xs text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
              >
                {dict.common.all}
              </button>
            </div>
            {upcomingReminders.length === 0 ? (
              <p className="text-xs text-slate-400">{dict.common.noData}</p>
            ) : (
              upcomingReminders.map((n) => (
                <p key={n.id} className="text-xs text-slate-600 dark:text-slate-300 truncate">
                  {n.title} {n.dueAt ? `· ${n.dueAt}` : ''}
                </p>
              ))
            )}
          </div>
        </Card>
      </div>

      {/* Domain Snapshots Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card padding="sm" className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
              <GraduationCap className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              {dict.dashboard.educationProgress}
            </span>
            <button
              type="button"
              onClick={() => setActiveModule('education')}
              className="text-xs text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
            >
              Open
            </button>
          </div>
          <p className="font-mono text-lg font-semibold tabular-nums">{avgEducationProgress}%</p>
          <ProgressBar value={avgEducationProgress} tone="blue" />
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {data.subjects.length} {dict.education.subjects} · {data.lessons.filter((l) => l.completed).length}/{data.lessons.length} {dict.education.lessons}
          </p>
        </Card>

        <Card padding="sm" className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
              <Code2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              {dict.dashboard.skillsProgress}
            </span>
            <button
              type="button"
              onClick={() => setActiveModule('skills')}
              className="text-xs text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
            >
              Open
            </button>
          </div>
          <p className="font-mono text-lg font-semibold tabular-nums">{avgSkillProgress}%</p>
          <ProgressBar value={avgSkillProgress} tone="emerald" />
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {data.skills.length} skills · {data.skills.reduce((s, k) => s + (k.hoursLogged || 0), 0)}h
          </p>
        </Card>

        <Card padding="sm" className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
              <HeartPulse className="w-4 h-4 text-red-600 dark:text-red-400" />
              {dict.dashboard.healthOverview}
            </span>
            <button
              type="button"
              onClick={() => setActiveModule('health')}
              className="text-xs text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
            >
              Open
            </button>
          </div>
          <p className="font-mono text-lg font-semibold tabular-nums">
            {latestVital
              ? `${latestVital.valuePrimary}${latestVital.valueSecondary ? `/${latestVital.valueSecondary}` : ''} ${latestVital.unit}`
              : '—'}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {data.healthRecords.length} {dict.health.records} · {data.healthMeasurements.length} logs
          </p>
        </Card>

        <Card padding="sm" className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
              <Target className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              {dict.dashboard.activeGoals}
            </span>
            <button
              type="button"
              onClick={() => setActiveModule('goals')}
              className="text-xs text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
            >
              Open
            </button>
          </div>
          <p className="font-mono text-lg font-semibold tabular-nums">
            {activeGoals.length > 0
              ? `${Math.round(activeGoals.reduce((s, g) => s + g.progress, 0) / activeGoals.length)}%`
              : '0%'}
          </p>
          <ProgressBar
            value={
              activeGoals.length > 0
                ? activeGoals.reduce((s, g) => s + g.progress, 0) / activeGoals.length
                : 0
            }
            tone="amber"
          />
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {data.memories.length} {dict.nav.memories} · {data.people.length} {dict.memories.family}
          </p>
        </Card>
      </div>

      {/* Quick Task Modal */}
      <Modal
        open={quickTaskOpen}
        onClose={() => setQuickTaskOpen(false)}
        title={dict.dashboard.newTask}
      >
        <form onSubmit={handleQuickTask} className="space-y-4">
          <Input
            label={dict.common.title}
            value={taskTitle}
            onChange={(e) => setTaskTitle(e.target.value)}
            required
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label={dict.routine.startTime}
              type="time"
              value={taskTime}
              onChange={(e) => setTaskTime(e.target.value)}
            />
            <Select
              label={dict.common.priority}
              value={taskPriority}
              onChange={(e) => setTaskPriority(e.target.value as Priority)}
            >
              <option value="low">{dict.common.low}</option>
              <option value="medium">{dict.common.medium}</option>
              <option value="high">{dict.common.high}</option>
            </Select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setQuickTaskOpen(false)}>
              {dict.common.cancel}
            </Button>
            <Button type="submit">{dict.common.save}</Button>
          </div>
        </form>
      </Modal>

      {/* Quick Expense Modal */}
      <Modal
        open={quickExpenseOpen}
        onClose={() => setQuickExpenseOpen(false)}
        title={dict.dashboard.newExpense}
      >
        <form onSubmit={handleQuickExpense} className="space-y-4">
          <Input
            label={dict.common.title}
            value={expName}
            onChange={(e) => setExpName(e.target.value)}
            required
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Amount"
              type="number"
              step="0.01"
              min="0.01"
              value={expAmount}
              onChange={(e) => setExpAmount(e.target.value)}
              required
            />
            <Select
              label={dict.settings.currency}
              value={expCurrency}
              onChange={(e) => setExpCurrency(e.target.value as Currency)}
            >
              <option value="USD">USD ($)</option>
              <option value="SOS">SOS</option>
            </Select>
          </div>
          <Input
            label={dict.common.category}
            value={expCategory}
            onChange={(e) => setExpCategory(e.target.value)}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setQuickExpenseOpen(false)}>
              {dict.common.cancel}
            </Button>
            <Button type="submit">{dict.common.save}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
