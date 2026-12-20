import React, { useState } from 'react';
import { ArrowUpDown, Calendar, Check, MapPin, Star } from 'lucide-react';
import { Application, Stage } from '../types/cadence';
import {
  ALL_STAGES,
  formatInterviewDate,
  getFreshnessInfo,
  STAGE_META,
} from '../utils/helpers';
import { CompanyLogo } from './CompanyLogo';

interface ListViewProps {
  applications: Application[];
  onSelectCard: (app: Application) => void;
  onMoveStage: (id: string, stage: Stage) => void;
  onToggleNextAction: (id: string) => void;
}

type SortField = 'lastTouchedAt' | 'excitement' | 'stage' | 'company';

const STAGE_ORDER: Record<Stage, number> = {
  offer: 0,
  interviewing: 1,
  applied: 2,
  wishlist: 3,
  closed: 4,
};

export const ListView: React.FC<ListViewProps> = ({
  applications,
  onSelectCard,
  onMoveStage,
  onToggleNextAction,
}) => {
  const [sortField, setSortField] = useState<SortField>('stage');
  const [sortAsc, setSortAsc] = useState(true);

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc((prev) => !prev);
    } else {
      setSortField(field);
      setSortAsc(field === 'stage' || field === 'company');
    }
  };

  const sorted = [...applications].sort((a, b) => {
    let cmp = 0;
    if (sortField === 'stage') {
      cmp = STAGE_ORDER[a.stage] - STAGE_ORDER[b.stage];
    } else if (sortField === 'excitement') {
      cmp = a.excitement - b.excitement;
    } else if (sortField === 'company') {
      cmp = a.company.localeCompare(b.company);
    } else {
      cmp =
        new Date(a.lastTouchedAt).getTime() - new Date(b.lastTouchedAt).getTime();
    }
    return sortAsc ? cmp : -cmp;
  });

  return (
    <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.07] bg-white/90 dark:bg-[#16191E] overflow-hidden shadow-card-light dark:shadow-card-dark">
      <div className="overflow-x-auto cadence-scroll">
        <table className="w-full text-left border-collapse min-w-[780px]">
          <thead>
            <tr className="border-b border-slate-200/80 dark:border-white/[0.07] text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-[#12151A]">
              <th className="py-3 px-4">
                <button
                  type="button"
                  onClick={() => toggleSort('company')}
                  className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white"
                >
                  <span>Company & Role</span>
                  <ArrowUpDown className="w-3 h-3" />
                </button>
              </th>
              <th className="py-3 px-3">
                <button
                  type="button"
                  onClick={() => toggleSort('stage')}
                  className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white"
                >
                  <span>Stage</span>
                  <ArrowUpDown className="w-3 h-3" />
                </button>
              </th>
              <th className="py-3 px-3">Comp & Location</th>
              <th className="py-3 px-3">Next Action</th>
              <th className="py-3 px-3">
                <button
                  type="button"
                  onClick={() => toggleSort('excitement')}
                  className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white"
                >
                  <span>Conviction</span>
                  <ArrowUpDown className="w-3 h-3" />
                </button>
              </th>
              <th className="py-3 px-4 text-right">
                <button
                  type="button"
                  onClick={() => toggleSort('lastTouchedAt')}
                  className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white"
                >
                  <span>Freshness</span>
                  <ArrowUpDown className="w-3 h-3" />
                </button>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200/60 dark:divide-white/[0.05]">
            {sorted.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="py-12 text-center text-sm text-slate-400 dark:text-slate-500"
                >
                  No applications match your current search or filter.
                </td>
              </tr>
            ) : (
              sorted.map((app) => {
                const meta = STAGE_META[app.stage];
                const freshness = getFreshnessInfo(app.lastTouchedAt, app.stage);
                const isClosed = app.stage === 'closed';

                return (
                  <tr
                    key={app.id}
                    onClick={() => onSelectCard(app)}
                    className={`group cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-white/[0.03] ${
                      isClosed ? 'opacity-65' : ''
                    }`}
                  >
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <CompanyLogo company={app.company} domain={app.domain} size="sm" />
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                            {app.role}
                          </div>
                          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                            <span>{app.company}</span>
                            {app.interviewDate && app.stage === 'interviewing' && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-mono text-amber-600 dark:text-amber-300">
                                <Calendar className="w-3 h-3" />
                                {formatInterviewDate(app.interviewDate)}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-3" onClick={(e) => e.stopPropagation()}>
                      <select
                        value={app.stage}
                        aria-label={`Stage for ${app.company}`}
                        onChange={(e) => onMoveStage(app.id, e.target.value as Stage)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-medium border border-transparent focus:outline-none focus:border-indigo-500 cursor-pointer ${meta.badgeBg} ${meta.badgeText}`}
                      >
                        {ALL_STAGES.map((s) => (
                          <option
                            key={s}
                            value={s}
                            className="bg-white dark:bg-[#16191E] text-slate-900 dark:text-white"
                          >
                            {STAGE_META[s].shortLabel}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td className="py-3 px-3">
                      <div className="font-mono text-xs text-slate-800 dark:text-slate-200">
                        {app.salaryRange}
                      </div>
                      <div className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                        <MapPin className="w-3 h-3" />
                        <span>{app.location}</span>
                      </div>
                    </td>

                    <td className="py-3 px-3" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => onToggleNextAction(app.id)}
                        className="inline-flex items-center gap-2 text-left max-w-[230px]"
                      >
                        <span
                          className={`w-4 h-4 rounded-[5px] border flex items-center justify-center shrink-0 transition-colors ${
                            app.nextAction.completed
                              ? 'bg-emerald-500 border-emerald-500 text-white'
                              : 'border-slate-300 dark:border-white/20 bg-slate-50 dark:bg-[#0D0F12]'
                          }`}
                        >
                          {app.nextAction.completed && (
                            <Check className="w-2.5 h-2.5 stroke-[3]" />
                          )}
                        </span>
                        <span
                          className={`text-xs truncate ${
                            app.nextAction.completed
                              ? 'line-through text-slate-400 dark:text-slate-500'
                              : 'text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {app.nextAction.text}
                        </span>
                      </button>
                    </td>

                    <td className="py-3 px-3">
                      <div className="inline-flex items-center gap-0.5">
                        {([1, 2, 3, 4, 5] as const).map((n) => (
                          <Star
                            key={n}
                            className={`w-3.5 h-3.5 ${
                              n <= app.excitement
                                ? 'text-amber-400 fill-amber-400'
                                : 'text-slate-300 dark:text-slate-700'
                            }`}
                          />
                        ))}
                      </div>
                    </td>

                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-slate-100 dark:bg-white/[0.04]">
                        <span className="relative flex h-2 w-2">
                          {freshness.shouldPulse && (
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
                          )}
                          <span
                            className={`relative inline-flex rounded-full h-2 w-2 ${freshness.dotClass}`}
                          />
                        </span>
                        <span className={`font-mono text-[11px] ${freshness.textClass}`}>
                          {freshness.label}
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
