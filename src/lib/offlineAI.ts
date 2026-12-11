import type {
  Goal,
  Habit,
  Language,
  Lesson,
  PrayerLog,
  Skill,
  StudySession,
  Subject,
  Task,
  Transaction,
  Budget,
  Currency,
} from '../shared/types';

export interface OfflineIntelligenceInput {
  language: Language;
  currency: Currency;
  exchangeRateSosPerUsd: number;
  todayStr: string;
  tasks: Task[];
  habits: Habit[];
  subjects: Subject[];
  lessons: Lesson[];
  studySessions: StudySession[];
  skills: Skill[];
  transactions: Transaction[];
  budgets: Budget[];
  prayerLogs: PrayerLog[];
  goals: Goal[];
}

export function convertCurrency(
  amount: number,
  from: Currency,
  to: Currency,
  sosPerUsd: number
): number {
  if (from === to) return amount;
  const rate = sosPerUsd > 0 ? sosPerUsd : 27000;
  if (from === 'USD' && to === 'SOS') return amount * rate;
  return amount / rate;
}

export function formatMoney(amount: number, currency: Currency): string {
  if (currency === 'SOS') {
    return `${Math.round(amount).toLocaleString()} SOS`;
  }
  return `$${amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function generateLocalOfflineInsights(input: OfflineIntelligenceInput): string[] {
  const {
    language,
    currency,
    exchangeRateSosPerUsd,
    todayStr,
    tasks,
    habits,
    lessons,
    studySessions,
    transactions,
    budgets,
    prayerLogs,
    goals,
  } = input;

  const insights: string[] = [];
  const todayTasks = tasks.filter((t) => t.date === todayStr);
  const pendingToday = todayTasks.filter((t) => !t.completed);
  const overdueTasks = tasks.filter((t) => t.date < todayStr && !t.completed);

  if (language === 'so') {
    if (pendingToday.length > 0) {
      insights.push(`Maanta waxaa kuu yaalla ${pendingToday.length} hawlood oo aan weli la dhammaystirin.`);
    } else if (todayTasks.length > 0) {
      insights.push(`Dhammaan ${todayTasks.length} hawlood ee maanta waa la dhammaystiray.`);
    }
    if (overdueTasks.length > 0) {
      insights.push(`${overdueTasks.length} hawlood oo waqtigoodii dhaafay ayaa u baahan dib-u-habayn.`);
    }
  } else {
    if (pendingToday.length > 0) {
      insights.push(`${pendingToday.length} scheduled task${pendingToday.length === 1 ? '' : 's'} remaining for today.`);
    } else if (todayTasks.length > 0) {
      insights.push(`All ${todayTasks.length} tasks scheduled for today are completed.`);
    }
    if (overdueTasks.length > 0) {
      insights.push(`${overdueTasks.length} overdue task${overdueTasks.length === 1 ? '' : 's'} need rescheduling or review.`);
    }
  }

  // Deterministic budget check
  const currentMonth = todayStr.slice(0, 7);
  for (const b of budgets) {
    if (b.period === 'monthly') {
      const spent = transactions
        .filter((tx) => tx.type === 'expense' && tx.category === b.category && tx.date.startsWith(currentMonth))
        .reduce((acc, tx) => acc + convertCurrency(tx.amount, tx.currency, b.currency, exchangeRateSosPerUsd), 0);
      if (spent > b.limitAmount) {
        insights.push(
          language === 'so'
            ? `Miisaaniyadda "${b.category}" way dhaaftay xadka (${formatMoney(spent, b.currency)} / ${formatMoney(b.limitAmount, b.currency)}).`
            : `Budget alert: "${b.category}" spent ${formatMoney(spent, b.currency)} of ${formatMoney(b.limitAmount, b.currency)} limit.`
        );
      }
    }
  }

  // Education unfinished lessons
  const unfinishedLessons = lessons.filter((l) => !l.completed).length;
  const todayStudy = studySessions.filter((s) => s.date === todayStr && !s.completed).length;
  if (unfinishedLessons > 0 || todayStudy > 0) {
    insights.push(
      language === 'so'
        ? `Waxbarashada: ${unfinishedLessons} cashar oo aan dhammaan, iyo ${todayStudy} fadhi waxbarasho maanta.`
        : `Education: ${unfinishedLessons} unfinished lesson${unfinishedLessons === 1 ? '' : 's'} tracked, ${todayStudy} study session${todayStudy === 1 ? '' : 's'} queued today.`
    );
  }

  // Habits today
  const habitsPendingToday = habits.filter((h) => !h.completedDates.includes(todayStr)).length;
  if (habits.length > 0) {
    insights.push(
      language === 'so'
        ? `Caadooyinka: ${habits.length - habitsPendingToday}/${habits.length} ayaa maanta la qabtay.`
        : `Habits: ${habits.length - habitsPendingToday}/${habits.length} completed today.`
    );
  }

  // Delayed goals
  const delayedGoals = goals.filter((g) => g.status === 'delayed' || (g.targetDate && g.targetDate < todayStr && g.status === 'active'));
  if (delayedGoals.length > 0) {
    insights.push(
      language === 'so'
        ? `${delayedGoals.length} yool ayaa dib u dhac ku jiro waxayna u baahan yihiin mudnaan.`
        : `${delayedGoals.length} active goal${delayedGoals.length === 1 ? '' : 's'} appear behind schedule.`
    );
  }

  // Worship log reminder
  const todayPrayer = prayerLogs.find((p) => p.date === todayStr);
  if (!todayPrayer) {
    insights.push(
      language === 'so'
        ? 'Weli ma aadan diiwaangelin salaadaha maanta.'
        : "Today's prayer checklist has not been logged yet."
    );
  }

  if (insights.length === 0) {
    insights.push(
      language === 'so'
        ? `Xogtaadu waa midaysan tahay. Lacagta saafiga ah: ${formatMoney(0, currency)}.`
        : 'All tracked modules look steady today. Add tasks, study sessions, or transactions to build insights.'
    );
  }

  return insights;
}

export function answerOfflineQuestion(queryText: string, input: OfflineIntelligenceInput): string {
  const insights = generateLocalOfflineInsights(input);
  const q = queryText.toLowerCase();
  const { language, currency, exchangeRateSosPerUsd, transactions, skills, subjects, goals, tasks, todayStr } = input;

  const totalIncome = transactions
    .filter((t) => t.type === 'income')
    .reduce((s, t) => s + convertCurrency(t.amount, t.currency, currency, exchangeRateSosPerUsd), 0);
  const totalExpense = transactions
    .filter((t) => t.type === 'expense')
    .reduce((s, t) => s + convertCurrency(t.amount, t.currency, currency, exchangeRateSosPerUsd), 0);

  const lines: string[] = [];
  if (language === 'so') {
    lines.push('**Falanqaynta Gudaha (Offline — Adeegga Gemini AI ma diyaar aha internet la’aan):**');
    if (q.includes('kharash') || q.includes('lacag') || q.includes('finance') || q.includes('money')) {
      lines.push(`• Dakhliga: ${formatMoney(totalIncome, currency)} | Kharashka: ${formatMoney(totalExpense, currency)} | Haraaga: ${formatMoney(totalIncome - totalExpense, currency)}`);
    }
    if (q.includes('waxbarasho') || q.includes('study') || q.includes('maaddo')) {
      lines.push(`• Maaddooyinka: ${subjects.length} | Casharrada dhiman: ${input.lessons.filter((l) => !l.completed).length}`);
    }
    if (q.includes('xirfad') || q.includes('skill')) {
      lines.push(`• Xirfadaha diiwaangashan: ${skills.map((s) => `${s.name} (${s.progress}%)`).join(', ') || 'Midna weli'}`);
    }
    if (q.includes('yool') || q.includes('goal')) {
      lines.push(`• Yoolalka firfircoon: ${goals.filter((g) => g.status === 'active').length}`);
    }
    if (q.includes('maanta') || q.includes('jadwal') || q.includes('today')) {
      const todays = tasks.filter((t) => t.date === todayStr);
      lines.push(`• Hawlaha maanta (${todayStr}): ${todays.map((t) => `${t.startTime || '--:--'} ${t.title} (${t.completed ? 'Dhammaaday' : 'Sugaya'})`).join(' · ') || 'Waxba ma jiraan'}`);
    }
  } else {
    lines.push('**Local Offline Intelligence (Cloud Gemini AI is unavailable while offline):**');
    if (q.includes('spend') || q.includes('expense') || q.includes('finance') || q.includes('money') || q.includes('balance')) {
      lines.push(`• Income: ${formatMoney(totalIncome, currency)} | Expenses: ${formatMoney(totalExpense, currency)} | Net: ${formatMoney(totalIncome - totalExpense, currency)}`);
    }
    if (q.includes('study') || q.includes('education') || q.includes('lesson')) {
      lines.push(`• Subjects: ${subjects.length} | Unfinished lessons: ${input.lessons.filter((l) => !l.completed).length}`);
    }
    if (q.includes('skill')) {
      lines.push(`• Tracked skills: ${skills.map((s) => `${s.name} (${s.progress}%)`).join(', ') || 'None yet'}`);
    }
    if (q.includes('goal')) {
      lines.push(`• Active goals: ${goals.filter((g) => g.status === 'active').length}`);
    }
    if (q.includes('today') || q.includes('schedule') || q.includes('task')) {
      const todays = tasks.filter((t) => t.date === todayStr);
      lines.push(`• Today (${todayStr}): ${todays.map((t) => `${t.startTime || '--:--'} ${t.title}`).join(' · ') || 'No tasks scheduled'}`);
    }
  }

  for (const ins of insights) {
    lines.push(`• ${ins}`);
  }
  return lines.join('\n');
}
