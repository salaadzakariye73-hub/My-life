import React, { useMemo, useState } from 'react';
import { BarChart3, Download, Printer } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useLifeOS } from '../context/LifeOSContext';
import { Button, Card, Input } from '../components/ui/DesignSystem';
import { convertCurrency, formatMoney } from '../lib/offlineAI';

export const ReportsModule: React.FC = () => {
  const { data, dict, language, currency, exchangeRateSosPerUsd } = useLifeOS();
  const [fromDate, setFromDate] = useState(() => {
    const d = new Date();
    d.setDate(1);
    return d.toISOString().slice(0, 10);
  });
  const [toDate, setToDate] = useState(() => new Date().toISOString().slice(0, 10));

  const filteredTx = useMemo(
    () => data.transactions.filter((t) => t.date >= fromDate && t.date <= toDate),
    [data.transactions, fromDate, toDate]
  );

  const financeSummary = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const tx of filteredTx) {
      const val = convertCurrency(tx.amount, tx.currency, currency, exchangeRateSosPerUsd);
      if (tx.type === 'income') income += val;
      else expense += val;
    }
    return { income, expense, net: income - expense };
  }, [filteredTx, currency, exchangeRateSosPerUsd]);

  const moduleScoreChart = useMemo(() => {
    const edu =
      data.subjects.length > 0
        ? Math.round(data.subjects.reduce((s, x) => s + x.progress, 0) / data.subjects.length)
        : 0;
    const skills =
      data.skills.length > 0
        ? Math.round(data.skills.reduce((s, x) => s + x.progress, 0) / data.skills.length)
        : 0;
    const goals =
      data.goals.length > 0
        ? Math.round(data.goals.reduce((s, x) => s + x.progress, 0) / data.goals.length)
        : 0;
    const tasksDone =
      data.tasks.length > 0
        ? Math.round((data.tasks.filter((t) => t.completed).length / data.tasks.length) * 100)
        : 0;

    return [
      { name: dict.nav.education, pct: edu },
      { name: dict.nav.skills, pct: skills },
      { name: dict.nav.routine, pct: tasksDone },
      { name: dict.nav.goals, pct: goals },
    ];
  }, [data, dict]);

  const exportCsv = () => {
    const rows: string[][] = [
      ['Module', 'Type', 'Title', 'Date', 'Value / Status'],
      ...filteredTx.map((t) => ['Finance', t.type, t.name, t.date, `${t.amount} ${t.currency}`]),
      ...data.subjects.map((s) => ['Education', s.category, s.title, '', `${s.progress}%`]),
      ...data.skills.map((s) => ['Skills', s.category, s.name, s.targetDate || '', `${s.progress}%`]),
      ...data.tasks
        .filter((t) => t.date >= fromDate && t.date <= toDate)
        .map((t) => ['Routine', t.priority, t.title, t.date, t.completed ? 'completed' : 'pending']),
      ...data.goals.map((g) => ['Goals', g.horizon, g.title, g.targetDate || '', `${g.progress}%`]),
    ];

    const csv = rows
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `my-life-os-report-${fromDate}-to-${toDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      range: { fromDate, toDate },
      financeSummary,
      subjects: data.subjects,
      skills: data.skills,
      transactions: filteredTx,
      goals: data.goals,
      tasks: data.tasks.filter((t) => t.date >= fromDate && t.date <= toDate),
      prayerLogs: data.prayerLogs.filter((p) => p.date >= fromDate && p.date <= toDate),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `my-life-os-report-${fromDate}-to-${toDate}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 print:hidden">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            {dict.nav.reports}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {language === 'so'
              ? 'Falanqaynta iyo soo dejinta warbixinada dhammaan qaybaha noloshaada.'
              : 'Cross-module progress analytics and portable CSV, JSON, and print exports.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="secondary" onClick={exportCsv}>
            <Download className="w-3.5 h-3.5" />
            {dict.common.exportCsv}
          </Button>
          <Button size="sm" variant="secondary" onClick={exportJson}>
            <Download className="w-3.5 h-3.5" />
            {dict.common.exportJson}
          </Button>
          <Button size="sm" onClick={() => window.print()}>
            <Printer className="w-3.5 h-3.5" />
            {dict.common.printReport}
          </Button>
        </div>
      </div>

      {/* Date Range */}
      <Card className="print:hidden">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-lg">
          <Input
            label={language === 'so' ? 'Laga bilaabo' : 'From Date'}
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
          />
          <Input
            label={language === 'so' ? 'Ilaa' : 'To Date'}
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
          />
        </div>
      </Card>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <p className="text-xs text-slate-500 dark:text-slate-400">{dict.finance.totalIncome}</p>
          <p className="mt-1 font-display text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
            {formatMoney(financeSummary.income, currency)}
          </p>
        </Card>
        <Card>
          <p className="text-xs text-slate-500 dark:text-slate-400">{dict.finance.totalExpenses}</p>
          <p className="mt-1 font-display text-2xl font-bold tabular-nums text-rose-600 dark:text-rose-400">
            {formatMoney(financeSummary.expense, currency)}
          </p>
        </Card>
        <Card>
          <p className="text-xs text-slate-500 dark:text-slate-400">{dict.finance.netBalance}</p>
          <p className="mt-1 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {formatMoney(financeSummary.net, currency)}
          </p>
        </Card>
        <Card>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {language === 'so' ? 'Fadiga Qur’aanka / Xusuusta' : 'Records Tracked'}
          </p>
          <p className="mt-1 font-display text-2xl font-bold tabular-nums text-blue-600 dark:text-blue-400">
            {data.subjects.length + data.skills.length + data.goals.length + data.memories.length}
          </p>
        </Card>
      </div>

      {/* Progress Chart */}
      <Card>
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-4">
          {language === 'so' ? 'Horumarka Qaybaha (%)' : 'Module Completion Overview (%)'}
        </h3>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={moduleScoreChart}>
              <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="pct" fill="#2563EB" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
};
