import { useCallback, useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  Application,
  MomentumSettings,
  Stage,
  StreakState,
  ToastItem,
  WorkMode,
} from '../types/cadence';
import {
  createDemoApplications,
  createDemoStreak,
  DEFAULT_SETTINGS,
} from '../data/demoData';
import { createId, inferDomain, toLocalDateKey } from '../utils/helpers';
import {
  AuthSession,
  deleteUserApplication,
  fetchUserApplications,
  getValidAuthSession,
  upsertUserApplication,
} from '../lib/firebaseClient';

const APPS_KEY = 'cadence_applications_v1';
const SETTINGS_KEY = 'cadence_settings_v1';
const STREAK_KEY = 'cadence_streak_v1';

function loadFromStorage<T>(key: string, fallback: () => T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback();
    return JSON.parse(raw) as T;
  } catch {
    return fallback();
  }
}

export interface NewApplicationInput {
  company: string;
  domain?: string;
  role: string;
  stage: Stage;
  salaryRange: string;
  location: string;
  workMode: WorkMode;
  jobUrl?: string;
  contactName?: string;
  contactEmail?: string;
  excitement: 1 | 2 | 3 | 4 | 5;
  nextActionText: string;
  notes?: string;
  interviewDate?: string;
}

const EMPTY_STREAK: StreakState = {
  currentStreak: 0,
  lastActiveDate: '',
  activeDates: [],
};

