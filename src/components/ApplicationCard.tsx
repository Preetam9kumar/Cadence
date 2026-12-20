import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Calendar,
  Check,
  ChevronRight,
  GripVertical,
  MapPin,
  Star,
} from 'lucide-react';
import { Application, Stage } from '../types/cadence';
import {
  ALL_STAGES,
  formatInterviewDate,
  getFreshnessInfo,
  STAGE_META,
} from '../utils/helpers';
import { CompanyLogo } from './CompanyLogo';

interface ApplicationCardProps {
  app: Application;
  isDragging?: boolean;
  isOverlay?: boolean;
  pulseTone?: 'indigo' | 'amber' | 'emerald' | null;
  showInterviewPrompt?: boolean;
  onSelect: (app: Application) => void;
  onToggleNextAction: (id: string) => void;
  onSetInterviewDate: (id: string, date: string) => void;
  onDismissInterviewPrompt: (id: string) => void;
  onMoveStage: (id: string, stage: Stage) => void;
  onPointerDragStart?: (
    e: React.PointerEvent<HTMLElement>,
    app: Application,
    cardEl: HTMLElement
  ) => void;
}

export const ApplicationCard: React.FC<ApplicationCardProps> = ({
  app,
  isDragging = false,
  isOverlay = false,
  pulseTone = null,
  showInterviewPrompt = false,
  onSelect,
  onToggleNextAction,
  onSetInterviewDate,
  onDismissInterviewPrompt,
  onMoveStage,
  onPointerDragStart,
}) => {
  const [draftInterviewDate, setDraftInterviewDate] = useState(
    app.interviewDate || ''
  );
  const [stageMenuOpen, setStageMenuOpen] = useState(false);

  const freshness = getFreshnessInfo(app.lastTouchedAt, app.stage);
  const isClosed = app.stage === 'closed';

  const pulseClass =
    pulseTone === 'indigo'
      ? 'shadow-indigo-glow ring-1 ring-indigo-500/50'
      : pulseTone === 'amber'
        ? 'shadow-amber-glow ring-1 ring-amber-500/50'
        : pulseTone === 'emerald'
          ? 'shadow-emerald-glow ring-1 ring-emerald-500/60'
          : '';

  const handleCardPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isOverlay || !onPointerDragStart) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const target = e.target as HTMLElement;
    if (target.closest('[data-no-drag="true"]')) return;
    // On touch devices, require dragging via the grip handle so scrolling works naturally
    if (e.pointerType === 'touch' && !target.closest('[data-drag-handle="true"]')) {
      return;
    }
    onPointerDragStart(e, app, e.currentTarget);
  };

  return (
    <motion.div
      layout={!isOverlay}
      initial={false}
      animate={
        isOverlay
          ? { rotate: 2, scale: 1.03 }
          : pulseTone
            ? { scale: [1, 1.025, 1] }
            : { rotate: 0, scale: 1 }
      }
      transition={{ type: 'spring', stiffness: 420, damping: 28 }}
      onPointerDown={handleCardPointerDown}
      onClick={(e) => {
        if (isOverlay || isDragging) return;
        const target = e.target as HTMLElement;
        if (target.closest('[data-no-drag="true"]')) return;
        onSelect(app);
      }}
      className={`group relative rounded-xl p-3.5 transition-shadow select-none ${
        isClosed
          ? 'bg-slate-100/70 dark:bg-[#13161B]/80 opacity-75 hover:opacity-100 border border-slate-200/70 dark:border-white/[0.05]'
          : 'bg-white dark:bg-[#16191E] border border-slate-200/90 dark:border-white/[0.07] hover:border-slate-300 dark:hover:border-white/[0.15] shadow-card-light dark:shadow-card-dark'
      } ${
        isOverlay
          ? 'shadow-2xl ring-2 ring-indigo-500/40 cursor-grabbing'
          : isDragging
            ? 'opacity-30 scale-[0.98]'
            : 'cursor-grab active:cursor-grabbing'
      } ${pulseClass}`}
    >
      {/* Top Row: Logo + Company + Freshness Dot */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <CompanyLogo company={app.company} domain={app.domain} size="md" />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                {app.company}
              </span>
              {app.excitement >= 4 && !isClosed && (
                <span
                  className="inline-flex items-center gap-0.5 text-[10px] font-mono text-amber-500"
                  title={`Excitement: ${app.excitement}/5`}
                >
                  <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" />
                  {app.excitement}
                </span>
              )}
            </div>
            <h3
              className={`text-sm font-semibold leading-snug truncate ${
                isClosed
                  ? 'text-slate-600 dark:text-slate-400'
                  : 'text-slate-900 dark:text-slate-100'
              }`}
            >
              {app.role}
            </h3>
          </div>
        </div>

        {/* Right: Freshness Indicator + Drag Handle / Quick Move */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div
            className="inline-flex items-center gap-1.5 px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-white/[0.04]"
            title={freshness.label}
          >
            <span className="relative flex h-2 w-2">
              {freshness.shouldPulse && (
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
              )}
              <span
                className={`relative inline-flex rounded-full h-2 w-2 ${freshness.dotClass}`}
              />
            </span>
            <span className={`font-mono text-[10px] font-medium ${freshness.textClass}`}>
              {freshness.shortLabel}
            </span>
          </div>

          {!isOverlay && (
            <div className="relative" data-no-drag="true">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setStageMenuOpen((v) => !v);
                }}
                className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] opacity-70 sm:opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
                aria-label={`Move ${app.company} to another stage`}
                title="Move stage"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>

              {stageMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-20"
                    onClick={(e) => {
                      e.stopPropagation();
                      setStageMenuOpen(false);
                    }}
                  />
                  <div
                    className="absolute right-0 top-7 z-30 w-40 rounded-xl bg-white dark:bg-[#1C2026] border border-slate-200 dark:border-white/[0.1] shadow-xl py-1"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <p className="px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider text-slate-400">
                      Move to
                    </p>
                    {ALL_STAGES.map((s) => {
                      const meta = STAGE_META[s];
                      const active = app.stage === s;
                      return (
                        <button
                          key={s}
                          type="button"
                          disabled={active}
                          onClick={() => {
                            onMoveStage(app.id, s);
                            setStageMenuOpen(false);
                          }}
                          className={`w-full flex items-center gap-2 px-2.5 py-1.5 text-xs text-left transition-colors ${
                            active
                              ? 'text-slate-400 cursor-default bg-slate-50 dark:bg-white/[0.03]'
                              : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.06]'
                          }`}
                        >
                          <span className={`w-2 h-2 rounded-full ${meta.dotClass}`} />
                          <span className="flex-1">{meta.shortLabel}</span>
                          {active && <Check className="w-3 h-3" />}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          )}

          {!isOverlay && (
            <span
              data-drag-handle="true"
              className="sm:hidden p-1 text-slate-400 touch-none cursor-grab"
              aria-hidden="true"
            >
              <GripVertical className="w-3.5 h-3.5" />
            </span>
          )}
        </div>
      </div>

      {/* Meta Pills: Salary & Location */}
      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-mono font-medium bg-slate-100 dark:bg-white/[0.05] text-slate-700 dark:text-slate-300 border border-slate-200/60 dark:border-white/[0.05]">
          {app.salaryRange}
        </span>
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] bg-slate-100 dark:bg-white/[0.05] text-slate-600 dark:text-slate-400 border border-slate-200/60 dark:border-white/[0.05]">
          <MapPin className="w-2.5 h-2.5 shrink-0" />
          <span className="truncate max-w-[130px]">{app.location}</span>
        </span>
        {app.interviewDate && app.stage === 'interviewing' && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-mono bg-amber-500/12 text-amber-700 dark:text-amber-300 border border-amber-500/25">
            <Calendar className="w-2.5 h-2.5 shrink-0" />
            <span>{formatInterviewDate(app.interviewDate)}</span>
          </span>
        )}
      </div>

      {/* Follow-up nudge pill if > 14 days */}
      {freshness.suggestFollowUp && (
        <div className="mt-2 flex items-center justify-between px-2 py-1 rounded-lg bg-rose-500/10 border border-rose-500/20 text-[11px] text-rose-600 dark:text-rose-300">
          <span>Quiet for {freshness.days} days — nudge?</span>
          <span className="font-mono text-[10px] underline">Open drawer</span>
        </div>
      )}

      {/* Inline Interview Date Prompt (triggered on drag to Interviewing) */}
      {showInterviewPrompt && !isOverlay && (
        <div
          data-no-drag="true"
          onClick={(e) => e.stopPropagation()}
          className="mt-2.5 p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 space-y-2"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-300 flex items-center gap-1">
              <Calendar className="w-3 h-3" />
              Add Interview Date
            </span>
            <button
              type="button"
              onClick={() => onDismissInterviewPrompt(app.id)}
              className="text-[10px] text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
            >
              Skip
            </button>
          </div>
          <div className="flex items-center gap-1.5">
            <input
              type="datetime-local"
              value={draftInterviewDate}
              onChange={(e) => setDraftInterviewDate(e.target.value)}
              aria-label="Interview date and time"
              className="flex-1 min-w-0 px-2 py-1 rounded-md text-[11px] font-mono bg-white dark:bg-[#0D0F12] border border-amber-500/35 text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
            />
            <button
              type="button"
              disabled={!draftInterviewDate}
              onClick={() => onSetInterviewDate(app.id, draftInterviewDate)}
              className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 transition-colors"
            >
              Save
            </button>
          </div>
        </div>
      )}

      {/* 1-Click Next Action Checkbox */}
      <div
        data-no-drag="true"
        onClick={(e) => e.stopPropagation()}
        className="mt-3 pt-2.5 border-t border-slate-200/70 dark:border-white/[0.06]"
      >
        <button
          type="button"
          onClick={() => onToggleNextAction(app.id)}
          className="w-full flex items-start gap-2 text-left group/check"
          aria-pressed={app.nextAction.completed}
        >
          <span
            className={`mt-0.5 w-4 h-4 rounded-[5px] border flex items-center justify-center shrink-0 transition-all ${
              app.nextAction.completed
                ? 'bg-emerald-500 border-emerald-500 text-white scale-95'
                : 'border-slate-300 dark:border-white/20 group-hover/check:border-indigo-400 bg-slate-50 dark:bg-[#0D0F12]'
            }`}
          >
            {app.nextAction.completed && <Check className="w-2.5 h-2.5 stroke-[3]" />}
          </span>
          <span
            className={`text-xs leading-snug transition-colors ${
              app.nextAction.completed
                ? 'line-through text-slate-400 dark:text-slate-500'
                : 'text-slate-600 dark:text-slate-300 group-hover/check:text-slate-900 dark:group-hover/check:text-white'
            }`}
          >
            {app.nextAction.text}
          </span>
        </button>
      </div>
    </motion.div>
  );
};
