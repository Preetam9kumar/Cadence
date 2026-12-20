export type Stage = 'wishlist' | 'applied' | 'interviewing' | 'offer' | 'closed';

export type WorkMode = 'Remote' | 'Hybrid' | 'On-site';

export interface NextAction {
  text: string;
  completed: boolean;
}

export interface StageHistoryEntry {
  stage: Stage;
  date: string; // ISO string
}

export interface Application {
  id: string;
  company: string;
  domain: string;
  role: string;
  stage: Stage;
  salaryRange: string;
  location: string;
  workMode: WorkMode;
  jobUrl?: string;
  contactName?: string;
  contactEmail?: string;
  excitement: 1 | 2 | 3 | 4 | 5;
  nextAction: NextAction;
  lastTouchedAt: string; // ISO string
  createdAt: string; // ISO string
  interviewDate?: string; // YYYY-MM-DDTHH:mm or YYYY-MM-DD
  notes: string;
  stageHistory: StageHistoryEntry[];
}

export interface MomentumSettings {
  weeklyGoal: number;
  theme: 'dark' | 'light';
  userName: string;
}

export interface StreakState {
  currentStreak: number;
  lastActiveDate: string; // YYYY-MM-DD
  activeDates: string[]; // YYYY-MM-DD[]
}

export type ViewMode = 'kanban' | 'list';

export type FreshnessFilter = 'all' | 'fresh' | 'warming' | 'stale';

export interface ToastItem {
  id: string;
  message: string;
  subtext?: string;
  tone: 'indigo' | 'amber' | 'emerald' | 'slate';
}
