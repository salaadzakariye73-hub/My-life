import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, googleProvider, testConnection } from '../lib/firebase';
import {
  deleteOfflineFirst,
  flushSyncQueue,
  generateId,
  pullCollectionFromCloud,
  saveOfflineFirst,
} from '../lib/syncEngine';
import { idbGetMeta, idbGetSyncQueue } from '../lib/offlineDb';
import { getDict, type Dictionary } from '../lib/i18n';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import type { ToastMessage } from '../components/ui/DesignSystem';
import type {
  AIApproval,
  AIConversation,
  AdhkarLog,
  Budget,
  CollectionName,
  Currency,
  Debt,
  FeedbackLog,
  Goal,
  Habit,
  HealthMeasurement,
  HealthRecord,
  Language,
  LearningMaterial,
  Lesson,
  MemoryEvent,
  ModuleId,
  NotificationItem,
  PersonRecord,
  PrayerLog,
  QuranLog,
  SavingsGoal,
  Skill,
  SkillResource,
  StudySession,
  Subject,
  SyncState,
  Task,
  ThemeMode,
  Transaction,
  UserProfile,
} from '../shared/types';

export interface LifeDataStore {
  profile: UserProfile | null;
  subjects: Subject[];
  lessons: Lesson[];
  materials: LearningMaterial[];
  studySessions: StudySession[];
  skills: Skill[];
  skillResources: SkillResource[];
  transactions: Transaction[];
  budgets: Budget[];
  savingsGoals: SavingsGoal[];
  debts: Debt[];
  healthRecords: HealthRecord[];
  healthMeasurements: HealthMeasurement[];
  prayerLogs: PrayerLog[];
  quranLogs: QuranLog[];
  adhkarLogs: AdhkarLog[];
  tasks: Task[];
  habits: Habit[];
  goals: Goal[];
  journalEntries: import('../shared/types').JournalEntry[];
  people: PersonRecord[];
  memories: MemoryEvent[];
  aiConversations: AIConversation[];
  aiApprovals: AIApproval[];
  notifications: NotificationItem[];
  feedbackLogs: FeedbackLog[];
}

const EMPTY_DATA: LifeDataStore = {
  profile: null,
  subjects: [],
  lessons: [],
  materials: [],
  studySessions: [],
  skills: [],
  skillResources: [],
  transactions: [],
  budgets: [],
  savingsGoals: [],
  debts: [],
  healthRecords: [],
  healthMeasurements: [],
  prayerLogs: [],
  quranLogs: [],
  adhkarLogs: [],
  tasks: [],
  habits: [],
  goals: [],
  journalEntries: [],
  people: [],
  memories: [],
  aiConversations: [],
  aiApprovals: [],
  notifications: [],
  feedbackLogs: [],
};

interface LifeOSContextValue {
  authReady: boolean;
  user: User | null;
  dataLoading: boolean;
  isOnline: boolean;
  syncState: SyncState;
  pendingCount: number;
  lastSyncAtMs: number | null;
  activeModule: ModuleId;
  setActiveModule: (m: ModuleId) => void;
  language: Language;
  dict: Dictionary;
  theme: ThemeMode;
  currency: Currency;
  exchangeRateSosPerUsd: number;
  data: LifeDataStore;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  notify: (text: string, type?: 'success' | 'error' | 'info') => void;
  signIn: () => Promise<void>;
  logOut: () => Promise<void>;
  syncNow: () => Promise<void>;
  refreshAll: () => Promise<void>;
  saveRecord: <T extends object>(
    collectionName: CollectionName,
    item: T & { id?: string; ownerId?: string; clientUpdatedAtMs?: number }
  ) => Promise<T & { id: string; ownerId: string; clientUpdatedAtMs: number }>;
  removeRecord: (collectionName: CollectionName, id: string) => Promise<void>;
  updateProfile: (patch: Partial<UserProfile>) => Promise<void>;
  approveAIAction: (approval: AIApproval) => Promise<void>;
  rejectAIAction: (approval: AIApproval) => Promise<void>;
  logAudit: (module: string, title: string, details?: string) => Promise<void>;
}

