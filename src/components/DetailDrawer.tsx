import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Calendar,
  Check,
  Copy,
  ExternalLink,
  Mail,
  MapPin,
  Sparkles,
  Star,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { Application, Stage, WorkMode } from '../types/cadence';
import {
  ALL_STAGES,
  formatShortDate,
  generateFollowUpEmail,
  getFreshnessInfo,
  PIPELINE_STAGES,
  STAGE_META,
} from '../utils/helpers';
import { CompanyLogo } from './CompanyLogo';

interface DetailDrawerProps {
  application: Application | null;
  userName: string;
  onClose: () => void;
  onUpdate: (id: string, patch: Partial<Application>, touch?: boolean) => void;
  onMoveStage: (id: string, stage: Stage) => void;
  onToggleNextAction: (id: string) => void;
  onDelete: (id: string) => void;
}

export const DetailDrawer: React.FC<DetailDrawerProps> = ({
  application,
  userName,
  onClose,
  onUpdate,
  onMoveStage,
  onToggleNextAction,
  onDelete,
}) => {
  const [showEmailPreview, setShowEmailPreview] = useState(false);
  const [copied, setCopied] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setShowEmailPreview(false);
    setCopied(false);
    setConfirmDelete(false);
  }, [application?.id]);

  useEffect(() => {
    if (!application) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [application, onClose]);

  const generatedEmail = useMemo(() => {
    if (!application) return null;
    return generateFollowUpEmail(application, userName);
  }, [application, userName]);

  const handleCopyEmail = async () => {
    if (!generatedEmail) return;
    const fullText = `Subject: ${generatedEmail.subject}\n\n${generatedEmail.body}`;
    try {
      await navigator.clipboard.writeText(fullText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback
      const textarea = document.createElement('textarea');
      textarea.value = fullText;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

  const insertNoteTemplate = (snippet: string) => {
    if (!application) return;
    const next = application.notes.trim()
      ? `${application.notes.trimEnd()}\n\n${snippet}`
      : snippet;
    onUpdate(application.id, { notes: next });
  };

  return (
    <AnimatePresence>
      {application && (
        <div
          className="fixed inset-0 z-50 flex justify-end overscroll-contain"
          role="dialog"
          aria-modal="true"
          aria-labelledby="drawer-role-title"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/55 dark:bg-black/65 backdrop-blur-[2px]"
          />

          {/* Slide-over Panel */}
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 34 }}
            className="relative z-10 w-full max-w-xl h-full bg-white dark:bg-[#13161B] border-l border-slate-200 dark:border-white/[0.08] shadow-2xl flex flex-col"
          >
            {/* Top Header */}
            <div className="px-5 py-4 border-b border-slate-200/80 dark:border-white/[0.07] flex items-start justify-between gap-3">
              <div className="flex items-start gap-3.5 min-w-0">
                <CompanyLogo
                  company={application.company}
                  domain={application.domain}
                  size="lg"
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {application.company}
                    </span>
                    {application.jobUrl && (
                      <a
                        href={application.jobUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] text-indigo-500 hover:text-indigo-400"
                      >
                        <span>Posting</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                  <input
                    id="drawer-role-title"
                    value={application.role}
                    onChange={(e) =>
                      onUpdate(application.id, { role: e.target.value })
                    }
                    aria-label="Role title"
                    className="mt-0.5 w-full bg-transparent text-base sm:text-lg font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500/40 rounded px-1 -mx-1"
                  />
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-white/[0.05] px-2 py-0.5 rounded-md">
                      {application.salaryRange}
                    </span>
                    <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
                      <MapPin className="w-3 h-3" />
                      {application.location}
                    </span>
                    <span className="font-mono text-[11px] text-slate-400">
                      · {getFreshnessInfo(application.lastTouchedAt, application.stage).label}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {!confirmDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="p-2 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                    aria-label="Delete application"
                    title="Delete application"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      onDelete(application.id);
                      onClose();
                    }}
                    className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white"
                  >
                    Confirm Delete
                  </button>
                )}

                <button
                  type="button"
                  onClick={onClose}
                  className="p-2 rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors"
                  aria-label="Close detail drawer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto cadence-scroll p-5 space-y-6">
              {/* Stage & Excitement Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                    Current Stage
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {ALL_STAGES.map((s) => {
                      const meta = STAGE_META[s];
                      const active = application.stage === s;
                      return (
                        <button
                          key={s}
                          type="button"
                          onClick={() => onMoveStage(application.id, s)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border transition-all ${
                            active
                              ? `${meta.badgeBg} ${meta.badgeText} ${meta.borderAccent}`
                              : 'bg-slate-50 dark:bg-[#181C22] text-slate-500 dark:text-slate-400 border-slate-200/80 dark:border-white/[0.07] hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${meta.dotClass}`} />
                          <span>{meta.shortLabel}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Excitement Meter */}
                <div>
                  <span className="block text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                    Excitement Meter
                  </span>
                  <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-[#181C22] border border-slate-200/80 dark:border-white/[0.07]">
                    {([1, 2, 3, 4, 5] as const).map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() =>
                          onUpdate(application.id, { excitement: star }, false)
                        }
                        className="p-0.5 transition-transform hover:scale-110"
                        aria-label={`Rate excitement ${star} out of 5`}
                      >
                        <Star
                          className={`w-4 h-4 ${
                            star <= application.excitement
                              ? 'text-amber-400 fill-amber-400'
                              : 'text-slate-300 dark:text-slate-600'
                          }`}
                        />
                      </button>
                    ))}
                    <span className="ml-1.5 font-mono text-xs text-slate-500 dark:text-slate-400">
                      {application.excitement}/5
                    </span>
                  </div>
                </div>
              </div>

              {/* Status Stepper Timeline */}
              <section className="p-4 rounded-2xl bg-slate-50/80 dark:bg-[#16191E] border border-slate-200/80 dark:border-white/[0.07]">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Momentum Timeline
                  </h3>
                  {application.stage === 'closed' && (
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-500/15 text-slate-500 dark:text-slate-400">
                      Archived{' '}
                      {formatShortDate(
                        application.stageHistory.find((h) => h.stage === 'closed')
                          ?.date || application.lastTouchedAt
                      )}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-4 gap-2">
                  {PIPELINE_STAGES.map((stage, idx) => {
                    const meta = STAGE_META[stage];
                    const entry = application.stageHistory.find(
                      (h) => h.stage === stage
                    );
                    const currentIdx = PIPELINE_STAGES.indexOf(application.stage);
                    const reached =
                      Boolean(entry) ||
                      (currentIdx >= 0 && idx <= currentIdx);
                    const isCurrent = application.stage === stage;

                    return (
                      <button
                        key={stage}
                        type="button"
                        onClick={() => onMoveStage(application.id, stage)}
                        className="group text-left focus:outline-none"
                      >
                        <div className="flex items-center gap-1.5 mb-1.5">
                          <span
                            className={`w-2.5 h-2.5 rounded-full transition-transform group-hover:scale-125 ${
                              reached
                                ? meta.dotClass
                                : 'bg-slate-300 dark:bg-slate-700'
                            } ${isCurrent ? 'ring-4 ring-indigo-500/20' : ''}`}
                          />
                          <div
                            className={`h-0.5 flex-1 rounded-full ${
                              reached
                                ? 'bg-slate-400/50 dark:bg-white/20'
                                : 'bg-slate-200 dark:bg-white/[0.06]'
                            }`}
                          />
                        </div>
                        <div
                          className={`text-xs font-medium ${
                            isCurrent
                              ? 'text-slate-900 dark:text-white font-semibold'
                              : reached
                                ? 'text-slate-700 dark:text-slate-300'
                                : 'text-slate-400 dark:text-slate-500'
                          }`}
                        >
                          {meta.shortLabel}
                        </div>
                        <div className="font-mono text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">
                          {entry ? formatShortDate(entry.date) : '—'}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Editable Role Details & Interview Date */}
              <section className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Salary Range
                  </label>
                  <input
                    value={application.salaryRange}
                    onChange={(e) =>
                      onUpdate(application.id, { salaryRange: e.target.value }, false)
                    }
                    className="w-full px-3 py-2 rounded-xl text-xs font-mono bg-slate-50 dark:bg-[#16191E] border border-slate-200 dark:border-white/[0.07] text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Location & Mode
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      value={application.location}
                      onChange={(e) =>
                        onUpdate(application.id, { location: e.target.value }, false)
                      }
                      className="flex-1 min-w-0 px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-[#16191E] border border-slate-200 dark:border-white/[0.07] text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                    />
                    <select
                      value={application.workMode}
                      onChange={(e) =>
                        onUpdate(
                          application.id,
                          { workMode: e.target.value as WorkMode },
                          false
                        )
                      }
                      aria-label="Work mode"
                      className="px-2 py-2 rounded-xl text-xs bg-slate-50 dark:bg-[#16191E] border border-slate-200 dark:border-white/[0.07] text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                    >
                      <option value="Remote">Remote</option>
                      <option value="Hybrid">Hybrid</option>
                      <option value="On-site">On-site</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-amber-500" />
                      Interview Date
                    </span>
                  </label>
                  <input
                    type="datetime-local"
                    value={application.interviewDate || ''}
                    onChange={(e) =>
                      onUpdate(application.id, { interviewDate: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl text-xs font-mono bg-slate-50 dark:bg-[#16191E] border border-slate-200 dark:border-white/[0.07] text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    <span className="inline-flex items-center gap-1">
                      <User className="w-3 h-3 text-indigo-400" />
                      Recruiter / Contact
                    </span>
                  </label>
                  <input
                    value={application.contactName || ''}
                    onChange={(e) =>
                      onUpdate(application.id, { contactName: e.target.value }, false)
                    }
                    placeholder="e.g. Maya Lin"
                    className="w-full px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-[#16191E] border border-slate-200 dark:border-white/[0.07] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </section>

              {/* Next Micro-Action */}
              <section>
                <label className="block text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                  Next Micro-Action
                </label>
                <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-50 dark:bg-[#16191E] border border-slate-200/80 dark:border-white/[0.07]">
                  <button
                    type="button"
                    onClick={() => onToggleNextAction(application.id)}
                    aria-pressed={application.nextAction.completed}
                    className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                      application.nextAction.completed
                        ? 'bg-emerald-500 border-emerald-500 text-white'
                        : 'border-slate-300 dark:border-white/20 bg-white dark:bg-[#0D0F12]'
                    }`}
                  >
                    {application.nextAction.completed && (
                      <Check className="w-3 h-3 stroke-[3]" />
                    )}
                  </button>
                  <input
                    value={application.nextAction.text}
                    onChange={(e) =>
                      onUpdate(
                        application.id,
                        {
                          nextAction: {
                            ...application.nextAction,
                            text: e.target.value,
                          },
                        },
                        false
                      )
                    }
                    aria-label="Next micro-action text"
                    className={`flex-1 bg-transparent text-sm focus:outline-none ${
                      application.nextAction.completed
                        ? 'line-through text-slate-400 dark:text-slate-500'
                        : 'text-slate-900 dark:text-white'
                    }`}
                  />
                </div>
              </section>

              {/* Follow-Up Email Generator */}
              <section className="p-4 rounded-2xl bg-indigo-500/[0.06] dark:bg-indigo-500/[0.07] border border-indigo-500/25 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-indigo-500" />
                      Follow-Up Email Generator
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Tailored to {application.company}, your stage, and days elapsed
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowEmailPreview((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-indigo-500 hover:bg-indigo-400 text-white shadow-sm transition-colors"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>
                      {showEmailPreview ? 'Hide Template' : 'Generate Follow-Up'}
                    </span>
                  </button>
                </div>

                {showEmailPreview && generatedEmail && (
                  <div className="space-y-2.5 pt-2 border-t border-indigo-500/20">
                    <div className="p-3 rounded-xl bg-white dark:bg-[#0D0F12] border border-slate-200 dark:border-white/[0.08] space-y-2">
                      <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                        <span className="font-semibold text-slate-700 dark:text-slate-200">
                          Subject:
                        </span>{' '}
                        {generatedEmail.subject}
                      </div>
                      <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                        {generatedEmail.body}
                      </pre>
                    </div>
                    <div className="flex items-center justify-end gap-2">
                      {application.contactEmail && (
                        <a
                          href={`mailto:${encodeURIComponent(
                            application.contactEmail
                          )}?subject=${encodeURIComponent(
                            generatedEmail.subject
                          )}&body=${encodeURIComponent(generatedEmail.body)}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-[#16191E] border border-slate-200 dark:border-white/[0.08] text-slate-700 dark:text-slate-200 hover:border-indigo-400"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>Open in Mail</span>
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={handleCopyEmail}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90 transition-opacity"
                      >
                        {copied ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-400 dark:text-emerald-600" />
                            <span>Copied!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy Email</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </section>

              {/* Prep & Notes Scratchpad */}
              <section className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor="drawer-notes"
                    className="text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400"
                  >
                    Prep & Notes Scratchpad
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        insertNoteTemplate('### Company Research\n- Core product:\n- Recent launch:')
                      }
                      className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-slate-300 hover:text-indigo-500"
                    >
                      + Research
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        insertNoteTemplate('### Questions to Ask\n- How does the team measure success in 90 days?')
                      }
                      className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-slate-300 hover:text-indigo-500"
                    >
                      + Questions
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        insertNoteTemplate('### Comp & Equity\n- Target base:\n- Equity / benefits:')
                      }
                      className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-slate-300 hover:text-indigo-500"
                    >
                      + Comp
                    </button>
                  </div>
                </div>
                <textarea
                  id="drawer-notes"
                  rows={8}
                  value={application.notes}
                  onChange={(e) =>
                    onUpdate(application.id, { notes: e.target.value })
                  }
                  placeholder="Write interview prep, markdown bullets, referral context, or salary notes... (auto-saved)"
                  className="w-full p-3.5 rounded-2xl text-xs sm:text-sm font-mono leading-relaxed bg-slate-50 dark:bg-[#0D0F12] border border-slate-200 dark:border-white/[0.08] text-slate-800 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 resize-y"
                />
              </section>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
};
