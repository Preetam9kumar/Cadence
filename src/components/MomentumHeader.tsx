import React from 'react';
import { motion } from 'framer-motion';
import {
  Flame,
  Kanban,
  List,
  LogOut,
  Moon,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import {
  Application,
  FreshnessFilter,
  MomentumSettings,
  StreakState,
  ViewMode,
} from '../types/cadence';
import {
  getConversionMetrics,
  getWeeklyAppliedCount,
  toLocalDateKey,
} from '../utils/helpers';

interface MomentumHeaderProps {
  applications: Application[];
  settings: MomentumSettings;
  streak: StreakState;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  freshnessFilter: FreshnessFilter;
  onFreshnessFilterChange: (f: FreshnessFilter) => void;
  onlyHighExcitement: boolean;
  onToggleHighExcitement: () => void;
  ringPulseTrigger: number;
  onOpenQuickAdd: () => void;
  onOpenSettings: () => void;
  onToggleTheme: () => void;
  userEmail?: string;
  isSyncingCloud?: boolean;
  onSyncCloud?: () => void;
  onSignOut?: () => void;
}

export const MomentumHeader: React.FC<MomentumHeaderProps> = ({
  applications,
  settings,
  streak,
  viewMode,
  onViewModeChange,
  searchQuery,
  onSearchChange,
  freshnessFilter,
  onFreshnessFilterChange,
  onlyHighExcitement,
  onToggleHighExcitement,
  ringPulseTrigger,
  onOpenQuickAdd,
  onOpenSettings,
  onToggleTheme,
  userEmail,
  isSyncingCloud,
  onSyncCloud,
  onSignOut,
}) => {
  const weeklyCount = getWeeklyAppliedCount(applications);
  const weeklyGoal = Math.max(1, settings.weeklyGoal);
  const goalProgress = Math.min(1, weeklyCount / weeklyGoal);
  const goalMet = weeklyCount >= weeklyGoal;

  const metrics = getConversionMetrics(applications);
  const todayKey = toLocalDateKey(new Date());
  const bankedToday = streak.activeDates.includes(todayKey);

  // SVG Ring math
  const radius = 17;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - goalProgress);

  const isMac =
    typeof navigator !== 'undefined' && /Mac|iPhone|iPad/i.test(navigator.platform);

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 dark:border-white/[0.07] bg-white/85 dark:bg-[#0D0F12]/85 backdrop-blur-xl">
      <div className="max-w-[1480px] mx-auto px-4 sm:px-6 py-3.5 space-y-3">
        {/* Top Row: Brand + Momentum Metrics + Primary CTA */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Brand + Momentum Widgets */}
          <div className="flex flex-wrap items-center gap-3 sm:gap-5">
            {/* Brand */}
            <div className="flex items-center gap-2.5 pr-1">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-600 shadow-lg shadow-indigo-500/25 flex items-center justify-center text-white">
                <svg
                  className="w-4 h-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="font-bold tracking-tight text-base text-slate-900 dark:text-white">
                    Cadence
                  </span>
                  <span className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-mono uppercase tracking-wider bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 border border-indigo-500/20">
                    Momentum
                  </span>
                </div>
              </div>
            </div>

            <div className="hidden md:block h-7 w-px bg-slate-200 dark:bg-white/[0.08]" />

            {/* Weekly Goal Ring */}
            <motion.div
              key={ringPulseTrigger}
              initial={ringPulseTrigger > 0 ? { scale: 0.94 } : false}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 420, damping: 20 }}
              className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-slate-100/80 dark:bg-[#16191E] border border-slate-200/80 dark:border-white/[0.07]"
              title={`${weeklyCount} of ${weeklyGoal} applications submitted this week`}
            >
              <div className="relative w-10 h-10 flex items-center justify-center shrink-0">
                <svg className="w-10 h-10 -rotate-90" viewBox="0 0 42 42" aria-hidden="true">
                  <circle
                    cx="21"
                    cy="21"
                    r={radius}
                    fill="none"
                    className="stroke-slate-200 dark:stroke-white/[0.08]"
                    strokeWidth="3.5"
                  />
                  <motion.circle
                    cx="21"
                    cy="21"
                    r={radius}
                    fill="none"
                    stroke={goalMet ? '#10B981' : '#6366F1'}
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    initial={{ strokeDashoffset: circumference }}
                    animate={{ strokeDashoffset }}
                    transition={{ type: 'spring', stiffness: 140, damping: 20 }}
                  />
                </svg>
                <span className="absolute font-mono text-[10px] font-semibold text-slate-800 dark:text-slate-100">
                  {Math.round(goalProgress * 100)}%
                </span>
              </div>
              <div className="leading-tight">
                <div className="flex items-baseline gap-1 font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
                  <span>{weeklyCount}</span>
                  <span className="text-slate-400 dark:text-slate-500">/</span>
                  <span>{weeklyGoal}</span>
                  {goalMet && (
                    <span className="ml-1 inline-flex items-center text-[10px] text-emerald-500 font-sans font-semibold">
                      Goal hit!
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Apps this week
                </p>
              </div>
            </motion.div>

            {/* Daily Streak Badge */}
            <div
              className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-100/80 dark:bg-[#16191E] border border-slate-200/80 dark:border-white/[0.07]"
              title={
                bankedToday
                  ? 'Today’s momentum action is banked!'
                  : 'Complete any job-hunt action today to extend your streak'
              }
            >
              <div className="relative flex items-center justify-center">
                <Flame
                  className={`w-4 h-4 ${
                    streak.currentStreak > 0
                      ? 'text-amber-500 fill-amber-500/20'
                      : 'text-slate-400'
                  }`}
                />
                {bankedToday && (
                  <span className="absolute -top-0.5 -right-0.5 flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-70" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500" />
                  </span>
                )}
              </div>
              <div className="leading-tight">
                <span className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {streak.currentStreak}d streak
                </span>
                <span className="hidden sm:inline text-[11px] text-slate-500 dark:text-slate-400 ml-1.5">
                  {bankedToday ? '· Active today' : '· Log action'}
                </span>
              </div>
            </div>

            {/* Conversion Funnel Mini-Bar */}
            <div className="hidden xl:flex items-center gap-3 px-3.5 py-2 rounded-xl bg-slate-100/80 dark:bg-[#16191E] border border-slate-200/80 dark:border-white/[0.07]">
              <div className="flex items-center gap-2 text-xs">
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#6366F1]" />
                  <span className="text-slate-500 dark:text-slate-400">Applied</span>
                  <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                    {metrics.appliedCount}
                  </span>
                </div>
                <span className="text-slate-400 dark:text-slate-600">→</span>
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#F59E0B]" />
                  <span className="text-slate-500 dark:text-slate-400">Interview</span>
                  <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                    {metrics.interviewCount}
                  </span>
                  <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-600 dark:text-amber-300">
                    {metrics.appliedToInterviewPct}%
                  </span>
                </div>
                <span className="text-slate-400 dark:text-slate-600">→</span>
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#10B981]" />
                  <span className="text-slate-500 dark:text-slate-400">Offer</span>
                  <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                    {metrics.offerCount}
                  </span>
                  <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-300">
                    {metrics.interviewToOfferPct}%
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Action Controls */}
          <div className="flex items-center gap-2">
            {/* Theme toggle */}
            <button
              type="button"
              onClick={onToggleTheme}
              className="p-2 rounded-xl bg-slate-100/80 dark:bg-[#16191E] border border-slate-200/80 dark:border-white/[0.07] text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:border-slate-300 dark:hover:border-white/15 transition-colors"
              aria-label={
                settings.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
              }
              title={
                settings.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
              }
            >
              {settings.theme === 'dark' ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            {/* Settings */}
            <button
              type="button"
              onClick={onOpenSettings}
              className="p-2 rounded-xl bg-slate-100/80 dark:bg-[#16191E] border border-slate-200/80 dark:border-white/[0.07] text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:border-slate-300 dark:hover:border-white/15 transition-colors"
              aria-label="Open settings"
              title="Momentum Settings"
            >
              <Settings className="w-4 h-4" />
            </button>

            {onSyncCloud && (
              <button
                type="button"
                onClick={onSyncCloud}
                disabled={isSyncingCloud}
                className="p-2 rounded-xl bg-slate-100/80 dark:bg-[#16191E] border border-slate-200/80 dark:border-white/[0.07] text-slate-600 dark:text-slate-300 hover:text-indigo-500 disabled:opacity-50 transition-colors"
                aria-label="Sync from Firestore"
                title="Refresh synced jobs from Firestore"
              >
                <RefreshCw className={`w-4 h-4 ${isSyncingCloud ? 'animate-spin' : ''}`} />
              </button>
            )}

            {onSignOut && (
              <button
                type="button"
                onClick={onSignOut}
                className="p-2 rounded-xl bg-slate-100/80 dark:bg-[#16191E] border border-slate-200/80 dark:border-white/[0.07] text-slate-600 dark:text-slate-300 hover:text-rose-500 transition-colors"
                aria-label="Sign out"
                title={userEmail ? `Sign out (${userEmail})` : 'Sign out'}
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}

            {/* + Log Application CTA */}
            <button
              type="button"
              onClick={onOpenQuickAdd}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-400 active:scale-[0.98] text-white font-semibold text-xs sm:text-sm shadow-lg shadow-indigo-500/25 transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Log Application</span>
              <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-mono bg-white/15 text-indigo-100">
                {isMac ? '⌘K' : 'Ctrl K'}
              </kbd>
            </button>
          </div>
        </div>

        {/* Bottom Row: Search, Filters, Mobile Funnel Pill, View Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
            {/* Search input */}
            <div className="relative flex-1 max-w-xs min-w-[180px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search company, role, or location..."
                aria-label="Search applications"
                className="w-full pl-8 pr-8 py-1.5 rounded-lg text-xs bg-slate-100/80 dark:bg-[#16191E] border border-slate-200/80 dark:border-white/[0.07] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-indigo-500/60 focus:ring-2 focus:ring-indigo-500/15 transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  aria-label="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Freshness filter pills */}
            <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-100/80 dark:bg-[#16191E] border border-slate-200/80 dark:border-white/[0.07]">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'fresh', label: 'Fresh' },
                  { id: 'stale', label: 'Needs Follow-Up' },
                ] as { id: FreshnessFilter; label: string }[]
              ).map((item) => {
                const active = freshnessFilter === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onFreshnessFilterChange(item.id)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors ${
                      active
                        ? 'bg-white dark:bg-[#232830] text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            {/* High-excitement filter */}
            <button
              type="button"
              onClick={onToggleHighExcitement}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium border transition-colors ${
                onlyHighExcitement
                  ? 'bg-amber-500/15 border-amber-500/35 text-amber-600 dark:text-amber-300'
                  : 'bg-slate-100/80 dark:bg-[#16191E] border-slate-200/80 dark:border-white/[0.07] text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <Sparkles className="w-3 h-3" />
              <span>Top Priority (4★+)</span>
            </button>
          </div>

          {/* Compact Funnel on <xl + View Mode Toggle */}
          <div className="flex items-center gap-2.5">
            <div className="flex xl:hidden items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100/80 dark:bg-[#16191E] border border-slate-200/80 dark:border-white/[0.07] font-mono text-[11px] text-slate-600 dark:text-slate-300">
              <span className="text-indigo-500">{metrics.appliedCount}</span>
              <span className="text-slate-400">→</span>
              <span className="text-amber-500">{metrics.interviewCount}</span>
              <span className="text-slate-400">→</span>
              <span className="text-emerald-500">{metrics.offerCount}</span>
            </div>

            <div
              className="inline-flex items-center p-0.5 rounded-lg bg-slate-100/80 dark:bg-[#16191E] border border-slate-200/80 dark:border-white/[0.07]"
              role="group"
              aria-label="Pipeline view toggle"
            >
              <button
                type="button"
                onClick={() => onViewModeChange('kanban')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                  viewMode === 'kanban'
                    ? 'bg-white dark:bg-[#232830] text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Kanban className="w-3.5 h-3.5" />
                <span>Board</span>
              </button>
              <button
                type="button"
                onClick={() => onViewModeChange('list')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                  viewMode === 'list'
                    ? 'bg-white dark:bg-[#232830] text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                <span>List</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