const LifeOSContext = createContext<LifeOSContextValue | null>(null);

export function useLifeOS(): LifeOSContextValue {
  const ctx = useContext(LifeOSContext);
  if (!ctx) throw new Error('useLifeOS must be used within LifeOSProvider');
  return ctx;
}

const COLLECTION_TO_KEY: Record<CollectionName, keyof LifeDataStore | null> = {
  users: null,
  subjects: 'subjects',
  lessons: 'lessons',
  materials: 'materials',
  studySessions: 'studySessions',
  skills: 'skills',
  skillResources: 'skillResources',
  transactions: 'transactions',
  budgets: 'budgets',
  savingsGoals: 'savingsGoals',
  debts: 'debts',
  healthRecords: 'healthRecords',
  healthMeasurements: 'healthMeasurements',
  prayerLogs: 'prayerLogs',
  quranLogs: 'quranLogs',
  adhkarLogs: 'adhkarLogs',
  tasks: 'tasks',
  habits: 'habits',
  goals: 'goals',
  journalEntries: 'journalEntries',
  people: 'people',
  memories: 'memories',
  aiConversations: 'aiConversations',
  aiApprovals: 'aiApprovals',
  notifications: 'notifications',
  feedbackLogs: 'feedbackLogs',
};

export const LifeOSProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [dataLoading, setDataLoading] = useState(false);
  const [data, setData] = useState<LifeDataStore>(EMPTY_DATA);
  const [activeModule, setActiveModule] = useState<ModuleId>('dashboard');
  const [syncState, setSyncState] = useState<SyncState>('online_synced');
  const [pendingCount, setPendingCount] = useState(0);
  const [lastSyncAtMs, setLastSyncAtMs] = useState<number | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const isOnline = useOnlineStatus();

  const notify = useCallback((text: string, type: 'success' | 'error' | 'info' = 'info') => {
    const id = generateId();
    setToasts((prev) => [...prev.slice(-3), { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Auth subscription + startup Firestore connectivity probe
  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      setUser(fbUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const refreshQueueCount = useCallback(async (uid: string) => {
    const q = await idbGetSyncQueue(uid);
    setPendingCount(q.length);
    const last = await idbGetMeta<number>(`lastSyncAtMs:${uid}`);
    if (last) setLastSyncAtMs(last);
    if (!navigator.onLine) {
      setSyncState('offline');
    } else if (q.some((item) => item.status === 'failed')) {
      setSyncState('error');
    } else if (q.length > 0) {
      setSyncState('pending');
    } else {
      setSyncState('online_synced');
    }
  }, []);

  const loadAllData = useCallback(
    async (uid: string, fbUser: User | null) => {
      setDataLoading(true);
      try {
        const [
          usersArr,
          subjects,
          lessons,
          materials,
          studySessions,
          skills,
          skillResources,
          transactions,
          budgets,
          savingsGoals,
          debts,
          healthRecords,
          healthMeasurements,
          prayerLogs,
          quranLogs,
          adhkarLogs,
          tasks,
          habits,
          goals,
          journalEntries,
          people,
          memories,
          aiConversations,
          aiApprovals,
          notifications,
          feedbackLogs,
        ] = await Promise.all([
          pullCollectionFromCloud<UserProfile>(uid, 'users'),
          pullCollectionFromCloud<Subject>(uid, 'subjects'),
          pullCollectionFromCloud<Lesson>(uid, 'lessons'),
          pullCollectionFromCloud<LearningMaterial>(uid, 'materials'),
          pullCollectionFromCloud<StudySession>(uid, 'studySessions'),
          pullCollectionFromCloud<Skill>(uid, 'skills'),
          pullCollectionFromCloud<SkillResource>(uid, 'skillResources'),
          pullCollectionFromCloud<Transaction>(uid, 'transactions'),
          pullCollectionFromCloud<Budget>(uid, 'budgets'),
          pullCollectionFromCloud<SavingsGoal>(uid, 'savingsGoals'),
          pullCollectionFromCloud<Debt>(uid, 'debts'),
          pullCollectionFromCloud<HealthRecord>(uid, 'healthRecords'),
          pullCollectionFromCloud<HealthMeasurement>(uid, 'healthMeasurements'),
          pullCollectionFromCloud<PrayerLog>(uid, 'prayerLogs'),
          pullCollectionFromCloud<QuranLog>(uid, 'quranLogs'),
          pullCollectionFromCloud<AdhkarLog>(uid, 'adhkarLogs'),
          pullCollectionFromCloud<Task>(uid, 'tasks'),
          pullCollectionFromCloud<Habit>(uid, 'habits'),
          pullCollectionFromCloud<Goal>(uid, 'goals'),
          pullCollectionFromCloud<import('../shared/types').JournalEntry>(uid, 'journalEntries'),
          pullCollectionFromCloud<PersonRecord>(uid, 'people'),
          pullCollectionFromCloud<MemoryEvent>(uid, 'memories'),
          pullCollectionFromCloud<AIConversation>(uid, 'aiConversations'),
          pullCollectionFromCloud<AIApproval>(uid, 'aiApprovals'),
          pullCollectionFromCloud<NotificationItem>(uid, 'notifications'),
          pullCollectionFromCloud<FeedbackLog>(uid, 'feedbackLogs'),
        ]);

        let profile = usersArr[0] ?? null;
        if (!profile && fbUser) {
          const defaultProfile: UserProfile = {
            id: uid,
            ownerId: uid,
            displayName: fbUser.displayName || fbUser.email?.split('@')[0] || 'User',
            email: fbUser.email || '',
            language: 'en',
            theme: 'light',
            currency: 'USD',
            exchangeRateSosPerUsd: 27000,
            exchangeRateDate: new Date().toISOString().slice(0, 10),
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
            aiEnabled: true,
            aiShareModules: ['education', 'skills', 'finance', 'health', 'worship', 'routine', 'goals', 'memories'],
            notificationsEnabled: true,
            quietHoursStart: '22:00',
            quietHoursEnd: '06:00',
            prayerMethod: 'Muslim World League',
            accountMode: 'private_testing',
            clientUpdatedAtMs: Date.now(),
          };
          profile = await saveOfflineFirst('users', defaultProfile, navigator.onLine);
        }

        setData({
          profile,
          subjects,
          lessons,
          materials,
          studySessions,
          skills,
          skillResources,
          transactions,
          budgets,
          savingsGoals,
          debts,
          healthRecords,
          healthMeasurements,
          prayerLogs,
          quranLogs,
          adhkarLogs,
          tasks,
          habits,
          goals,
          journalEntries,
          people,
          memories,
          aiConversations,
          aiApprovals,
          notifications,
          feedbackLogs,
        });
        await refreshQueueCount(uid);
      } catch (err) {
        console.error('Failed loading LifeOS data:', err);
      } finally {
        setDataLoading(false);
      }
    },
    [refreshQueueCount]
  );

  // Sync & load when user logs in or connectivity changes
  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setData(EMPTY_DATA);
      setPendingCount(0);
      return;
    }

    const uid = user.uid;
    void (async () => {
      if (isOnline) {
        setSyncState('syncing');
        await flushSyncQueue(uid);
      } else {
        setSyncState('offline');
      }
      await loadAllData(uid, user);
    })();
  }, [authReady, user, isOnline, loadAllData]);

  // Apply theme to <html>
  const theme: ThemeMode = data.profile?.theme || 'light';
  useEffect(() => {
    const root = document.documentElement;
    const apply = (mode: 'light' | 'dark') => {
      if (mode === 'dark') {
        root.classList.add('dark');
      } else {
        root.classList.remove('dark');
      }
    };
    if (theme === 'system') {
      const mql = window.matchMedia('(prefers-color-scheme: dark)');
      apply(mql.matches ? 'dark' : 'light');
      const onChange = (e: MediaQueryListEvent) => apply(e.matches ? 'dark' : 'light');
      mql.addEventListener('change', onChange);
      return () => mql.removeEventListener('change', onChange);
    } else {
      apply(theme);
    }
  }, [theme]);

  const language: Language = data.profile?.language || 'en';
  const dict = useMemo(() => getDict(language), [language]);
  const currency: Currency = data.profile?.currency || 'USD';
  const exchangeRateSosPerUsd = data.profile?.exchangeRateSosPerUsd || 27000;

  const signIn = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Sign-in failed', 'error');
    }
  }, [notify]);

  const logOut = useCallback(async () => {
    await signOut(auth);
    setData(EMPTY_DATA);
    setActiveModule('dashboard');
  }, []);

  const syncNow = useCallback(async () => {
    if (!user) return;
    if (!navigator.onLine) {
      setSyncState('offline');
      notify(dict.sync.offlineBanner, 'info');
      return;
    }
    setSyncState('syncing');
    const res = await flushSyncQueue(user.uid);
    await loadAllData(user.uid, user);
    if (res.failed > 0) {
      notify(`${res.failed} items failed to sync and remain queued safely.`, 'error');
    } else if (res.synced > 0) {
      notify(`${res.synced} ${dict.common.savedSuccess}`, 'success');
    }
  }, [user, loadAllData, notify, dict]);

  const refreshAll = useCallback(async () => {
    if (!user) return;
    await loadAllData(user.uid, user);
  }, [user, loadAllData]);

  const saveRecord = useCallback(
    async <T extends object>(
      collectionName: CollectionName,
      item: T & { id?: string; ownerId?: string; clientUpdatedAtMs?: number }
    ): Promise<T & { id: string; ownerId: string; clientUpdatedAtMs: number }> => {
      if (!user) throw new Error('Not authenticated');
      const id = item.id || (collectionName === 'users' ? user.uid : generateId());
      const full = {
        ...item,
        id,
        ownerId: user.uid,
        clientUpdatedAtMs: Date.now(),
      } as T & { id: string; ownerId: string; clientUpdatedAtMs: number };

      const saved = await saveOfflineFirst(collectionName, full, navigator.onLine);

      setData((prev) => {
        if (collectionName === 'users') {
          return { ...prev, profile: saved as unknown as UserProfile };
        }
        const storeKey = COLLECTION_TO_KEY[collectionName];
        if (!storeKey) return prev;
        const list = prev[storeKey] as Array<{ id: string }>;
        const exists = list.some((x) => x.id === saved.id);
        const nextList = exists
          ? list.map((x) => (x.id === saved.id ? saved : x))
          : [saved, ...list];
        return { ...prev, [storeKey]: nextList };
      });

      await refreshQueueCount(user.uid);
      return saved;
    },
    [user, refreshQueueCount]
  );

  const removeRecord = useCallback(
    async (collectionName: CollectionName, id: string) => {
      if (!user) return;
      await deleteOfflineFirst(user.uid, collectionName, id, navigator.onLine);
      setData((prev) => {
        const storeKey = COLLECTION_TO_KEY[collectionName];
        if (!storeKey) return prev;
        const list = prev[storeKey] as Array<{ id: string }>;
        return { ...prev, [storeKey]: list.filter((x) => x.id !== id) };
      });
      await refreshQueueCount(user.uid);
    },
    [user, refreshQueueCount]
  );

  const updateProfile = useCallback(
    async (patch: Partial<UserProfile>) => {
      if (!user || !data.profile) return;
      const merged: UserProfile = {
        ...data.profile,
        ...patch,
        id: user.uid,
        ownerId: user.uid,
        clientUpdatedAtMs: Date.now(),
      };
      await saveRecord('users', merged);
    },
    [user, data.profile, saveRecord]
  );

  const approveAIAction = useCallback(
    async (approval: AIApproval) => {
      if (!user) return;
      const p = approval.payload || {};
      const today = new Date().toISOString().slice(0, 10);

      if (approval.actionType === 'create_task') {
        await saveRecord<Omit<Task, 'id' | 'ownerId' | 'clientUpdatedAtMs'>>('tasks', {
          title: String(p.title || approval.summary).slice(0, 180),
          description: typeof p.description === 'string' ? p.description : undefined,
          date: typeof p.date === 'string' ? p.date : today,
          startTime: typeof p.startTime === 'string' ? p.startTime : '09:00',
          endTime: typeof p.endTime === 'string' ? p.endTime : undefined,
          priority: p.priority === 'high' || p.priority === 'low' ? p.priority : 'medium',
          category: typeof p.category === 'string' ? p.category : 'General',
          recurring: 'none',
          completed: false,
        });
      } else if (approval.actionType === 'create_study_session') {
        const firstSubjectId = data.subjects[0]?.id;
        if (firstSubjectId) {
          await saveRecord<Omit<StudySession, 'id' | 'ownerId' | 'clientUpdatedAtMs'>>('studySessions', {
            subjectId: typeof p.subjectId === 'string' ? p.subjectId : firstSubjectId,
            title: String(p.title || approval.summary).slice(0, 180),
            date: typeof p.date === 'string' ? p.date : today,
            startTime: typeof p.startTime === 'string' ? p.startTime : '16:00',
            durationMinutes: Number(p.durationMinutes) > 0 ? Number(p.durationMinutes) : 45,
            priority: p.priority === 'high' || p.priority === 'low' ? p.priority : 'medium',
            completed: false,
          });
        }
      } else if (approval.actionType === 'create_habit') {
        await saveRecord<Omit<Habit, 'id' | 'ownerId' | 'clientUpdatedAtMs'>>('habits', {
          title: String(p.title || approval.summary).slice(0, 140),
          frequency: 'daily',
          category: typeof p.category === 'string' ? p.category : 'Routine',
          completedDates: [],
          currentStreak: 0,
          bestStreak: 0,
        });
      } else if (approval.actionType === 'create_timeline_entry') {
        await saveRecord<Omit<MemoryEvent, 'id' | 'ownerId' | 'clientUpdatedAtMs'>>('memories', {
          title: String(p.title || approval.summary).slice(0, 180),
          eventDate: typeof p.eventDate === 'string' ? p.eventDate : today,
          isApproximateDate: Boolean(p.isApproximateDate),
          category: typeof p.category === 'string' ? p.category : 'Milestone',
          description: typeof p.description === 'string' ? p.description : '',
        });
      } else if (approval.actionType === 'create_goal_milestone') {
        const targetGoal = data.goals[0];
        if (targetGoal) {
          const nextMilestones = [
            ...targetGoal.milestones,
            { id: generateId(), title: String(p.title || approval.summary).slice(0, 160), completed: false },
          ];
          await saveRecord('goals', { ...targetGoal, milestones: nextMilestones });
        }
      }

      await saveRecord('aiApprovals', { ...approval, status: 'executed' });
      notify(dict.common.savedSuccess, 'success');
    },
    [user, data.subjects, data.goals, saveRecord, notify, dict]
  );

  const rejectAIAction = useCallback(
    async (approval: AIApproval) => {
      await saveRecord('aiApprovals', { ...approval, status: 'rejected' });
    },
    [saveRecord]
  );

  const logAudit = useCallback(
    async (module: string, title: string, details?: string) => {
      if (!user) return;
      await saveRecord<Omit<FeedbackLog, 'id' | 'ownerId' | 'clientUpdatedAtMs'>>('feedbackLogs', {
        type: 'audit',
        module,
        title: title.slice(0, 180),
        details: details?.slice(0, 4000),
        status: 'logged',
      });
    },
    [user, saveRecord]
  );

  const value: LifeOSContextValue = {
    authReady,
    user,
    dataLoading,
    isOnline,
    syncState,
    pendingCount,
    lastSyncAtMs,
    activeModule,
    setActiveModule,
    language,
    dict,
    theme,
    currency,
    exchangeRateSosPerUsd,
    data,
    toasts,
    dismissToast,
    notify,
    signIn,
    logOut,
    syncNow,
    refreshAll,
    saveRecord,
    removeRecord,
    updateProfile,
    approveAIAction,
    rejectAIAction,
    logAudit,
  };

  return <LifeOSContext.Provider value={value}>{children}</LifeOSContext.Provider>;
};
