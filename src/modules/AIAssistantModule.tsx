import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Sparkles,
  Send,
  CheckCircle2,
  XCircle,
  WifiOff,
  ShieldAlert,
  FileText,
  Calendar,
  TrendingUp,
  Plus,
  MessageSquare,
  Trash2,
} from 'lucide-react';
import { useLifeOS } from '../context/LifeOSContext';
import { Button, Card, ConfirmDialog, EmptyState, SegmentedTabs } from '../components/ui/DesignSystem';
import { answerOfflineQuestion } from '../lib/offlineAI';
import { generateId } from '../lib/syncEngine';
import type { AIApproval, AIConversation, ChatMessage, ProposedAIAction } from '../shared/types';

type AIMode =
  | 'chat'
  | 'daily_plan'
  | 'weekly_review'
  | 'monthly_review'
  | 'education'
  | 'skills'
  | 'finance'
  | 'health'
  | 'worship'
  | 'routine'
  | 'goals'
  | 'memories';

interface PrefillPayload {
  mode?: AIMode;
  prompt?: string;
  attachedFileId?: string;
}

export const AIAssistantModule: React.FC = () => {
  const {
    user,
    data,
    dict,
    language,
    currency,
    exchangeRateSosPerUsd,
    isOnline,
    saveRecord,
    removeRecord,
    approveAIAction,
    rejectAIAction,
    notify,
    setActiveModule,
  } = useLifeOS();

  const [tab, setTab] = useState<'chat' | 'approvals'>('chat');
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [mode, setMode] = useState<AIMode>('chat');
  const [attachedFileId, setAttachedFileId] = useState<string | undefined>(undefined);
  const [sending, setSending] = useState(false);
  const [deleteConvId, setDeleteConvId] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  const aiEnabled = data.profile?.aiEnabled !== false;
  const sharedModules = useMemo(
    () =>
      new Set(
        data.profile?.aiShareModules ?? [
          'education',
          'skills',
          'finance',
          'health',
          'worship',
          'routine',
          'goals',
          'memories',
        ]
      ),
    [data.profile?.aiShareModules]
  );

  const sortedConversations = useMemo(
    () => data.aiConversations.slice().sort((a, b) => b.clientUpdatedAtMs - a.clientUpdatedAtMs),
    [data.aiConversations]
  );

  const activeConversation: AIConversation | null = useMemo(() => {
    if (activeConvId) {
      return sortedConversations.find((c) => c.id === activeConvId) || null;
    }
    return sortedConversations[0] || null;
  }, [activeConvId, sortedConversations]);

  useEffect(() => {
    const raw = sessionStorage.getItem('lifeos_ai_prefill');
    if (raw) {
      sessionStorage.removeItem('lifeos_ai_prefill');
      try {
        const parsed = JSON.parse(raw) as PrefillPayload;
        if (parsed.mode) setMode(parsed.mode);
        if (parsed.prompt) setInput(parsed.prompt);
        if (parsed.attachedFileId) setAttachedFileId(parsed.attachedFileId);
        setTab('chat');
      } catch {
        // Ignore malformed prefill
      }
    }
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeConversation?.messages.length, sending]);

  const buildAuthorizedContext = (): Record<string, unknown> => {
    const todayStr = new Date().toISOString().slice(0, 10);
    const ctx: Record<string, unknown> = {
      todayDate: todayStr,
      language,
      currency,
      exchangeRateSosPerUsd,
      sharedModules: Array.from(sharedModules),
    };

    if (sharedModules.has('education')) {
      ctx.education = {
        subjects: data.subjects.slice(0, 30).map((s) => ({
          id: s.id,
          title: s.title,
          category: s.category,
          priority: s.priority,
          progress: s.progress,
        })),
        unfinishedLessons: data.lessons
          .filter((l) => !l.completed)
          .slice(0, 30)
          .map((l) => ({ subjectId: l.subjectId, title: l.title, chapter: l.chapter })),
        materials: data.materials.slice(0, 20).map((m) => ({
          title: m.title,
          fileType: m.fileType,
          completed: m.completed,
          lastPage: m.lastPage,
          totalPages: m.totalPages,
          readingNotes: m.readingNotes,
          inlineText: m.inlineText?.slice(0, 1500),
        })),
        upcomingStudySessions: data.studySessions.slice(0, 20),
      };
    }

    if (sharedModules.has('skills')) {
      ctx.skills = {
        skills: data.skills.slice(0, 25),
        resources: data.skillResources.slice(0, 30),
      };
    }

    if (sharedModules.has('finance')) {
      ctx.finance = {
        recentTransactions: data.transactions.slice(0, 40),
        budgets: data.budgets.slice(0, 20),
        savingsGoals: data.savingsGoals.slice(0, 20),
        debts: data.debts.slice(0, 20),
      };
    }

    if (sharedModules.has('health')) {
      ctx.health = {
        recentRecords: data.healthRecords.slice(0, 15).map((r) => ({
          title: r.title,
          recordDate: r.recordDate,
          docType: r.docType,
          facility: r.facility,
          notes: r.notes,
        })),
        recentMeasurements: data.healthMeasurements.slice(0, 30),
      };
    }

    if (sharedModules.has('worship')) {
      ctx.worship = {
        recentPrayers: data.prayerLogs.slice(0, 14),
        quranLogs: data.quranLogs.slice(0, 20),
        adhkarLogs: data.adhkarLogs.slice(0, 20),
      };
    }

    if (sharedModules.has('routine')) {
      ctx.routine = {
        tasks: data.tasks.slice(0, 40),
        habits: data.habits.slice(0, 25),
      };
    }

    if (sharedModules.has('goals')) {
      ctx.goals = {
        goals: data.goals.slice(0, 25),
        recentJournal: data.journalEntries.slice(0, 15),
      };
    }

    if (sharedModules.has('memories')) {
      ctx.memories = {
        people: data.people.slice(0, 30).map((p) => ({
          fullName: p.fullName,
          relationship: p.relationship,
          birthDate: p.birthDate,
          isDeceased: p.isDeceased,
          deathDate: p.deathDate,
          biography: p.biography,
        })),
        timelineEvents: data.memories.slice(0, 30),
      };
    }

    return ctx;
  };

  const startNewConversation = async () => {
    const created = await saveRecord<Omit<AIConversation, 'id' | 'ownerId' | 'clientUpdatedAtMs'>>('aiConversations', {
      title: language === 'so' ? 'Wadahadal Cusub' : 'New Conversation',
      messages: [],
    });
    setActiveConvId(created.id);
  };

  const sendMessage = async (overrideText?: string, overrideMode?: AIMode) => {
    const text = (overrideText ?? input).trim();
    if (!text || !user || sending) return;
    if (!aiEnabled) {
      notify(dict.ai.disabledNotice, 'info');
      return;
    }

    const activeMode = overrideMode || mode;
    setSending(true);
    if (!overrideText) setInput('');

    const userMsg: ChatMessage = {
      id: generateId(),
      role: 'user',
      content: text,
      timestampMs: Date.now(),
      moduleContext: activeMode,
    };

    const existingMsgs = activeConversation?.messages || [];
    const updatedMsgs = [...existingMsgs, userMsg].slice(-180);

    let conv = activeConversation;
    if (!conv) {
      conv = await saveRecord<Omit<AIConversation, 'id' | 'ownerId' | 'clientUpdatedAtMs'>>('aiConversations', {
        title: text.slice(0, 60),
        messages: updatedMsgs,
      });
      setActiveConvId(conv.id);
    } else {
      conv = await saveRecord('aiConversations', {
        ...conv,
        title: conv.messages.length === 0 ? text.slice(0, 60) : conv.title,
        messages: updatedMsgs,
      });
    }

    let replyText = '';
    let proposedActions: ProposedAIAction[] = [];

    const todayStr = new Date().toISOString().slice(0, 10);

    if (!isOnline) {
      replyText = answerOfflineQuestion(text, {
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
      });
    } else {
      try {
        const token = await user.getIdToken();
        const res = await fetch('/api/ai/chat', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            message: text,
            language,
            mode: activeMode,
            authorizedData: buildAuthorizedContext(),
            conversationHistory: existingMsgs.slice(-8).map((m) => ({ role: m.role, content: m.content })),
            attachedFileId,
          }),
        });

        if (!res.ok) {
          const errBody = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(errBody.error || 'AI service unavailable.');
        }

        const result = (await res.json()) as {
          reply: string;
          proposedActions?: ProposedAIAction[];
        };
        replyText = result.reply;
        proposedActions = Array.isArray(result.proposedActions) ? result.proposedActions : [];
      } catch (err) {
        const errMsg = err instanceof Error ? err.message : dict.common.errorOccurred;
        const offlineFallback = answerOfflineQuestion(text, {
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
        });
        replyText = `${language === 'so' ? 'Fariin nidaam' : 'Cloud AI fallback'}: ${errMsg}\n\n${offlineFallback}`;
      }
    }

    // Queue proposed actions into aiApprovals as 'pending' for explicit owner approval
    for (const act of proposedActions) {
      await saveRecord<Omit<AIApproval, 'id' | 'ownerId' | 'clientUpdatedAtMs'>>('aiApprovals', {
        actionType: act.actionType,
        module: act.module,
        summary: act.summary,
        payload: act.payload || {},
        status: 'pending',
      });
    }

    const assistantMsg: ChatMessage = {
      id: generateId(),
      role: 'assistant',
      content: replyText,
      timestampMs: Date.now(),
      moduleContext: activeMode,
      proposedActions: proposedActions.length > 0 ? proposedActions : undefined,
    };

    await saveRecord('aiConversations', {
      ...conv,
      messages: [...updatedMsgs, assistantMsg].slice(-180),
    });

    setAttachedFileId(undefined);
    setSending(false);
  };

  const pendingApprovals = useMemo(
    () => data.aiApprovals.filter((a) => a.status === 'pending').sort((a, b) => b.clientUpdatedAtMs - a.clientUpdatedAtMs),
    [data.aiApprovals]
  );

  const historyApprovals = useMemo(
    () => data.aiApprovals.filter((a) => a.status !== 'pending').sort((a, b) => b.clientUpdatedAtMs - a.clientUpdatedAtMs),
    [data.aiApprovals]
  );

  const quickPrompts: Array<{ label: string; mode: AIMode; prompt: string; icon: React.ReactNode }> = [
    {
      label: dict.ai.dailyPlanBtn,
      mode: 'daily_plan',
      icon: <Calendar className="w-3.5 h-3.5" />,
      prompt:
        language === 'so'
          ? 'Diyaari qorshahayga maanta adigoo eegaya hawlahayga, waxbarashada, cibaadada, caadooyinka, iyo caafimaadka. Haddii aad soo jeediso hawlo cusub ku dar oggolaansho.'
          : 'Create a realistic, prioritized plan for today based strictly on my tasks, study sessions, habits, worship, and goals. Suggest any new tasks as proposed actions for my approval.',
    },
    {
      label: dict.ai.weeklyReviewBtn,
      mode: 'weekly_review',
      icon: <TrendingUp className="w-3.5 h-3.5" />,
      prompt:
        language === 'so'
          ? 'Samee dib-u-eegis toddobaadle ah oo ku saabsan waxqabadkayga waxbarasho, xirfadaha, kharashaadka, caadooyinka, iyo cibaadada.'
          : 'Provide a concise weekly life review covering education progress, skill practice, budget adherence, habits, and goals using only my recorded data.',
    },
    {
      label: dict.ai.monthlyReviewBtn,
      mode: 'monthly_review',
      icon: <FileText className="w-3.5 h-3.5" />,
      prompt:
        language === 'so'
          ? 'Samee warbixin bille ah oo isku xiraysa dhammaan qaybaha noloshaada oo tilmaamaysa meelaha u baahan mudnaanta.'
          : 'Summarize my monthly cross-module trajectory across finance, education, skills, health measurements, and personal growth.',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-violet-600 dark:text-violet-400" />
            {dict.ai.title}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">{dict.ai.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SegmentedTabs
            active={tab}
            onChange={(t) => setTab(t as 'chat' | 'approvals')}
            tabs={[
              { id: 'chat', label: language === 'so' ? 'Wadahadalka AI' : 'Assistant Chat' },
              {
                id: 'approvals',
                label: dict.ai.approvalsTitle.split('&')[0].trim(),
                count: pendingApprovals.length,
              },
            ]}
          />
          <Button size="sm" variant="secondary" onClick={() => void startNewConversation()}>
            <Plus className="w-3.5 h-3.5" />
            {language === 'so' ? 'Wadahadal Cusub' : 'New Chat'}
          </Button>
        </div>
      </div>

      {!aiEnabled && (
        <Card className="border-amber-200 dark:border-amber-900 bg-amber-50/70 dark:bg-amber-950/30">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-sm text-amber-900 dark:text-amber-200">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{dict.ai.disabledNotice}</span>
            </div>
            <Button size="sm" variant="secondary" onClick={() => setActiveModule('settings')}>
              {dict.nav.settings}
            </Button>
          </div>
        </Card>
      )}

      {!isOnline && (
        <Card className="border-amber-200 dark:border-amber-900 bg-amber-50/60 dark:bg-amber-950/30">
          <div className="flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
            <WifiOff className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{dict.ai.offlineNotice}</span>
          </div>
        </Card>
      )}

      {tab === 'chat' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Conversations Sidebar */}
          <Card className="lg:col-span-3 space-y-3 h-fit" padding="sm">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {language === 'so' ? 'Wadahadalada' : 'Conversations'}
              </span>
              <span className="font-mono text-xs text-slate-400">{sortedConversations.length}</span>
            </div>
            {sortedConversations.length === 0 ? (
              <p className="text-xs text-slate-500 px-1 py-4">
                {language === 'so' ? 'Weli wadahadal ma jiro.' : 'No saved chats yet.'}
              </p>
            ) : (
              <div className="space-y-1 max-h-80 overflow-y-auto">
                {sortedConversations.map((c) => {
                  const isActive = activeConversation?.id === c.id;
                  return (
                    <div
                      key={c.id}
                      className={`group flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs transition-colors ${
                        isActive
                          ? 'bg-violet-50 text-violet-900 dark:bg-violet-950/50 dark:text-violet-200 font-medium'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setActiveConvId(c.id)}
                        className="flex-1 min-w-0 text-left flex items-center gap-2 cursor-pointer"
                      >
                        <MessageSquare className="w-3.5 h-3.5 shrink-0 opacity-70" />
                        <span className="truncate">{c.title}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteConvId(c.id)}
                        className="opacity-60 hover:opacity-100 text-slate-400 hover:text-red-500 cursor-pointer"
                        aria-label={dict.common.delete}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 px-1">
                {language === 'so' ? 'Qaybaha u furan AI:' : 'Authorized Context:'}
              </p>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 px-1 leading-relaxed">
                {Array.from(sharedModules).join(' · ') || 'None'}
              </p>
            </div>
          </Card>

          {/* Main Chat Thread */}
          <Card className="lg:col-span-9 flex flex-col min-h-[540px]" padding="none">
            {/* Quick Prompts & Context Tag */}
            <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                {quickPrompts.map((qp) => (
                  <Button
                    key={qp.mode}
                    size="sm"
                    variant="secondary"
                    disabled={sending || !aiEnabled}
                    onClick={() => void sendMessage(qp.prompt, qp.mode)}
                  >
                    {qp.icon}
                    {qp.label}
                  </Button>
                ))}
              </div>
              {attachedFileId && (
                <div className="inline-flex items-center gap-2 rounded-lg bg-violet-50 dark:bg-violet-950/60 px-2.5 py-1 text-xs text-violet-800 dark:text-violet-200">
                  <FileText className="w-3.5 h-3.5" />
                  <span>{language === 'so' ? 'Fayl ku lifaaqan' : 'File attached'}</span>
                  <button
                    type="button"
                    onClick={() => setAttachedFileId(undefined)}
                    className="hover:underline cursor-pointer"
                  >
                    ×
                  </button>
                </div>
              )}
            </div>

            {/* Messages */}
            <div className="flex-1 p-4 sm:p-6 space-y-4 overflow-y-auto max-h-[520px]">
              {!activeConversation || activeConversation.messages.length === 0 ? (
                <EmptyState
                  icon={<Sparkles className="w-5 h-5 text-violet-600 dark:text-violet-400" />}
                  title={dict.ai.title}
                  description={
                    language === 'so'
                      ? 'Waydii wax ku saabsan jadwalkaaga, miisaaniyadda, waxbarashada, caafimaadka, ama yoolalkaaga. Tallaabo kasta oo la soo jeediyo waxay sugaysaa oggolaanshahaaga.'
                      : 'Ask about your daily schedule, finances, lessons, health measurements, worship habits, or life goals. Any suggested changes require your explicit approval.'
                  }
                />
              ) : (
                activeConversation.messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                        msg.role === 'user'
                          ? 'bg-[#0B132B] text-white dark:bg-blue-600'
                          : 'bg-slate-100/90 text-slate-900 dark:bg-slate-800/90 dark:text-slate-100 border border-slate-200/70 dark:border-slate-700/70'
                      }`}
                    >
                      {msg.content}
                      {msg.proposedActions && msg.proposedActions.length > 0 && (
                        <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-700 space-y-1.5">
                          <p className="text-xs font-semibold text-violet-700 dark:text-violet-300">
                            {language === 'so'
                              ? `${msg.proposedActions.length} tallaabo ayaa loo diray liiska oggolaanshaha:`
                              : `${msg.proposedActions.length} proposed action(s) queued for your approval:`}
                          </p>
                          {msg.proposedActions.map((pa, idx) => (
                            <div key={idx} className="text-xs text-slate-600 dark:text-slate-300">
                              • [{pa.module}] {pa.summary}
                            </div>
                          ))}
                          <div className="pt-1">
                            <Button size="sm" variant="ai" onClick={() => setTab('approvals')}>
                              {language === 'so' ? 'Eeg Oggolaanshaha' : 'Review Approval Queue'}
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ))
              )}

              {sending && (
                <div className="flex justify-start">
                  <div className="rounded-2xl bg-slate-100 dark:bg-slate-800 px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
                    {language === 'so' ? 'Kaaliyaha AI wuu ka fikirayaa...' : 'Thinking with your authorized context...'}
                  </div>
                </div>
              )}
              <div ref={endRef} />
            </div>

            {/* Composer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendMessage();
              }}
              className="p-4 border-t border-slate-100 dark:border-slate-800 flex items-end gap-2"
            >
              <textarea
                rows={2}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    void sendMessage();
                  }
                }}
                placeholder={dict.ai.placeholder}
                disabled={!aiEnabled || sending}
                className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500/40 resize-none"
              />
              <Button type="submit" variant="ai" disabled={!aiEnabled || sending || !input.trim()}>
                <Send className="w-4 h-4" />
                <span className="hidden sm:inline">{dict.ai.send}</span>
              </Button>
            </form>
          </Card>
        </div>
      ) : (
        <div className="space-y-6">
          <Card className="space-y-4">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              {dict.ai.approvalsTitle}
            </h3>
            {pendingApprovals.length === 0 ? (
              <EmptyState
                icon={<CheckCircle2 className="w-5 h-5" />}
                title={dict.ai.noApprovals}
                description={
                  language === 'so'
                    ? 'Marka AI-gu soo jeediyo hawl, jadwal waxbarasho, caado, ama xusuus cusub, halkan ayay ka muuqan doontaa si aad u oggolaato ama u diiddo.'
                    : 'Whenever the assistant suggests creating a task, study session, habit, milestone, or timeline memory, it appears here for explicit approval before modifying your records.'
                }
              />
            ) : (
              <div className="space-y-3">
                {pendingApprovals.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-violet-200 dark:border-violet-900/70 bg-violet-50/40 dark:bg-violet-950/20 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs font-medium text-violet-700 dark:text-violet-300">
                        <span>{item.module}</span>
                        <span>·</span>
                        <span>{item.actionType}</span>
                      </div>
                      <p className="text-sm font-medium text-slate-900 dark:text-white">{item.summary}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Button size="sm" variant="ai" onClick={() => void approveAIAction(item)}>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {dict.ai.approve}
                      </Button>
                      <Button size="sm" variant="secondary" onClick={() => void rejectAIAction(item)}>
                        <XCircle className="w-3.5 h-3.5" />
                        {dict.ai.reject}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {historyApprovals.length > 0 && (
            <Card className="space-y-3">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {language === 'so' ? 'Taariikhda Go’aannada' : 'Decision History'}
              </h4>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {historyApprovals.slice(0, 20).map((item) => (
                  <div key={item.id} className="py-2.5 flex items-center justify-between gap-4 text-xs">
                    <div className="min-w-0">
                      <span className="font-medium text-slate-800 dark:text-slate-200">{item.summary}</span>
                      <span className="ml-2 text-slate-400">· {item.module}</span>
                    </div>
                    <span
                      className={`font-medium shrink-0 ${
                        item.status === 'executed'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteConvId)}
        title={dict.common.confirmDeleteTitle}
        description={dict.common.confirmDeleteDesc}
        confirmLabel={dict.common.delete}
        cancelLabel={dict.common.cancel}
        onCancel={() => setDeleteConvId(null)}
        onConfirm={async () => {
          if (deleteConvId) {
            await removeRecord('aiConversations', deleteConvId);
            if (activeConvId === deleteConvId) setActiveConvId(null);
            setDeleteConvId(null);
          }
        }}
      />
    </div>
  );
};
