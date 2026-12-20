import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Archive, ChevronDown, Plus } from 'lucide-react';
import { Application, Stage } from '../types/cadence';
import { PIPELINE_STAGES, STAGE_META } from '../utils/helpers';
import { ApplicationCard } from './ApplicationCard';

interface KanbanBoardProps {
  applications: Application[];
  pulsingCardId: string | null;
  pulseTone: 'indigo' | 'amber' | 'emerald' | null;
  interviewPromptCardId: string | null;
  onSelectCard: (app: Application) => void;
  onMoveStage: (id: string, stage: Stage) => void;
  onToggleNextAction: (id: string) => void;
  onSetInterviewDate: (id: string, date: string) => void;
  onDismissInterviewPrompt: (id: string) => void;
  onQuickAddInStage: (stage: Stage) => void;
}

interface ActiveDragState {
  app: Application;
  startX: number;
  startY: number;
  x: number;
  y: number;
  offsetX: number;
  offsetY: number;
  width: number;
  isDragging: boolean;
  hoveredStage: Stage | null;
}

export const KanbanBoard: React.FC<KanbanBoardProps> = ({
  applications,
  pulsingCardId,
  pulseTone,
  interviewPromptCardId,
  onSelectCard,
  onMoveStage,
  onToggleNextAction,
  onSetInterviewDate,
  onDismissInterviewPrompt,
  onQuickAddInStage,
}) => {
  const [closedExpanded, setClosedExpanded] = useState(false);
  const [mobileStage, setMobileStage] = useState<Stage>('applied');
  const [dragState, setDragState] = useState<ActiveDragState | null>(null);
  const dragRef = useRef<ActiveDragState | null>(null);

  const grouped: Record<Stage, Application[]> = {
    wishlist: [],
    applied: [],
    interviewing: [],
    offer: [],
    closed: [],
  };

  for (const app of applications) {
    grouped[app.stage].push(app);
  }

  const detectDropStage = (clientX: number, clientY: number): Stage | null => {
    const els = document.elementsFromPoint(clientX, clientY);
    for (const el of els) {
      const dropEl = (el as HTMLElement).closest?.('[data-stage-dropzone]');
      if (dropEl) {
        const s = dropEl.getAttribute('data-stage-dropzone') as Stage | null;
        if (s) return s;
      }
    }
    return null;
  };

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      const curr = dragRef.current;
      if (!curr) return;

      const dist = Math.hypot(e.clientX - curr.startX, e.clientY - curr.startY);
      const nowDragging = curr.isDragging || dist > 6;

      if (!nowDragging) return;

      const hoveredStage = detectDropStage(e.clientX, e.clientY);
      const next: ActiveDragState = {
        ...curr,
        x: e.clientX,
        y: e.clientY,
        isDragging: true,
        hoveredStage,
      };
      dragRef.current = next;
      setDragState(next);
    };

    const handlePointerUp = (e: PointerEvent) => {
      const curr = dragRef.current;
      if (!curr) return;

      if (curr.isDragging) {
        const dropStage = detectDropStage(e.clientX, e.clientY);
        if (dropStage && dropStage !== curr.app.stage) {
          onMoveStage(curr.app.id, dropStage);
        }
      }

      dragRef.current = null;
      setDragState(null);
      document.body.style.removeProperty('user-select');
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [onMoveStage]);

  const handlePointerDragStart = (
    e: React.PointerEvent<HTMLElement>,
    app: Application,
    cardEl: HTMLElement
  ) => {
    const rect = cardEl.getBoundingClientRect();
    const initial: ActiveDragState = {
      app,
      startX: e.clientX,
      startY: e.clientY,
      x: e.clientX,
      y: e.clientY,
      offsetX: e.clientX - rect.left,
      offsetY: e.clientY - rect.top,
      width: rect.width,
      isDragging: false,
      hoveredStage: null,
    };
    dragRef.current = initial;
    document.body.style.userSelect = 'none';
  };

  const renderColumn = (stage: Stage) => {
    const meta = STAGE_META[stage];
    const items = grouped[stage];
    const isDropHovered =
      dragState?.isDragging &&
      dragState.hoveredStage === stage &&
      dragState.app.stage !== stage;

    return (
      <section
        key={stage}
        data-stage-dropzone={stage}
        aria-label={`${meta.label} column`}
        className={`flex flex-col rounded-2xl border transition-all min-h-[260px] lg:min-h-[540px] ${
          isDropHovered
            ? 'bg-indigo-500/[0.06] dark:bg-white/[0.05] border-indigo-500/50 ring-2 ring-indigo-500/25'
            : 'bg-slate-100/60 dark:bg-[#12151A]/85 border-slate-200/80 dark:border-white/[0.06]'
        }`}
      >
        {/* Column Header */}
        <div className="flex items-center justify-between px-3.5 py-3 border-b border-slate-200/70 dark:border-white/[0.06]">
          <div className="flex items-center gap-2">
            <span
              className={`w-2.5 h-2.5 rounded-full ${meta.dotClass}`}
              aria-hidden="true"
            />
            <h2 className="text-xs font-semibold tracking-wide text-slate-800 dark:text-slate-100">
              {meta.shortLabel}
            </h2>
            <span className="font-mono text-[11px] px-1.5 py-0.5 rounded-md bg-white/80 dark:bg-white/[0.06] text-slate-600 dark:text-slate-400">
              {items.length}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onQuickAddInStage(stage)}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-white dark:hover:bg-white/[0.08] transition-colors"
            aria-label={`Add application to ${meta.shortLabel}`}
            title={`Quick add to ${meta.shortLabel}`}
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Cards List */}
        <div className="flex-1 p-2.5 space-y-2.5 overflow-y-auto cadence-scroll">
          {items.length === 0 ? (
            <div className="h-32 rounded-xl border border-dashed border-slate-300/80 dark:border-white/[0.08] flex flex-col items-center justify-center text-center px-4">
              <p className="text-xs text-slate-400 dark:text-slate-500">
                {isDropHovered ? `Drop to move to ${meta.shortLabel}` : 'No roles here yet'}
              </p>
              {!isDropHovered && (
                <button
                  type="button"
                  onClick={() => onQuickAddInStage(stage)}
                  className="mt-1.5 text-[11px] font-medium text-indigo-500 hover:text-indigo-400"
                >
                  + Add role
                </button>
              )}
            </div>
          ) : (
            items.map((app) => (
              <ApplicationCard
                key={app.id}
                app={app}
                isDragging={dragState?.isDragging && dragState.app.id === app.id}
                pulseTone={pulsingCardId === app.id ? pulseTone : null}
                showInterviewPrompt={interviewPromptCardId === app.id}
                onSelect={onSelectCard}
                onToggleNextAction={onToggleNextAction}
                onSetInterviewDate={onSetInterviewDate}
                onDismissInterviewPrompt={onDismissInterviewPrompt}
                onMoveStage={onMoveStage}
                onPointerDragStart={handlePointerDragStart}
              />
            ))
          )}
        </div>
      </section>
    );
  };

  const closedApps = grouped.closed;
  const isClosedDropHovered =
    dragState?.isDragging &&
    dragState.hoveredStage === 'closed' &&
    dragState.app.stage !== 'closed';

  return (
    <div className="space-y-5">
      {/* Mobile Stage Tabs (< lg) */}
      <div className="lg:hidden space-y-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 cadence-scroll">
          {([...PIPELINE_STAGES, 'closed'] as Stage[]).map((s) => {
            const meta = STAGE_META[s];
            const active = mobileStage === s;
            return (
              <button
                key={s}
                type="button"
                onClick={() => setMobileStage(s)}
                className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                  active
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 border-transparent'
                    : 'bg-white/80 dark:bg-[#16191E] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/[0.07]'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${meta.dotClass}`} />
                <span>{meta.shortLabel}</span>
                <span className="font-mono text-[10px] opacity-75">
                  {grouped[s].length}
                </span>
              </button>
            );
          })}
        </div>
        {renderColumn(mobileStage)}
      </div>

      {/* Desktop 4-Column Kanban (>= lg) */}
      <div className="hidden lg:grid grid-cols-4 gap-4 items-stretch">
        {PIPELINE_STAGES.map((stage) => renderColumn(stage))}
      </div>

      {/* Collapsible Closed / Archived Drawer (Desktop) */}
      <div
        data-stage-dropzone="closed"
        className={`hidden lg:block rounded-2xl border transition-all ${
          isClosedDropHovered
            ? 'bg-slate-500/15 border-slate-400/50 ring-2 ring-slate-400/25'
            : 'bg-slate-100/50 dark:bg-[#111419]/80 border-slate-200/80 dark:border-white/[0.06]'
        }`}
      >
        <button
          type="button"
          onClick={() => setClosedExpanded((v) => !v)}
          aria-expanded={closedExpanded}
          className="w-full flex items-center justify-between px-4 py-3 text-left"
        >
          <div className="flex items-center gap-2.5">
            <Archive className="w-4 h-4 text-[#475569]" />
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Closed / Archived
            </span>
            <span className="font-mono text-[11px] px-1.5 py-0.5 rounded-md bg-slate-200/70 dark:bg-white/[0.06] text-slate-500 dark:text-slate-400">
              {closedApps.length}
            </span>
            <span className="text-[11px] text-slate-400 dark:text-slate-500">
              {isClosedDropHovered
                ? 'Drop here to archive quietly'
                : 'Kept out of sight until needed — drag here to archive'}
            </span>
          </div>
          <ChevronDown
            className={`w-4 h-4 text-slate-400 transition-transform ${
              closedExpanded ? 'rotate-180' : ''
            }`}
          />
        </button>

        <AnimatePresence initial={false}>
          {closedExpanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <div className="px-4 pb-4 pt-1 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3 border-t border-slate-200/60 dark:border-white/[0.05]">
                {closedApps.length === 0 ? (
                  <p className="col-span-full py-4 text-center text-xs text-slate-400 dark:text-slate-500">
                    No closed or archived applications.
                  </p>
                ) : (
                  closedApps.map((app) => (
                    <ApplicationCard
                      key={app.id}
                      app={app}
                      isDragging={dragState?.isDragging && dragState.app.id === app.id}
                      onSelect={onSelectCard}
                      onToggleNextAction={onToggleNextAction}
                      onSetInterviewDate={onSetInterviewDate}
                      onDismissInterviewPrompt={onDismissInterviewPrompt}
                      onMoveStage={onMoveStage}
                      onPointerDragStart={handlePointerDragStart}
                    />
                  ))
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Floating Tactile Drag Overlay (rotate(2deg)) */}
      {dragState?.isDragging &&
        createPortal(
          <div
            className="fixed top-0 left-0 z-50 pointer-events-none"
            style={{
              width: dragState.width,
              transform: `translate3d(${dragState.x - dragState.offsetX}px, ${
                dragState.y - dragState.offsetY
              }px, 0)`,
            }}
          >
            <ApplicationCard
              app={dragState.app}
              isOverlay
              onSelect={() => {}}
              onToggleNextAction={() => {}}
              onSetInterviewDate={() => {}}
              onDismissInterviewPrompt={() => {}}
              onMoveStage={() => {}}
            />
          </div>,
          document.body
        )}
    </div>
  );
};
