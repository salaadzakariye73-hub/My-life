export type Language = 'en' | 'so';
export type ThemeMode = 'light' | 'dark' | 'system';
export type Currency = 'USD' | 'SOS';
export type Priority = 'low' | 'medium' | 'high';

export type ModuleId =
  | 'dashboard'
  | 'education'
  | 'skills'
  | 'finance'
  | 'health'
  | 'worship'
  | 'routine'
  | 'goals'
  | 'memories'
  | 'ai'
  | 'search'
  | 'reports'
  | 'notifications'
  | 'testing'
  | 'settings';

export interface BaseRecord {
  id: string;
  ownerId: string;
  clientUpdatedAtMs: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserProfile extends BaseRecord {
  displayName: string;
  email?: string;
  language: Language;
  theme: ThemeMode;
  currency: Currency;
  exchangeRateSosPerUsd?: number;
  exchangeRateDate?: string;
  timezone?: string;
  birthDate?: string;
  bio?: string;
  photoFileId?: string;
  aiEnabled?: boolean;
  aiShareModules?: string[];
  quietHoursStart?: string;
  quietHoursEnd?: string;
  notificationsEnabled?: boolean;
  prayerMethod?: string;
  accountMode?: 'private_testing' | 'public';
}

export interface Subject extends BaseRecord {
  title: string;
  description?: string;
  category: string;
  priority: Priority;
  progress: number;
  targetHours?: number;
  loggedMinutes?: number;
}

export interface Lesson extends BaseRecord {
  subjectId: string;
  chapter?: string;
  title: string;
  notes?: string;
  targetMinutes?: number;
  durationMinutes?: number;
  completed: boolean;
  orderIndex?: number;
}

export interface MaterialHighlight {
  id: string;
  page: number;
  text: string;
  note?: string;
  color?: string;
}

export interface LearningMaterial extends BaseRecord {
  subjectId: string;
  title: string;
  description?: string;
  fileType: string;
  fileId?: string;
  fileName?: string;
  fileSize?: number;
  inlineText?: string;
  tags?: string[];
  completed: boolean;
  lastPage?: number;
  totalPages?: number;
  bookmarks?: number[];
  readingNotes?: string;
  highlights?: MaterialHighlight[];
}

export interface StudySession extends BaseRecord {
  subjectId: string;
  title: string;
  date: string;
  startTime: string;
  durationMinutes: number;
  priority: Priority;
  completed: boolean;
  reminderMinutes?: number;
}

export type SkillLevel = 'beginner' | 'intermediate' | 'advanced' | 'expert';

export interface Skill extends BaseRecord {
  name: string;
  category: string;
  currentLevel: SkillLevel;
  targetLevel: SkillLevel;
  priority: Priority;
  targetDate?: string;
  progress: number;
  hoursLogged?: number;
  projectsCompleted?: number;
}

export type SkillResourceType = 'youtube' | 'course' | 'website' | 'pdf' | 'exercise' | 'project' | 'note';

export interface SkillResource extends BaseRecord {
  skillId: string;
  type: SkillResourceType;
  title: string;
  url?: string;
  moduleName?: string;
  notes?: string;
  completed: boolean;
  durationMinutes?: number;
}

export interface Transaction extends BaseRecord {
  type: 'income' | 'expense';
  name: string;
  amount: number;
  currency: Currency;
  category: string;
  date: string;
  sourceOrMethod?: string;
  recurring: boolean;
  notes?: string;
}

export interface Budget extends BaseRecord {
  category: string;
  period: 'weekly' | 'monthly';
  limitAmount: number;
  currency: Currency;
  warningThreshold?: number;
}

export interface SavingsGoal extends BaseRecord {
  title: string;
  targetAmount: number;
  currentAmount: number;
  currency: Currency;
  targetDate?: string;
  notes?: string;
}

export interface Debt extends BaseRecord {
  direction: 'owed_by_me' | 'owed_to_me';
  counterparty: string;
  originalAmount: number;
  remainingAmount: number;
  currency: Currency;
  dueDate?: string;
  status: 'open' | 'partial' | 'settled';
  notes?: string;
}

export interface HealthRecord extends BaseRecord {
  title: string;
  recordDate: string;
  facility?: string;
  docType: 'lab_report' | 'prescription' | 'imaging' | 'clinical_note' | 'other';
  notes?: string;
  fileId?: string;
  fileName?: string;
  aiSummary?: string;
  allowOfflineCache: boolean;
}

export interface HealthMeasurement extends BaseRecord {
  metricType: 'blood_pressure' | 'heart_rate' | 'temperature' | 'weight' | 'glucose' | 'custom';
  customLabel?: string;
  valuePrimary: number;
  valueSecondary?: number;
  unit: string;
  measuredAt: string;
  notes?: string;
}

export type PrayerStatus = 'pending' | 'on_time' | 'late' | 'missed';

export interface PrayerLog extends BaseRecord {
  date: string;
  fajr: PrayerStatus;
  dhuhr: PrayerStatus;
  asr: PrayerStatus;
  maghrib: PrayerStatus;
  isha: PrayerStatus;
  notes?: string;
}

export interface QuranLog extends BaseRecord {
  surah: string;
  ayahFrom?: number;
  ayahTo?: number;
  mode: 'reading' | 'memorization' | 'revision';
  targetAyahs?: number;
  completedAyahs: number;
  reflection?: string;
  date: string;
}

export interface AdhkarLog extends BaseRecord {
  type: 'morning_adhkar' | 'evening_adhkar' | 'dhikr_goal' | 'islamic_course';
  title: string;
  url?: string;
  targetCount?: number;
  completedCount?: number;
  notes?: string;
  completed: boolean;
  date: string;
}

export interface Task extends BaseRecord {
  title: string;
  description?: string;
  date: string;
  startTime?: string;
  endTime?: string;
  priority: Priority;
  category?: string;
  recurring: 'none' | 'daily' | 'weekly' | 'monthly';
  reminderMinutes?: number;
  completed: boolean;
}

export interface Habit extends BaseRecord {
  title: string;
  frequency: 'daily' | 'weekly' | 'custom';
  targetPerWeek?: number;
  category?: string;
  completedDates: string[];
  currentStreak: number;
  bestStreak: number;
}

export interface GoalMilestone {
  id: string;
  title: string;
  completed: boolean;
}

export interface Goal extends BaseRecord {
  title: string;
  description?: string;
  horizon: 'short' | 'medium' | 'long';
  category: 'personal' | 'education' | 'finance' | 'health' | 'skills' | 'worship';
  targetDate?: string;
  priority: Priority;
  status: 'active' | 'completed' | 'delayed' | 'paused';
  progress: number;
  milestones: GoalMilestone[];
}

export interface JournalEntry extends BaseRecord {
  date: string;
  entryType: 'reflection' | 'lesson' | 'achievement' | 'challenge' | 'plan';
  title: string;
  content: string;
  mood?: string;
}

export interface PersonRecord extends BaseRecord {
  fullName: string;
  relationship: string;
  birthDate?: string;
  isApproximateBirth?: boolean;
  isDeceased: boolean;
  deathDate?: string;
  isApproximateDeath?: boolean;
  biography?: string;
  photoFileId?: string;
  notes?: string;
}

export interface MemoryEvent extends BaseRecord {
  title: string;
  eventDate: string;
  isApproximateDate: boolean;
  category: string;
  location?: string;
  description?: string;
  relatedPersonIds?: string[];
  photoFileId?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestampMs: number;
  moduleContext?: string;
  proposedActions?: ProposedAIAction[];
}

export interface AIConversation extends BaseRecord {
  title: string;
  messages: ChatMessage[];
}

export interface ProposedAIAction {
  actionType: 'create_task' | 'create_study_session' | 'create_goal_milestone' | 'create_habit' | 'create_timeline_entry';
  module: string;
  summary: string;
  payload: Record<string, unknown>;
}

export interface AIApproval extends BaseRecord {
  actionType: string;
  module: string;
  summary: string;
  payload?: Record<string, unknown>;
  status: 'pending' | 'approved' | 'rejected' | 'executed';
}

export interface NotificationItem extends BaseRecord {
  title: string;
  body?: string;
  category: string;
  dueAt?: string;
  read: boolean;
  dismissed: boolean;
  sourceModule?: string;
}

export interface FeedbackLog extends BaseRecord {
  type: 'bug' | 'feature' | 'audit';
  module: string;
  title: string;
  details?: string;
  status: 'open' | 'resolved' | 'logged';
}

export interface SyncQueueItem {
  id: string;
  op: 'upsert' | 'delete';
  collectionName: string;
  docId: string;
  payload?: Record<string, unknown>;
  clientTimestampMs: number;
  retries: number;
  status: 'pending' | 'syncing' | 'failed';
  error?: string;
}

export type SyncState = 'online_synced' | 'syncing' | 'pending' | 'offline' | 'error';

export type CollectionName =
  | 'users'
  | 'subjects'
  | 'lessons'
  | 'materials'
  | 'studySessions'
  | 'skills'
  | 'skillResources'
  | 'transactions'
  | 'budgets'
  | 'savingsGoals'
  | 'debts'
  | 'healthRecords'
  | 'healthMeasurements'
  | 'prayerLogs'
  | 'quranLogs'
  | 'adhkarLogs'
  | 'tasks'
  | 'habits'
  | 'goals'
  | 'journalEntries'
  | 'people'
  | 'memories'
  | 'aiConversations'
  | 'aiApprovals'
  | 'notifications'
  | 'feedbackLogs';