export function useCadenceStore(session: AuthSession | null = null) {
  const [applications, setApplications] = useState<Application[]>(() =>
    loadFromStorage(APPS_KEY, () => [])
  );
  const [settings, setSettings] = useState<MomentumSettings>(() =>
    loadFromStorage(SETTINGS_KEY, () => DEFAULT_SETTINGS)
  );
  const [streak, setStreak] = useState<StreakState>(() =>
    loadFromStorage(STREAK_KEY, () => EMPTY_STREAK)
  );
  const [isSyncingCloud, setIsSyncingCloud] = useState(false);

  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [pulsingCardId, setPulsingCardId] = useState<string | null>(null);
  const [pulseTone, setPulseTone] = useState<'indigo' | 'amber' | 'emerald' | null>(null);
  const [interviewPromptCardId, setInterviewPromptCardId] = useState<string | null>(null);
  const [ringPulseTrigger, setRingPulseTrigger] = useState(0);

  // Sync theme to document root
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
      root.style.colorScheme = 'dark';
    } else {
      root.classList.remove('dark');
      root.style.colorScheme = 'light';
    }
  }, [settings.theme]);

  // Persist state to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(APPS_KEY, JSON.stringify(applications));
    } catch {
      // ignore quota errors
    }
  }, [applications]);

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // ignore quota errors
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(STREAK_KEY, JSON.stringify(streak));
    } catch {
      // ignore quota errors
    }
  }, [streak]);

  const pushToast = useCallback(
    (message: string, tone: ToastItem['tone'] = 'indigo', subtext?: string) => {
      const id = createId();
      setToasts((prev) => [...prev.slice(-2), { id, message, subtext, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const syncFromCloud = useCallback(async () => {
    if (!session) return;
    setIsSyncingCloud(true);
    try {
      const valid = (await getValidAuthSession()) || session;
      const remoteApps = await fetchUserApplications(valid.uid, valid.idToken);
      setApplications(remoteApps);
    } catch (err) {
      pushToast(
        'Cloud sync failed',
        'amber',
        err instanceof Error ? err.message : 'Check Firestore rules & API key'
      );
    } finally {
      setIsSyncingCloud(false);
    }
  }, [pushToast, session]);

  useEffect(() => {
    if (session) {
      void syncFromCloud();
    }
  }, [session, syncFromCloud]);

  const persistAppToCloud = useCallback(
    async (app: Application) => {
      if (!session) return;
      try {
        const valid = (await getValidAuthSession()) || session;
        await upsertUserApplication(valid.uid, valid.idToken, app);
      } catch {
        // Keep local optimistic update even if offline
      }
    },
    [session]
  );

  const removeAppFromCloud = useCallback(
    async (id: string) => {
      if (!session) return;
      try {
        const valid = (await getValidAuthSession()) || session;
        await deleteUserApplication(valid.uid, valid.idToken, id);
      } catch {
        // Keep local optimistic update even if offline
      }
    },
    [session]
  );

  const recordMomentumAction = useCallback(() => {
    const today = toLocalDateKey(new Date());
    setStreak((prev) => {
      if (prev.activeDates.includes(today)) {
        return prev;
      }
      const yesterdayDate = new Date();
      yesterdayDate.setDate(yesterdayDate.getDate() - 1);
      const yesterday = toLocalDateKey(yesterdayDate);
      const continues = prev.lastActiveDate === yesterday || prev.lastActiveDate === today;
      const nextStreak = continues ? prev.currentStreak + 1 : 1;
      return {
        currentStreak: nextStreak,
        lastActiveDate: today,
        activeDates: [...prev.activeDates.slice(-29), today],
      };
    });
  }, []);

  const triggerCardPulse = useCallback(
    (cardId: string, tone: 'indigo' | 'amber' | 'emerald') => {
      setPulsingCardId(cardId);
      setPulseTone(tone);
      window.setTimeout(() => {
        setPulsingCardId((curr) => (curr === cardId ? null : curr));
        setPulseTone((curr) => (curr === tone ? null : curr));
      }, 1600);
    },
    []
  );

  const fireOfferConfetti = useCallback(() => {
    const colors = ['#10B981', '#6366F1', '#F59E0B', '#34D399'];
    confetti({
      particleCount: 65,
      spread: 68,
      origin: { y: 0.62 },
      colors,
      ticks: 180,
      scalar: 0.95,
    });
    window.setTimeout(() => {
      confetti({
        particleCount: 35,
        angle: 60,
        spread: 50,
        origin: { x: 0.15, y: 0.65 },
        colors,
      });
      confetti({
        particleCount: 35,
        angle: 120,
        spread: 50,
        origin: { x: 0.85, y: 0.65 },
        colors,
      });
    }, 180);
  }, []);

  const addApplication = useCallback(
    (input: NewApplicationInput): Application => {
      const now = new Date().toISOString();
      const stageHistory =
        input.stage === 'wishlist'
          ? [{ stage: 'wishlist' as Stage, date: now }]
          : [{ stage: input.stage, date: now }];

      const created: Application = {
        id: createId(),
        company: input.company.trim(),
        domain: (input.domain?.trim() || inferDomain(input.company)).replace(/^https?:\/\//, ''),
        role: input.role.trim(),
        stage: input.stage,
        salaryRange: input.salaryRange.trim() || 'Competitive',
        location: input.location.trim() || 'Remote',
        workMode: input.workMode,
        jobUrl: input.jobUrl?.trim() || undefined,
        contactName: input.contactName?.trim() || undefined,
        contactEmail: input.contactEmail?.trim() || undefined,
        excitement: input.excitement,
        nextAction: {
          text: input.nextActionText.trim() || 'Tailor resume & follow up',
          completed: false,
        },
        lastTouchedAt: now,
        createdAt: now,
        interviewDate: input.interviewDate || undefined,
        notes: input.notes?.trim() || '',
        stageHistory,
      };

      setApplications((prev) => [created, ...prev]);
      void persistAppToCloud(created);
      recordMomentumAction();

      if (created.stage === 'applied') {
        setRingPulseTrigger((n) => n + 1);
        triggerCardPulse(created.id, 'indigo');
        pushToast(
          `Logged ${created.company}`,
          'indigo',
          'Weekly goal updated — keep the momentum rolling!'
        );
      } else if (created.stage === 'interviewing') {
        triggerCardPulse(created.id, 'amber');
        if (!created.interviewDate) {
          setInterviewPromptCardId(created.id);
        }
        pushToast(`Interview loop added: ${created.company}`, 'amber');
      } else if (created.stage === 'offer') {
        triggerCardPulse(created.id, 'emerald');
        fireOfferConfetti();
        pushToast(`Offer logged for ${created.company}!`, 'emerald', 'Congratulations on the offer!');
      } else {
        pushToast(`Saved ${created.company} to Wishlist`, 'slate');
      }

      return created;
    },
    [fireOfferConfetti, pushToast, recordMomentumAction, triggerCardPulse]
  );

  const moveApplication = useCallback(
    (id: string, targetStage: Stage) => {
      const now = new Date().toISOString();
      let movedCompany = '';
      let didChange = false;
      let shouldAskInterviewDate = false;

      setApplications((prev) =>
        prev.map((app) => {
          if (app.id !== id) return app;
          if (app.stage === targetStage) return app;

          didChange = true;
          movedCompany = app.company;
          shouldAskInterviewDate = targetStage === 'interviewing' && !app.interviewDate;

          const existingIdx = app.stageHistory.findIndex((h) => h.stage === targetStage);
          const nextHistory =
            existingIdx >= 0
              ? app.stageHistory.map((h, i) => (i === existingIdx ? { ...h, date: now } : h))
              : [...app.stageHistory, { stage: targetStage, date: now }];

          return {
            ...app,
            stage: targetStage,
            lastTouchedAt: now,
            stageHistory: nextHistory,
          };
        })
      );

      if (!didChange) return;
      recordMomentumAction();

      if (targetStage !== 'interviewing') {
        setInterviewPromptCardId((curr) => (curr === id ? null : curr));
      }

      if (targetStage === 'applied') {
        setRingPulseTrigger((n) => n + 1);
        triggerCardPulse(id, 'indigo');
        pushToast(
          `Applied to ${movedCompany}`,
          'indigo',
          'Weekly momentum ring incremented'
        );
      } else if (targetStage === 'interviewing') {
        triggerCardPulse(id, 'amber');
        if (shouldAskInterviewDate) {
          setInterviewPromptCardId(id);
        }
        pushToast(
          `${movedCompany} → Interviewing`,
          'amber',
          shouldAskInterviewDate ? 'Add your interview date right on the card' : 'Prep notes ready'
        );
      } else if (targetStage === 'offer') {
        triggerCardPulse(id, 'emerald');
        fireOfferConfetti();
        pushToast(
          `Offer from ${movedCompany}!`,
          'emerald',
          'Huge milestone — take a moment to celebrate!'
        );
      } else if (targetStage === 'closed') {
        pushToast(`${movedCompany} archived`, 'slate', 'Moved quietly to Closed');
      } else {
        pushToast(`${movedCompany} moved to Wishlist`, 'slate');
      }
    },
    [fireOfferConfetti, pushToast, recordMomentumAction, triggerCardPulse]
  );

  const updateApplication = useCallback(
    (id: string, patch: Partial<Application>, touch = true) => {
      const now = new Date().toISOString();
      setApplications((prev) =>
        prev.map((app) => {
          if (app.id !== id) return app;
          return {
            ...app,
            ...patch,
            lastTouchedAt: touch ? now : app.lastTouchedAt,
          };
        })
      );
      if (touch) {
        recordMomentumAction();
      }
    },
    [recordMomentumAction]
  );

  const toggleNextAction = useCallback(
    (id: string) => {
      const now = new Date().toISOString();
      let completedNow = false;
      let companyName = '';

      setApplications((prev) =>
        prev.map((app) => {
          if (app.id !== id) return app;
          completedNow = !app.nextAction.completed;
          companyName = app.company;
          return {
            ...app,
            lastTouchedAt: now,
            nextAction: {
              ...app.nextAction,
              completed: completedNow,
            },
          };
        })
      );

      recordMomentumAction();
      if (completedNow && companyName) {
        pushToast(`Completed next step for ${companyName}`, 'emerald');
      }
    },
    [pushToast, recordMomentumAction]
  );

  const setInterviewDate = useCallback(
    (id: string, interviewDate: string) => {
      const now = new Date().toISOString();
      setApplications((prev) =>
        prev.map((app) =>
          app.id === id ? { ...app, interviewDate, lastTouchedAt: now } : app
        )
      );
      setInterviewPromptCardId((curr) => (curr === id ? null : curr));
      recordMomentumAction();
      if (interviewDate) {
        pushToast('Interview date scheduled', 'amber');
      }
    },
    [pushToast, recordMomentumAction]
  );

  const dismissInterviewPrompt = useCallback((id: string) => {
    setInterviewPromptCardId((curr) => (curr === id ? null : curr));
  }, []);

  const deleteApplication = useCallback(
    (id: string) => {
      setApplications((prev) => prev.filter((app) => app.id !== id));
      void removeAppFromCloud(id);
      pushToast('Application removed', 'slate');
    },
    [pushToast, removeAppFromCloud]
  );

  const updateSettings = useCallback((patch: Partial<MomentumSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const toggleTheme = useCallback(() => {
    setSettings((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  }, []);

  const resetDemoData = useCallback(() => {
    setApplications(createDemoApplications());
    setStreak(createDemoStreak());
    setInterviewPromptCardId(null);
    pushToast('Demo pipeline restored', 'indigo', 'Loaded 8 curated tech & product roles');
  }, [pushToast]);

  const clearAllData = useCallback(() => {
    setApplications([]);
    setStreak({
      currentStreak: 0,
      lastActiveDate: '',
      activeDates: [],
    });
    setInterviewPromptCardId(null);
    pushToast('Workspace cleared', 'slate', 'Ready for your first application');
  }, [pushToast]);

  return {
    applications,
    settings,
    streak,
    toasts,
    pulsingCardId,
    pulseTone,
    interviewPromptCardId,
    ringPulseTrigger,
    dismissToast,
    addApplication,
    moveApplication,
    updateApplication,
    toggleNextAction,
    setInterviewDate,
    dismissInterviewPrompt,
    deleteApplication,
    updateSettings,
    toggleTheme,
    resetDemoData,
    clearAllData,
    pushToast,
    isSyncingCloud,
    syncFromCloud,
  };
}
