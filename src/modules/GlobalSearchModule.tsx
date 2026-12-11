import React, { useMemo, useState } from 'react';
import {
  Search,
  GraduationCap,
  Code2,
  Wallet,
  HeartPulse,
  CalendarCheck,
  Target,
  BookHeart,
  ArrowRight,
} from 'lucide-react';
import { useLifeOS } from '../context/LifeOSContext';
import { Card, EmptyState, Input, Select } from '../components/ui/DesignSystem';
import type { ModuleId } from '../shared/types';

interface SearchResult {
  id: string;
  module: ModuleId;
  moduleLabel: string;
  title: string;
  subtitle: string;
  meta: string;
}

export const GlobalSearchModule: React.FC = () => {
  const { data, dict, language, setActiveModule } = useLifeOS();
  const [query, setQuery] = useState('');
  const [moduleFilter, setModuleFilter] = useState<string>('all');

  const allItems = useMemo<SearchResult[]>(() => {
    const list: SearchResult[] = [];

    for (const s of data.subjects) {
      list.push({
        id: `sub-${s.id}`,
        module: 'education',
        moduleLabel: dict.nav.education,
        title: s.title,
        subtitle: s.description || s.category,
        meta: `${s.progress}% · ${s.priority}`,
      });
    }
    for (const l of data.lessons) {
      list.push({
        id: `les-${l.id}`,
        module: 'education',
        moduleLabel: dict.nav.education,
        title: l.title,
        subtitle: l.notes || l.chapter || '',
        meta: l.completed ? dict.common.completed : dict.common.pending,
      });
    }
    for (const m of data.materials) {
      list.push({
        id: `mat-${m.id}`,
        module: 'education',
        moduleLabel: dict.nav.education,
        title: m.title,
        subtitle: m.description || m.readingNotes || m.fileName || '',
        meta: (m.tags || []).join(', ') || m.fileType,
      });
    }
    for (const sk of data.skills) {
      list.push({
        id: `sk-${sk.id}`,
        module: 'skills',
        moduleLabel: dict.nav.skills,
        title: sk.name,
        subtitle: `${sk.category} · ${sk.currentLevel} -> ${sk.targetLevel}`,
        meta: `${sk.progress}%`,
      });
    }
    for (const r of data.skillResources) {
      list.push({
        id: `skr-${r.id}`,
        module: 'skills',
        moduleLabel: dict.nav.skills,
        title: r.title,
        subtitle: r.notes || r.moduleName || r.url || '',
        meta: r.type,
      });
    }
    for (const tx of data.transactions) {
      list.push({
        id: `tx-${tx.id}`,
        module: 'finance',
        moduleLabel: dict.nav.finance,
        title: tx.name,
        subtitle: `${tx.category} · ${tx.notes || ''}`,
        meta: `${tx.amount} ${tx.currency} · ${tx.date}`,
      });
    }
    for (const hr of data.healthRecords) {
      list.push({
        id: `hr-${hr.id}`,
        module: 'health',
        moduleLabel: dict.nav.health,
        title: hr.title,
        subtitle: hr.facility || hr.notes || '',
        meta: `${hr.docType} · ${hr.recordDate}`,
      });
    }
    for (const t of data.tasks) {
      list.push({
        id: `task-${t.id}`,
        module: 'routine',
        moduleLabel: dict.nav.routine,
        title: t.title,
        subtitle: t.description || t.category || '',
        meta: `${t.date} ${t.startTime || ''}`,
      });
    }
    for (const h of data.habits) {
      list.push({
        id: `hab-${h.id}`,
        module: 'routine',
        moduleLabel: dict.nav.routine,
        title: h.title,
        subtitle: h.category || h.frequency,
        meta: `${h.currentStreak}d`,
      });
    }
    for (const g of data.goals) {
      list.push({
        id: `goal-${g.id}`,
        module: 'goals',
        moduleLabel: dict.nav.goals,
        title: g.title,
        subtitle: g.description || '',
        meta: `${g.progress}% · ${g.horizon}`,
      });
    }
    for (const j of data.journalEntries) {
      list.push({
        id: `jour-${j.id}`,
        module: 'goals',
        moduleLabel: dict.nav.goals,
        title: j.title,
        subtitle: j.content,
        meta: `${j.date} · ${j.entryType}`,
      });
    }
    for (const p of data.people) {
      list.push({
        id: `per-${p.id}`,
        module: 'memories',
        moduleLabel: dict.nav.memories,
        title: p.fullName,
        subtitle: p.biography || p.relationship,
        meta: p.relationship,
      });
    }
    for (const mem of data.memories) {
      list.push({
        id: `mem-${mem.id}`,
        module: 'memories',
        moduleLabel: dict.nav.memories,
        title: mem.title,
        subtitle: mem.description || mem.location || '',
        meta: `${mem.eventDate} · ${mem.category}`,
      });
    }

    return list;
  }, [data, dict]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allItems
      .filter((item) => moduleFilter === 'all' || item.module === moduleFilter)
      .filter((item) => {
        if (!q) return true;
        return (
          item.title.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q) ||
          item.meta.toLowerCase().includes(q)
        );
      })
      .slice(0, 60);
  }, [allItems, query, moduleFilter]);

  const renderIcon = (mod: ModuleId) => {
    switch (mod) {
      case 'education':
        return <GraduationCap className="w-4 h-4 text-blue-600 dark:text-blue-400" />;
      case 'skills':
        return <Code2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />;
      case 'finance':
        return <Wallet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />;
      case 'health':
        return <HeartPulse className="w-4 h-4 text-rose-600 dark:text-rose-400" />;
      case 'routine':
        return <CalendarCheck className="w-4 h-4 text-amber-600 dark:text-amber-400" />;
      case 'goals':
        return <Target className="w-4 h-4 text-violet-600 dark:text-violet-400" />;
      default:
        return <BookHeart className="w-4 h-4 text-slate-600 dark:text-slate-400" />;
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">{dict.nav.search}</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {language === 'so'
            ? 'Ka raadi dhammaan qaybaha noloshaada hal meel.'
            : 'Instant search across subjects, lessons, materials, skills, transactions, health, habits, goals, and life memories.'}
        </p>
      </div>

      <Card>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-8">
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                language === 'so'
                  ? 'Ku qor erayga aad raadinayso...'
                  : 'Search titles, notes, tags, people, transactions...'
              }
            />
          </div>
          <div className="md:col-span-4">
            <Select value={moduleFilter} onChange={(e) => setModuleFilter(e.target.value)}>
              <option value="all">{dict.common.all}</option>
              <option value="education">{dict.nav.education}</option>
              <option value="skills">{dict.nav.skills}</option>
              <option value="finance">{dict.nav.finance}</option>
              <option value="health">{dict.nav.health}</option>
              <option value="routine">{dict.nav.routine}</option>
              <option value="goals">{dict.nav.goals}</option>
              <option value="memories">{dict.nav.memories}</option>
            </Select>
          </div>
        </div>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Search className="w-5 h-5" />}
          title={dict.common.noData}
          description={
            language === 'so'
              ? 'Wax natiijo ah lagama helin raadintaada.'
              : 'No matching records found across your personal modules.'
          }
        />
      ) : (
        <div className="space-y-2.5">
          {filtered.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveModule(item.module)}
              className="w-full text-left rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200/80 dark:border-slate-800/90 p-4 hover:border-blue-400 dark:hover:border-blue-600 transition-colors flex items-center justify-between gap-4 cursor-pointer"
            >
              <div className="flex items-start gap-3 min-w-0">
                <div className="mt-0.5 p-2 rounded-xl bg-slate-100 dark:bg-slate-800 shrink-0">
                  {renderIcon(item.module)}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-medium">{item.moduleLabel}</span>
                    {item.meta && (
                      <>
                        <span>·</span>
                        <span className="truncate">{item.meta}</span>
                      </>
                    )}
                  </div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{item.title}</p>
                  {item.subtitle && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">{item.subtitle}</p>
                  )}
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
