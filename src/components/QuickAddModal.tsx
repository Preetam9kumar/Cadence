import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Star, X, Zap } from 'lucide-react';
import { Stage, WorkMode } from '../types/cadence';
import { NewApplicationInput } from '../hooks/useCadenceStore';
import { ALL_STAGES, inferDomain, STAGE_META } from '../utils/helpers';
import { CompanyLogo } from './CompanyLogo';

interface QuickAddModalProps {
  isOpen: boolean;
  defaultStage?: Stage;
  onClose: () => void;
  onAdd: (input: NewApplicationInput) => void;
}

export const QuickAddModal: React.FC<QuickAddModalProps> = ({
  isOpen,
  defaultStage = 'applied',
  onClose,
  onAdd,
}) => {
  const [company, setCompany] = useState('');
  const [domain, setDomain] = useState('');
  const [role, setRole] = useState('');
  const [stage, setStage] = useState<Stage>(defaultStage);
  const [salaryRange, setSalaryRange] = useState('');
  const [location, setLocation] = useState('Remote');
  const [workMode, setWorkMode] = useState<WorkMode>('Remote');
  const [jobUrl, setJobUrl] = useState('');
  const [excitement, setExcitement] = useState<1 | 2 | 3 | 4 | 5>(4);
  const [nextActionText, setNextActionText] = useState('');
  const [interviewDate, setInterviewDate] = useState('');
  const [notes, setNotes] = useState('');
  const companyInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setStage(defaultStage);
      const timer = window.setTimeout(() => {
        companyInputRef.current?.focus();
      }, 40);
      return () => window.clearTimeout(timer);
    }
  }, [isOpen, defaultStage]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const previewDomain = domain.trim() || (company.trim() ? inferDomain(company) : '');

  const resetForm = () => {
    setCompany('');
    setDomain('');
    setRole('');
    setStage('applied');
    setSalaryRange('');
    setLocation('Remote');
    setWorkMode('Remote');
    setJobUrl('');
    setExcitement(4);
    setNextActionText('');
    setInterviewDate('');
    setNotes('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!company.trim() || !role.trim()) return;

    onAdd({
      company: company.trim(),
      domain: previewDomain,
      role: role.trim(),
      stage,
      salaryRange: salaryRange.trim() || 'Competitive',
      location: location.trim() || workMode,
      workMode,
      jobUrl: jobUrl.trim() || undefined,
      excitement,
      nextActionText:
        nextActionText.trim() ||
        (stage === 'wishlist'
          ? 'Tailor resume & craft intro note'
          : stage === 'interviewing'
            ? 'Prepare portfolio & technical questions'
            : 'Send follow-up note in 5 days'),
      interviewDate: stage === 'interviewing' && interviewDate ? interviewDate : undefined,
      notes,
    });

    resetForm();
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 overscroll-contain"
          role="dialog"
          aria-modal="true"
          aria-labelledby="quick-add-title"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/60 dark:bg-black/70 backdrop-blur-sm"
          />

          {/* Panel */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            className="relative z-10 w-full max-w-lg rounded-2xl bg-white dark:bg-[#16191E] border border-slate-200 dark:border-white/[0.08] shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200/80 dark:border-white/[0.07]">
              <div className="flex items-center gap-3">
                {company.trim() ? (
                  <CompanyLogo company={company} domain={previewDomain} size="sm" />
                ) : (
                  <div className="w-7 h-7 rounded-lg bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-500">
                    <Zap className="w-3.5 h-3.5" />
                  </div>
                )}
                <div>
                  <h2
                    id="quick-add-title"
                    className="text-sm font-semibold text-slate-900 dark:text-white"
                  >
                    Log Application
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Capture a role in seconds and keep your streak alive
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4 max-h-[82vh] overflow-y-auto cadence-scroll">
              {/* Stage Selector Pills */}
              <div>
                <label className="block text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                  Stage
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {ALL_STAGES.map((s) => {
                    const meta = STAGE_META[s];
                    const active = stage === s;
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setStage(s)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                          active
                            ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 border-transparent shadow-sm'
                            : 'bg-slate-50 dark:bg-[#0D0F12]/60 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/[0.07] hover:border-slate-300 dark:hover:border-white/20'
                        }`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${meta.dotClass}`} />
                        <span>{meta.shortLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Company & Role */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="qa-company"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Company *
                  </label>
                  <input
                    ref={companyInputRef}
                    id="qa-company"
                    required
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="e.g. Linear, Stripe, Figma"
                    className="w-full px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-[#0D0F12] border border-slate-200 dark:border-white/[0.08] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
                <div>
                  <label
                    htmlFor="qa-role"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Role Title *
                  </label>
                  <input
                    id="qa-role"
                    required
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    placeholder="e.g. Senior Product Engineer"
                    className="w-full px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-[#0D0F12] border border-slate-200 dark:border-white/[0.08] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
              </div>

              {/* Salary, Location, WorkMode */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label
                    htmlFor="qa-salary"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Salary Range
                  </label>
                  <input
                    id="qa-salary"
                    value={salaryRange}
                    onChange={(e) => setSalaryRange(e.target.value)}
                    placeholder="$180k – $220k"
                    className="w-full px-3 py-2 rounded-xl text-sm font-mono bg-slate-50 dark:bg-[#0D0F12] border border-slate-200 dark:border-white/[0.08] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label
                    htmlFor="qa-location"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Location
                  </label>
                  <input
                    id="qa-location"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="San Francisco / Remote"
                    className="w-full px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-[#0D0F12] border border-slate-200 dark:border-white/[0.08] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label
                    htmlFor="qa-mode"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Work Mode
                  </label>
                  <select
                    id="qa-mode"
                    value={workMode}
                    onChange={(e) => setWorkMode(e.target.value as WorkMode)}
                    className="w-full px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-[#0D0F12] border border-slate-200 dark:border-white/[0.08] text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                  >
                    <option value="Remote">Remote</option>
                    <option value="Hybrid">Hybrid</option>
                    <option value="On-site">On-site</option>
                  </select>
                </div>
              </div>

              {/* Optional Interview Date when stage === interviewing */}
              {stage === 'interviewing' && (
                <div>
                  <label
                    htmlFor="qa-interview"
                    className="block text-xs font-medium text-amber-600 dark:text-amber-300 mb-1"
                  >
                    Interview Date & Time (Optional)
                  </label>
                  <input
                    id="qa-interview"
                    type="datetime-local"
                    value={interviewDate}
                    onChange={(e) => setInterviewDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl text-sm font-mono bg-amber-500/5 border border-amber-500/30 text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              )}

              {/* Next Action & Excitement */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="qa-next-action"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Next Micro-Action
                  </label>
                  <input
                    id="qa-next-action"
                    value={nextActionText}
                    onChange={(e) => setNextActionText(e.target.value)}
                    placeholder="e.g. Tailor resume & send hiring manager note"
                    className="w-full px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-[#0D0F12] border border-slate-200 dark:border-white/[0.08] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Excitement
                  </span>
                  <div className="flex items-center gap-1 py-1.5 px-2.5 rounded-xl bg-slate-50 dark:bg-[#0D0F12] border border-slate-200 dark:border-white/[0.08]">
                    {([1, 2, 3, 4, 5] as const).map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setExcitement(star)}
                        className="p-0.5 transition-transform hover:scale-110"
                        aria-label={`Set excitement to ${star} stars`}
                      >
                        <Star
                          className={`w-4 h-4 ${
                            star <= excitement
                              ? 'text-amber-400 fill-amber-400'
                              : 'text-slate-300 dark:text-slate-600'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Domain + Job URL */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="qa-domain"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Company Domain (for logo)
                  </label>
                  <input
                    id="qa-domain"
                    value={domain}
                    onChange={(e) => setDomain(e.target.value)}
                    placeholder={previewDomain || 'linear.app'}
                    className="w-full px-3 py-2 rounded-xl text-xs font-mono bg-slate-50 dark:bg-[#0D0F12] border border-slate-200 dark:border-white/[0.08] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label
                    htmlFor="qa-url"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Job Posting URL
                  </label>
                  <input
                    id="qa-url"
                    type="url"
                    value={jobUrl}
                    onChange={(e) => setJobUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-[#0D0F12] border border-slate-200 dark:border-white/[0.08] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              {/* Notes */}
              <div>
                <label
                  htmlFor="qa-notes"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Quick Prep Notes (Optional)
                </label>
                <textarea
                  id="qa-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Referral name, key product angle, or compensation notes..."
                  className="w-full px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-[#0D0F12] border border-slate-200 dark:border-white/[0.08] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-indigo-500 resize-none"
                />
              </div>

              {/* Footer */}
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200/80 dark:border-white/[0.07]">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3.5 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-500 hover:bg-indigo-400 text-white shadow-lg shadow-indigo-500/25 transition-all"
                >
                  Add to Pipeline
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
