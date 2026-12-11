import React, { useMemo, useState } from 'react';
import {
  Wallet,
  Plus,
  Trash2,
  Sparkles,
  TrendingUp,
  TrendingDown,
  PiggyBank,
  ArrowLeftRight,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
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
} from '../components/ui/DesignSystem';
import { convertCurrency, formatMoney } from '../lib/offlineAI';
import type { Budget, Currency, Debt, SavingsGoal, Transaction } from '../shared/types';

const CHART_COLORS = ['#2563EB', '#16A34A', '#D97706', '#7C3AED', '#DC2626', '#0891B2'];

export const FinanceModule: React.FC = () => {
  const { data, dict, currency, exchangeRateSosPerUsd, saveRecord, removeRecord, notify, setActiveModule } =
    useLifeOS();

  const [tab, setTab] = useState<'overview' | 'transactions' | 'budgets' | 'savings' | 'debts'>('overview');
  const [txFilter, setTxFilter] = useState<'all' | 'income' | 'expense'>('all');
  const [deleteTarget, setDeleteTarget] = useState<{
    col: 'transactions' | 'budgets' | 'savingsGoals' | 'debts';
    id: string;
  } | null>(null);

  // Transaction modal
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [txType, setTxType] = useState<'income' | 'expense'>('expense');
  const [txName, setTxName] = useState('');
  const [txAmount, setTxAmount] = useState('');
  const [txCurrency, setTxCurrency] = useState<Currency>(currency);
  const [txCategory, setTxCategory] = useState('Food');
  const [txDate, setTxDate] = useState(new Date().toISOString().slice(0, 10));
  const [txSource, setTxSource] = useState('Cash');
  const [txRecurring, setTxRecurring] = useState(false);

  // Budget modal
  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [bCategory, setBCategory] = useState('Food');
  const [bPeriod, setBPeriod] = useState<'weekly' | 'monthly'>('monthly');
  const [bLimit, setBLimit] = useState('');
  const [bCurrency, setBCurrency] = useState<Currency>(currency);

  // Savings modal
  const [savModalOpen, setSavModalOpen] = useState(false);
  const [sTitle, setSTitle] = useState('');
  const [sTarget, setSTarget] = useState('');
  const [sCurrent, setSCurrent] = useState('0');
  const [sCurrency, setSCurrency] = useState<Currency>(currency);
  const [sDate, setSDate] = useState('');

  // Debt modal
  const [debtModalOpen, setDebtModalOpen] = useState(false);
  const [dDir, setDDir] = useState<'owed_by_me' | 'owed_to_me'>('owed_by_me');
  const [dParty, setDParty] = useState('');
  const [dAmount, setDAmount] = useState('');
  const [dCurrency, setDCurrency] = useState<Currency>(currency);
  const [dDue, setDDue] = useState('');

  const todayStr = new Date().toISOString().slice(0, 10);
  const currentMonth = todayStr.slice(0, 7);

  // Deterministic calculations
  const summary = useMemo(() => {
    let income = 0;
    let expenses = 0;
    const categoryTotals = new Map<string, number>();
    const monthlyMap = new Map<string, { month: string; income: number; expense: number }>();

    for (const tx of data.transactions) {
      const val = convertCurrency(tx.amount, tx.currency, currency, exchangeRateSosPerUsd);
      const monthKey = tx.date.slice(0, 7);
      const row = monthlyMap.get(monthKey) || { month: monthKey, income: 0, expense: 0 };

      if (tx.type === 'income') {
        income += val;
        row.income += val;
      } else {
        expenses += val;
        row.expense += val;
        categoryTotals.set(tx.category, (categoryTotals.get(tx.category) || 0) + val);
      }
      monthlyMap.set(monthKey, row);
    }

    const totalSavings = data.savingsGoals.reduce(
      (s, g) => s + convertCurrency(g.currentAmount, g.currency, currency, exchangeRateSosPerUsd),
      0
    );
    const owedByMe = data.debts
      .filter((d) => d.direction === 'owed_by_me' && d.status !== 'settled')
      .reduce((s, d) => s + convertCurrency(d.remainingAmount, d.currency, currency, exchangeRateSosPerUsd), 0);
    const owedToMe = data.debts
      .filter((d) => d.direction === 'owed_to_me' && d.status !== 'settled')
      .reduce((s, d) => s + convertCurrency(d.remainingAmount, d.currency, currency, exchangeRateSosPerUsd), 0);

    return {
      income,
      expenses,
      net: income - expenses,
      totalSavings,
      owedByMe,
      owedToMe,
      categoryChart: Array.from(categoryTotals.entries()).map(([name, value]) => ({
        name,
        value: Math.round(value * 100) / 100,
      })),
      monthlyChart: Array.from(monthlyMap.values()).sort((a, b) => a.month.localeCompare(b.month)).slice(-6),
    };
  }, [data.transactions, data.savingsGoals, data.debts, currency, exchangeRateSosPerUsd]);

  const filteredTransactions = useMemo(
    () =>
      data.transactions
        .filter((tx) => txFilter === 'all' || tx.type === txFilter)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [data.transactions, txFilter]
  );

  const handleSaveTx = async (e: React.FormEvent) => {
    e.preventDefault();
    const amountNum = Number(txAmount);
    if (!txName.trim() || !Number.isFinite(amountNum) || amountNum <= 0) return;
    await saveRecord<Omit<Transaction, 'id' | 'ownerId' | 'clientUpdatedAtMs'>>('transactions', {
      type: txType,
      name: txName.trim(),
      amount: amountNum,
      currency: txCurrency,
      category: txCategory.trim() || 'General',
      date: txDate,
      sourceOrMethod: txSource.trim() || undefined,
      recurring: txRecurring,
    });
    setTxName('');
    setTxAmount('');
    setTxModalOpen(false);
    notify(dict.common.savedSuccess, 'success');
  };

  const handleSaveBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    const limitNum = Number(bLimit);
    if (!bCategory.trim() || !Number.isFinite(limitNum) || limitNum <= 0) return;
    await saveRecord<Omit<Budget, 'id' | 'ownerId' | 'clientUpdatedAtMs'>>('budgets', {
      category: bCategory.trim(),
      period: bPeriod,
      limitAmount: limitNum,
      currency: bCurrency,
      warningThreshold: 0.8,
    });
    setBLimit('');
    setBudgetModalOpen(false);
    notify(dict.common.savedSuccess, 'success');
  };

  const handleSaveSavings = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetNum = Number(sTarget);
    const currentNum = Number(sCurrent) || 0;
    if (!sTitle.trim() || !Number.isFinite(targetNum) || targetNum <= 0) return;
    await saveRecord<Omit<SavingsGoal, 'id' | 'ownerId' | 'clientUpdatedAtMs'>>('savingsGoals', {
      title: sTitle.trim(),
      targetAmount: targetNum,
      currentAmount: currentNum,
      currency: sCurrency,
      targetDate: sDate || undefined,
    });
    setSTitle('');
    setSTarget('');
    setSCurrent('0');
    setSavModalOpen(false);
    notify(dict.common.savedSuccess, 'success');
  };

  const contributeSavings = async (goal: SavingsGoal, delta: number) => {
    await saveRecord('savingsGoals', {
      ...goal,
      currentAmount: Math.max(0, goal.currentAmount + delta),
    });
    notify(dict.common.savedSuccess, 'success');
  };

  const handleSaveDebt = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(dAmount);
    if (!dParty.trim() || !Number.isFinite(amt) || amt <= 0) return;
    await saveRecord<Omit<Debt, 'id' | 'ownerId' | 'clientUpdatedAtMs'>>('debts', {
      direction: dDir,
      counterparty: dParty.trim(),
      originalAmount: amt,
      remainingAmount: amt,
      currency: dCurrency,
      dueDate: dDue || undefined,
      status: 'open',
    });
    setDParty('');
    setDAmount('');
    setDebtModalOpen(false);
    notify(dict.common.savedSuccess, 'success');
  };

  const recordDebtPayment = async (debt: Debt, paymentAmount: number) => {
    const nextRem = Math.max(0, debt.remainingAmount - paymentAmount);
    await saveRecord('debts', {
      ...debt,
      remainingAmount: nextRem,
      status: nextRem === 0 ? 'settled' : 'partial',
    });
    notify(dict.common.savedSuccess, 'success');
  };

  const askFinanceAI = () => {
    sessionStorage.setItem(
      'lifeos_ai_prefill',
      JSON.stringify({
        mode: 'finance',
        prompt:
          'Analyze my recorded income, expenses, budgets, savings goals, and debts. Highlight unusually high spending categories, budget warnings, and realistic savings opportunities.',
      })
    );
    setActiveModule('ai');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">{dict.finance.title}</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {dict.finance.subtitle} · {dict.finance.exchangeRateNote}:{' '}
            <span className="font-mono">1 USD = {exchangeRateSosPerUsd.toLocaleString()} SOS</span>
            {data.profile?.exchangeRateDate ? ` (${data.profile.exchangeRateDate})` : ''}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="ai" onClick={askFinanceAI}>
            <Sparkles className="w-3.5 h-3.5" />
            {dict.finance.askFinanceAI}
          </Button>
          <Button size="sm" onClick={() => setTxModalOpen(true)}>
            <Plus className="w-3.5 h-3.5" />
            {dict.finance.addTransaction}
          </Button>
        </div>
      </div>

      {/* Deterministic KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card padding="sm">
          <p className="text-xs text-slate-500 dark:text-slate-400">{dict.finance.totalIncome}</p>
          <p className="mt-1.5 font-mono text-xl font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
            {formatMoney(summary.income, currency)}
          </p>
        </Card>
        <Card padding="sm">
          <p className="text-xs text-slate-500 dark:text-slate-400">{dict.finance.totalExpenses}</p>
          <p className="mt-1.5 font-mono text-xl font-semibold text-red-600 dark:text-red-400 tabular-nums">
            {formatMoney(summary.expenses, currency)}
          </p>
        </Card>
        <Card padding="sm">
          <p className="text-xs text-slate-500 dark:text-slate-400">{dict.finance.netBalance}</p>
          <p className="mt-1.5 font-mono text-xl font-semibold text-slate-900 dark:text-white tabular-nums">
            {formatMoney(summary.net, currency)}
          </p>
        </Card>
        <Card padding="sm">
          <p className="text-xs text-slate-500 dark:text-slate-400">{dict.finance.totalSavings}</p>
          <p className="mt-1.5 font-mono text-xl font-semibold text-blue-600 dark:text-blue-400 tabular-nums">
            {formatMoney(summary.totalSavings, currency)}
          </p>
        </Card>
      </div>

      <SegmentedTabs
        active={tab}
        onChange={(id) => setTab(id as typeof tab)}
        tabs={[
          { id: 'overview', label: dict.finance.overview },
          { id: 'transactions', label: dict.finance.transactions, count: data.transactions.length },
          { id: 'budgets', label: dict.finance.budgets, count: data.budgets.length },
          { id: 'savings', label: dict.finance.savings, count: data.savingsGoals.length },
          { id: 'debts', label: dict.finance.debts, count: data.debts.length },
        ]}
      />

      {tab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-7 space-y-4">
            <h3 className="font-display text-base font-semibold">Monthly Income vs Expenses ({currency})</h3>
            {summary.monthlyChart.length === 0 ? (
              <EmptyState
                icon={<Wallet className="w-6 h-6" />}
                title={dict.common.noData}
                description="Record income and expenses to view real monthly comparisons."
                actionLabel={dict.finance.addTransaction}
                onAction={() => setTxModalOpen(true)}
              />
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={summary.monthlyChart}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#94a3b825" />
                    <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="income" name={dict.finance.income} fill="#16A34A" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="expense" name={dict.finance.expense} fill="#DC2626" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>

          <Card className="lg:col-span-5 space-y-4">
            <h3 className="font-display text-base font-semibold">Expense Breakdown</h3>
            {summary.categoryChart.length === 0 ? (
              <p className="text-sm text-slate-500 py-12 text-center">{dict.common.noData}</p>
            ) : (
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={summary.categoryChart} dataKey="value" nameKey="name" innerRadius={48} outerRadius={80}>
                      {summary.categoryChart.map((_entry, idx) => (
                        <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
            <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">{dict.finance.owedByMe}</span>
                <span className="font-mono text-red-600 dark:text-red-400">{formatMoney(summary.owedByMe, currency)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">{dict.finance.owedToMe}</span>
                <span className="font-mono text-emerald-600 dark:text-emerald-400">{formatMoney(summary.owedToMe, currency)}</span>
              </div>
            </div>
          </Card>
        </div>
      )}

      {tab === 'transactions' && (
        <Card className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <SegmentedTabs
              active={txFilter}
              onChange={(v) => setTxFilter(v as typeof txFilter)}
              tabs={[
                { id: 'all', label: dict.common.all },
                { id: 'income', label: dict.finance.income },
                { id: 'expense', label: dict.finance.expense },
              ]}
            />
            <Button size="sm" onClick={() => setTxModalOpen(true)}>
              <Plus className="w-3.5 h-3.5" />
              {dict.finance.addTransaction}
            </Button>
          </div>
          {filteredTransactions.length === 0 ? (
            <EmptyState
              icon={<Wallet className="w-6 h-6" />}
              title={dict.common.noData}
              description="Log your income and expenses in USD or SOS."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                    <th className="py-2.5 pr-4 font-medium">{dict.common.date}</th>
                    <th className="py-2.5 pr-4 font-medium">{dict.common.title}</th>
                    <th className="py-2.5 pr-4 font-medium">{dict.common.category}</th>
                    <th className="py-2.5 pr-4 font-medium text-right">Amount</th>
                    <th className="py-2.5 text-right">{dict.common.actions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {filteredTransactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-900/40">
                      <td className="py-3 pr-4 font-mono text-xs text-slate-500 whitespace-nowrap">{tx.date}</td>
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-2">
                          {tx.type === 'income' ? (
                            <TrendingUp className="w-4 h-4 text-emerald-600 shrink-0" />
                          ) : (
                            <TrendingDown className="w-4 h-4 text-red-600 shrink-0" />
                          )}
                          <span className="font-medium">{tx.name}</span>
                        </div>
                      </td>
                      <td className="py-3 pr-4 text-xs text-slate-500">
                        {tx.category}
                        {tx.recurring ? ` · ${dict.finance.recurring}` : ''}
                      </td>
                      <td
                        className={`py-3 pr-4 text-right font-mono font-semibold whitespace-nowrap ${
                          tx.type === 'income' ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
                        }`}
                      >
                        {tx.type === 'income' ? '+' : '-'}
                        {formatMoney(tx.amount, tx.currency)}
                      </td>
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          onClick={() => setDeleteTarget({ col: 'transactions', id: tx.id })}
                          className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {tab === 'budgets' && (
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-semibold">{dict.finance.budgets}</h3>
            <Button size="sm" onClick={() => setBudgetModalOpen(true)}>
              <Plus className="w-3.5 h-3.5" />
              {dict.finance.addBudget}
            </Button>
          </div>
          {data.budgets.length === 0 ? (
            <EmptyState
              icon={<Wallet className="w-6 h-6" />}
              title={dict.common.noData}
              description="Set weekly or monthly spending limits by category."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {data.budgets.map((b) => {
                const spent = data.transactions
                  .filter(
                    (tx) =>
                      tx.type === 'expense' &&
                      tx.category.toLowerCase() === b.category.toLowerCase() &&
                      (b.period === 'monthly' ? tx.date.startsWith(currentMonth) : true)
                  )
                  .reduce((s, tx) => s + convertCurrency(tx.amount, tx.currency, b.currency, exchangeRateSosPerUsd), 0);
                const pct = Math.round((spent / b.limitAmount) * 100);
                const over = spent > b.limitAmount;
                return (
                  <div key={b.id} className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-semibold">{b.category}</p>
                        <p className="text-xs text-slate-500">{b.period}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget({ col: 'budgets', id: b.id })}
                        className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <ProgressBar value={pct} tone={over ? 'amber' : 'blue'} />
                    <div className="flex justify-between text-xs font-mono">
                      <span className={over ? 'text-red-600 font-semibold' : 'text-slate-600 dark:text-slate-300'}>
                        {formatMoney(spent, b.currency)} / {formatMoney(b.limitAmount, b.currency)}
                      </span>
                      <span>{pct}%</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      )}

      {tab === 'savings' && (
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-semibold">{dict.finance.savings}</h3>
            <Button size="sm" onClick={() => setSavModalOpen(true)}>
              <Plus className="w-3.5 h-3.5" />
              {dict.finance.addSavings}
            </Button>
          </div>
          {data.savingsGoals.length === 0 ? (
            <EmptyState
              icon={<PiggyBank className="w-6 h-6" />}
              title={dict.common.noData}
              description="Track dedicated savings goals and record contributions."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {data.savingsGoals.map((g) => {
                const pct = Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100));
                return (
                  <div key={g.id} className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <h4 className="text-sm font-semibold">{g.title}</h4>
                        {g.targetDate && <p className="text-xs text-slate-500 font-mono">Target {g.targetDate}</p>}
                      </div>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget({ col: 'savingsGoals', id: g.id })}
                        className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <ProgressBar value={pct} tone="emerald" />
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span>
                        {formatMoney(g.currentAmount, g.currency)} / {formatMoney(g.targetAmount, g.currency)}
                      </span>
                      <span>{pct}%</span>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => void contributeSavings(g, g.currency === 'SOS' ? 50000 : 25)}
                      >
                        + {g.currency === 'SOS' ? '50,000 SOS' : '$25'}
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      )}

      {tab === 'debts' && (
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-semibold">{dict.finance.debts}</h3>
            <Button size="sm" onClick={() => setDebtModalOpen(true)}>
              <Plus className="w-3.5 h-3.5" />
              {dict.finance.addDebt}
            </Button>
          </div>
          {data.debts.length === 0 ? (
            <EmptyState
              icon={<ArrowLeftRight className="w-6 h-6" />}
              title={dict.common.noData}
              description="Track money you owe and money owed to you."
            />
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {data.debts.map((d) => (
                <div key={d.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold">{d.counterparty}</p>
                    <p className="text-xs text-slate-500">
                      {d.direction === 'owed_by_me' ? dict.finance.owedByMe : dict.finance.owedToMe} · {d.status}
                      {d.dueDate ? ` · Due ${d.dueDate}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-sm font-semibold">
                      {formatMoney(d.remainingAmount, d.currency)} / {formatMoney(d.originalAmount, d.currency)}
                    </span>
                    {d.status !== 'settled' && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => void recordDebtPayment(d, d.remainingAmount)}
                      >
                        Mark Settled
                      </Button>
                    )}
                    <button
                      type="button"
                      onClick={() => setDeleteTarget({ col: 'debts', id: d.id })}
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
      )}

      {/* Modals */}
      <Modal open={txModalOpen} onClose={() => setTxModalOpen(false)} title={dict.finance.addTransaction}>
        <form onSubmit={handleSaveTx} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Select label="Type" value={txType} onChange={(e) => setTxType(e.target.value as 'income' | 'expense')}>
              <option value="expense">{dict.finance.expense}</option>
              <option value="income">{dict.finance.income}</option>
            </Select>
            <Input label={dict.common.date} type="date" value={txDate} onChange={(e) => setTxDate(e.target.value)} required />
          </div>
          <Input label={dict.common.title} value={txName} onChange={(e) => setTxName(e.target.value)} required />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Amount" type="number" step="0.01" min="0.01" value={txAmount} onChange={(e) => setTxAmount(e.target.value)} required />
            <Select label={dict.settings.currency} value={txCurrency} onChange={(e) => setTxCurrency(e.target.value as Currency)}>
              <option value="USD">USD ($)</option>
              <option value="SOS">SOS</option>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label={dict.common.category} value={txCategory} onChange={(e) => setTxCategory(e.target.value)} />
            <Input label={dict.finance.sourceOrMethod} value={txSource} onChange={(e) => setTxSource(e.target.value)} />
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
            <input type="checkbox" checked={txRecurring} onChange={(e) => setTxRecurring(e.target.checked)} />
            <span>{dict.finance.recurring}</span>
          </label>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setTxModalOpen(false)}>{dict.common.cancel}</Button>
            <Button type="submit">{dict.common.save}</Button>
          </div>
        </form>
      </Modal>

      <Modal open={budgetModalOpen} onClose={() => setBudgetModalOpen(false)} title={dict.finance.addBudget}>
        <form onSubmit={handleSaveBudget} className="space-y-4">
          <Input label={dict.common.category} value={bCategory} onChange={(e) => setBCategory(e.target.value)} required />
          <div className="grid grid-cols-3 gap-3">
            <Select label={dict.finance.period} value={bPeriod} onChange={(e) => setBPeriod(e.target.value as 'weekly' | 'monthly')}>
              <option value="monthly">{dict.finance.monthly}</option>
              <option value="weekly">{dict.finance.weekly}</option>
            </Select>
            <Input label={dict.finance.limitAmount} type="number" min="1" value={bLimit} onChange={(e) => setBLimit(e.target.value)} required />
            <Select label={dict.settings.currency} value={bCurrency} onChange={(e) => setBCurrency(e.target.value as Currency)}>
              <option value="USD">USD</option>
              <option value="SOS">SOS</option>
            </Select>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setBudgetModalOpen(false)}>{dict.common.cancel}</Button>
            <Button type="submit">{dict.common.save}</Button>
          </div>
        </form>
      </Modal>

      <Modal open={savModalOpen} onClose={() => setSavModalOpen(false)} title={dict.finance.addSavings}>
        <form onSubmit={handleSaveSavings} className="space-y-4">
          <Input label={dict.common.title} value={sTitle} onChange={(e) => setSTitle(e.target.value)} required />
          <div className="grid grid-cols-3 gap-3">
            <Input label={dict.finance.targetAmount} type="number" min="1" value={sTarget} onChange={(e) => setSTarget(e.target.value)} required />
            <Input label={dict.finance.currentAmount} type="number" min="0" value={sCurrent} onChange={(e) => setSCurrent(e.target.value)} />
            <Select label={dict.settings.currency} value={sCurrency} onChange={(e) => setSCurrency(e.target.value as Currency)}>
              <option value="USD">USD</option>
              <option value="SOS">SOS</option>
            </Select>
          </div>
          <Input label={dict.skills.targetDate} type="date" value={sDate} onChange={(e) => setSDate(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setSavModalOpen(false)}>{dict.common.cancel}</Button>
            <Button type="submit">{dict.common.save}</Button>
          </div>
        </form>
      </Modal>

      <Modal open={debtModalOpen} onClose={() => setDebtModalOpen(false)} title={dict.finance.addDebt}>
        <form onSubmit={handleSaveDebt} className="space-y-4">
          <Select label="Direction" value={dDir} onChange={(e) => setDDir(e.target.value as 'owed_by_me' | 'owed_to_me')}>
            <option value="owed_by_me">{dict.finance.owedByMe}</option>
            <option value="owed_to_me">{dict.finance.owedToMe}</option>
          </Select>
          <Input label={dict.finance.counterparty} value={dParty} onChange={(e) => setDParty(e.target.value)} required />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Amount" type="number" min="1" value={dAmount} onChange={(e) => setDAmount(e.target.value)} required />
            <Select label={dict.settings.currency} value={dCurrency} onChange={(e) => setDCurrency(e.target.value as Currency)}>
              <option value="USD">USD</option>
              <option value="SOS">SOS</option>
            </Select>
          </div>
          <Input label={dict.finance.dueDate} type="date" value={dDue} onChange={(e) => setDDue(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setDebtModalOpen(false)}>{dict.common.cancel}</Button>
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
