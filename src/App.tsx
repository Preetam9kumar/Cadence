import { useEffect, useMemo, useState } from 'react';
import { FreshnessFilter, Stage, ViewMode } from './types/cadence';
import { useCadenceStore } from './hooks/useCadenceStore';
import { useAuth } from './hooks/useAuth';
import { AuthGate } from './components/AuthGate';
import { getFreshnessInfo } from './utils/helpers';
import { MomentumHeader } from './components/MomentumHeader';
import { KanbanBoard } from './components/KanbanBoard';
import { ListView } from './components/ListView';
import { DetailDrawer } from './components/DetailDrawer';
import { QuickAddModal } from './components/QuickAddModal';
import { SettingsModal } from './components/SettingsModal';
import { ToastStack } from './components/ToastStack';

export function App() {
  const { session, authLoading, signIn, signUp, signOut } = useAuth();
  const {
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
    isSyncingCloud,
    syncFromCloud,
  } = useCadenceStore(session);

  const [viewMode, setViewMode] = useState<ViewMode>('kanban');
  const [searchQuery, setSearchQuery] = useState('');
  const [freshnessFilter, setFreshnessFilter] = useState<FreshnessFilter>('all');
  const [onlyHighExcitement, setOnlyHighExcitement] = useState(false);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [quickAddDefaultStage, setQuickAddDefaultStage] = useState<Stage>('applied');
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Global Cmd/Ctrl + K shortcut for Quick Add
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setQuickAddDefaultStage('applied');
        setQuickAddOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const filteredApplications = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return applications.filter((app) => {
      if (q) {
        const hay = `${app.company} ${app.role} ${app.location} ${app.notes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      if (onlyHighExcitement && app.excitement < 4) {
        return false;
      }

      if (freshnessFilter !== 'all') {
        const info = getFreshnessInfo(app.lastTouchedAt, app.stage);
        if (freshnessFilter === 'fresh' && info.tier !== 'fresh') return false;
        if (freshnessFilter === 'stale' && !info.suggestFollowUp) return false;
      }

      return true;
    });
  }, [applications, searchQuery, onlyHighExcitement, freshnessFilter]);

  const selectedApplication = useMemo(
    () => applications.find((a) => a.id === selectedId) ?? null,
    [applications, selectedId]
  );

  const openQuickAddInStage = (stage: Stage) => {
    setQuickAddDefaultStage(stage);
    setQuickAddOpen(true);
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] dark:bg-[#0D0F12] text-slate-500 dark:text-slate-400 text-xs">
        Checking session…
      </div>
    );
  }

  if (!session) {
    return <AuthGate onSignIn={signIn} onSignUp={signUp} />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-[#0D0F12] cadence-canvas text-slate-900 dark:text-slate-100 transition-colors">
      <MomentumHeader
        applications={applications}
        settings={settings}
        streak={streak}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        freshnessFilter={freshnessFilter}
        onFreshnessFilterChange={setFreshnessFilter}
        onlyHighExcitement={onlyHighExcitement}
        onToggleHighExcitement={() => setOnlyHighExcitement((v) => !v)}
        ringPulseTrigger={ringPulseTrigger}
        onOpenQuickAdd={() => openQuickAddInStage('applied')}
        onOpenSettings={() => setSettingsOpen(true)}
        onToggleTheme={toggleTheme}
        userEmail={session.email}
        isSyncingCloud={isSyncingCloud}
        onSyncCloud={() => {
          void syncFromCloud();
        }}
        onSignOut={signOut}
      />

      <main className="flex-1 max-w-[1480px] w-full mx-auto px-4 sm:px-6 py-6">
        {applications.length === 0 ? (
          <div className="my-12 max-w-md mx-auto text-center p-8 rounded-2xl bg-white dark:bg-[#16191E] border border-slate-200 dark:border-white/[0.07] shadow-card-light dark:shadow-card-dark space-y-4">
            <h1 className="text-lg font-bold text-slate-900 dark:text-white">
              Your pipeline is ready
            </h1>
            <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              Log your first application to start your weekly momentum ring and daily streak, or restore the sample tech roles from Settings.
            </p>
            <div className="flex items-center justify-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => openQuickAddInStage('applied')}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-500 hover:bg-indigo-400 text-white shadow-lg shadow-indigo-500/25"
              >
                + Log Application
              </button>
              <button
                type="button"
                onClick={resetDemoData}
                className="px-4 py-2 rounded-xl text-xs font-medium bg-slate-100 dark:bg-white/[0.06] text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-white/[0.1]"
              >
                Load Demo Roles
              </button>
            </div>
          </div>
        ) : viewMode === 'kanban' ? (
          <KanbanBoard
            applications={filteredApplications}
            pulsingCardId={pulsingCardId}
            pulseTone={pulseTone}
            interviewPromptCardId={interviewPromptCardId}
            onSelectCard={(app) => setSelectedId(app.id)}
            onMoveStage={moveApplication}
            onToggleNextAction={toggleNextAction}
            onSetInterviewDate={setInterviewDate}
            onDismissInterviewPrompt={dismissInterviewPrompt}
            onQuickAddInStage={openQuickAddInStage}
          />
        ) : (
          <ListView
            applications={filteredApplications}
            onSelectCard={(app) => setSelectedId(app.id)}
            onMoveStage={moveApplication}
            onToggleNextAction={toggleNextAction}
          />
        )}
      </main>

      <DetailDrawer
        application={selectedApplication}
        userName={settings.userName}
        onClose={() => setSelectedId(null)}
        onUpdate={updateApplication}
        onMoveStage={moveApplication}
        onToggleNextAction={toggleNextAction}
        onDelete={deleteApplication}
      />

      <QuickAddModal
        isOpen={quickAddOpen}
        defaultStage={quickAddDefaultStage}
        onClose={() => setQuickAddOpen(false)}
        onAdd={addApplication}
      />

      <SettingsModal
        isOpen={settingsOpen}
        settings={settings}
        onClose={() => setSettingsOpen(false)}
        onUpdateSettings={updateSettings}
        onResetDemoData={resetDemoData}
        onClearAllData={clearAllData}
      />

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default App;
