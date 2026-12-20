import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Moon, RotateCcw, Sun, Trash2, X } from 'lucide-react';
import { MomentumSettings } from '../types/cadence';

interface SettingsModalProps {
  isOpen: boolean;
  settings: MomentumSettings;
  onClose: () => void;
  onUpdateSettings: (patch: Partial<MomentumSettings>) => void;
  onResetDemoData: () => void;
  onClearAllData: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  settings,
  onClose,
  onUpdateSettings,
  onResetDemoData,
  onClearAllData,
}) => {
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setConfirmClear(false);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 overscroll-contain"
          role="dialog"
          aria-modal="true"
          aria-labelledby="settings-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/60 dark:bg-black/70 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            className="relative z-10 w-full max-w-md rounded-2xl bg-white dark:bg-[#16191E] border border-slate-200 dark:border-white/[0.08] shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200/80 dark:border-white/[0.07]">
              <div>
                <h2
                  id="settings-title"
                  className="text-sm font-semibold text-slate-900 dark:text-white"
                >
                  Momentum Settings
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Customize weekly targets, theme, and workspace data
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
                aria-label="Close settings"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-5">
              {/* Weekly Goal */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label
                    htmlFor="weekly-goal-range"
                    className="text-xs font-medium text-slate-700 dark:text-slate-200"
                  >
                    Weekly Application Goal
                  </label>
                  <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded-md bg-indigo-500/15 text-indigo-600 dark:text-indigo-300">
                    {settings.weeklyGoal} / week
                  </span>
                </div>
                <input
                  id="weekly-goal-range"
                  type="range"
                  min={1}
                  max={15}
                  value={settings.weeklyGoal}
                  onChange={(e) =>
                    onUpdateSettings({ weeklyGoal: Number(e.target.value) })
                  }
                  className="w-full accent-indigo-500 cursor-pointer"
                />
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  Steady, sustainable cadence beats burnout. Recommended: 4–7 quality roles/week.
                </p>
              </div>

              {/* Signature Name for Follow-up Generator */}
              <div>
                <label
                  htmlFor="settings-user-name"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-200 mb-1.5"
                >
                  Your Name (for Follow-Up Emails)
                </label>
                <input
                  id="settings-user-name"
                  value={settings.userName}
                  onChange={(e) => onUpdateSettings({ userName: e.target.value })}
                  placeholder="Alex"
                  className="w-full px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-[#0D0F12] border border-slate-200 dark:border-white/[0.08] text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              {/* Appearance */}
              <div>
                <span className="block text-xs font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                  Appearance
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ theme: 'dark' })}
                    className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-medium border transition-all ${
                      settings.theme === 'dark'
                        ? 'bg-indigo-500/15 border-indigo-500/45 text-indigo-600 dark:text-indigo-300'
                        : 'bg-slate-50 dark:bg-[#0D0F12] border-slate-200 dark:border-white/[0.08] text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <Moon className="w-3.5 h-3.5" />
                    <span>Focus Dark</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ theme: 'light' })}
                    className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-medium border transition-all ${
                      settings.theme === 'light'
                        ? 'bg-indigo-500/15 border-indigo-500/45 text-indigo-600 dark:text-indigo-300'
                        : 'bg-slate-50 dark:bg-[#0D0F12] border-slate-200 dark:border-white/[0.08] text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <Sun className="w-3.5 h-3.5" />
                    <span>Crisp Light</span>
                  </button>
                </div>
              </div>

              {/* Demo & Data Management */}
              <div className="pt-3 border-t border-slate-200/80 dark:border-white/[0.07] space-y-2.5">
                <span className="block text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Workspace Data (Saved in localStorage)
                </span>
                <div className="flex flex-col sm:flex-row gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onResetDemoData();
                      onClose();
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-medium bg-slate-100 dark:bg-[#0D0F12] hover:bg-slate-200 dark:hover:bg-white/[0.06] border border-slate-200 dark:border-white/[0.08] text-slate-700 dark:text-slate-200 transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset Demo Data</span>
                  </button>

                  {!confirmClear ? (
                    <button
                      type="button"
                      onClick={() => setConfirmClear(true)}
                      className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-medium bg-rose-500/10 hover:bg-rose-500/15 border border-rose-500/25 text-rose-600 dark:text-rose-400 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Clear All Data</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        onClearAllData();
                        setConfirmClear(false);
                        onClose();
                      }}
                      className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white transition-colors"
                    >
                      <span>Confirm Clear Everything</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
