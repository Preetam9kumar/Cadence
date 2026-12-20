import { Application, Stage } from '../types/cadence';

export interface StageMeta {
  id: Stage;
  label: string;
  shortLabel: string;
  hex: string;
  badgeBg: string;
  badgeText: string;
  borderAccent: string;
  dotClass: string;
  description: string;
}

export const PIPELINE_STAGES: Stage[] = ['wishlist', 'applied', 'interviewing', 'offer'];

export const ALL_STAGES: Stage[] = ['wishlist', 'applied', 'interviewing', 'offer', 'closed'];

export const STAGE_META: Record<Stage, StageMeta> = {
  wishlist: {
    id: 'wishlist',
    label: 'Wishlist / Saved',
    shortLabel: 'Wishlist',
    hex: '#94A3B8',
    badgeBg: 'bg-slate-500/10 dark:bg-slate-400/10',
    badgeText: 'text-slate-600 dark:text-slate-300',
    borderAccent: 'border-slate-400/30',
    dotClass: 'bg-[#94A3B8]',
    description: 'Roles on your radar to tailor and target',
  },
  applied: {
    id: 'applied',
    label: 'Applied',
    shortLabel: 'Applied',
    hex: '#6366F1',
    badgeBg: 'bg-indigo-500/12 dark:bg-indigo-500/15',
    badgeText: 'text-indigo-600 dark:text-indigo-300',
    borderAccent: 'border-indigo-500/40',
    dotClass: 'bg-[#6366F1]',
    description: 'Submitted applications building momentum',
  },
  interviewing: {
    id: 'interviewing',
    label: 'Interviewing',
    shortLabel: 'Interviewing',
    hex: '#F59E0B',
    badgeBg: 'bg-amber-500/12 dark:bg-amber-500/15',
    badgeText: 'text-amber-600 dark:text-amber-300',
    borderAccent: 'border-amber-500/40',
    dotClass: 'bg-[#F59E0B]',
    description: 'Active loops, screens, and final rounds',
  },
  offer: {
    id: 'offer',
    label: 'Offer',
    shortLabel: 'Offer',
    hex: '#10B981',
    badgeBg: 'bg-emerald-500/12 dark:bg-emerald-500/15',
    badgeText: 'text-emerald-600 dark:text-emerald-300',
    borderAccent: 'border-emerald-500/40',
    dotClass: 'bg-[#10B981]',
    description: 'Offers in hand — celebrate and evaluate',
  },
  closed: {
    id: 'closed',
    label: 'Closed / Archived',
    shortLabel: 'Closed',
    hex: '#475569',
    badgeBg: 'bg-slate-500/10 dark:bg-slate-600/20',
    badgeText: 'text-slate-500 dark:text-slate-400',
    borderAccent: 'border-slate-600/30',
    dotClass: 'bg-[#475569]',
    description: 'Completed cycles and archived roles',
  },
};

export function toLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function daysAgoIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString();
}

export function daysFromNowIso(days: number, hour = 14): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, 0, 0, 0);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hh = String(hour).padStart(2, '0');
  return `${year}-${month}-${day}T${hh}:00`;
}

export function daysSince(isoDate: string): number {
  const then = new Date(isoDate).getTime();
  const now = Date.now();
  if (Number.isNaN(then)) return 0;
  return Math.max(0, Math.floor((now - then) / (1000 * 60 * 60 * 24)));
}

export interface FreshnessInfo {
  days: number;
  label: string;
  shortLabel: string;
  tier: 'fresh' | 'warming' | 'stale';
  dotClass: string;
  textClass: string;
  shouldPulse: boolean;
  suggestFollowUp: boolean;
}

export function getFreshnessInfo(isoDate: string, stage?: Stage): FreshnessInfo {
  const days = daysSince(isoDate);
  const isClosed = stage === 'closed';

  if (days < 5) {
    return {
      days,
      label: days === 0 ? 'Touched today' : `${days}d since touch`,
      shortLabel: days === 0 ? 'Today' : `${days}d`,
      tier: 'fresh',
      dotClass: 'bg-emerald-400',
      textClass: 'text-emerald-600 dark:text-emerald-400',
      shouldPulse: false,
      suggestFollowUp: false,
    };
  }

  if (days <= 14) {
    return {
      days,
      label: `${days}d since touch`,
      shortLabel: `${days}d`,
      tier: 'warming',
      dotClass: 'bg-amber-400',
      textClass: 'text-amber-600 dark:text-amber-400',
      shouldPulse: false,
      suggestFollowUp: days >= 12 && !isClosed && stage !== 'wishlist',
    };
  }

  return {
    days,
    label: isClosed ? `${days}d ago` : `${days}d — follow up`,
    shortLabel: `${days}d`,
    tier: 'stale',
    dotClass: isClosed ? 'bg-slate-500' : 'bg-rose-400',
    textClass: isClosed ? 'text-slate-500' : 'text-rose-500 dark:text-rose-400',
    shouldPulse: !isClosed && stage !== 'wishlist',
    suggestFollowUp: !isClosed && stage !== 'wishlist',
  };
}

export function formatShortDate(isoDate: string): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function formatInterviewDate(dateStr?: string): string {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  const hasTime = dateStr.includes('T');
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    ...(hasTime ? { hour: 'numeric', minute: '2-digit' } : {}),
  });
}

export function inferDomain(company: string): string {
  const cleaned = company.trim().toLowerCase();
  const known: Record<string, string> = {
    linear: 'linear.app',
    vercel: 'vercel.com',
    stripe: 'stripe.com',
    figma: 'figma.com',
    anthropic: 'anthropic.com',
    openai: 'openai.com',
    raycast: 'raycast.com',
    notion: 'notion.so',
    arc: 'thebrowser.company',
    'the browser company': 'thebrowser.company',
    supabase: 'supabase.com',
    loom: 'loom.com',
    ramp: 'ramp.com',
    mercury: 'mercury.com',
    retool: 'retool.com',
    cursor: 'cursor.com',
    perplexity: 'perplexity.ai',
    airbnb: 'airbnb.com',
    shopify: 'shopify.com',
    datadog: 'datadoghq.com',
    cloudflare: 'cloudflare.com',
    figma_inc: 'figma.com',
    google: 'google.com',
    meta: 'meta.com',
    apple: 'apple.com',
    netflix: 'netflix.com',
  };
  if (known[cleaned]) return known[cleaned];
  const slug = cleaned.replace(/[^a-z0-9]/g, '');
  return slug ? `${slug}.com` : 'example.com';
}

export function getWeeklyAppliedCount(apps: Application[]): number {
  const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  return apps.filter((app) => {
    const appliedEvent = app.stageHistory.find((entry) => entry.stage === 'applied');
    if (appliedEvent) {
      return new Date(appliedEvent.date).getTime() >= sevenDaysAgo;
    }
    if (app.stage === 'applied' || app.stage === 'interviewing' || app.stage === 'offer') {
      return new Date(app.createdAt).getTime() >= sevenDaysAgo;
    }
    return false;
  }).length;
}

export interface ConversionMetrics {
  appliedCount: number;
  interviewCount: number;
  offerCount: number;
  appliedToInterviewPct: number;
  interviewToOfferPct: number;
}

export function getConversionMetrics(apps: Application[]): ConversionMetrics {
  const hasReached = (app: Application, stages: Stage[]) =>
    stages.includes(app.stage) || app.stageHistory.some((h) => stages.includes(h.stage));

  const appliedCount = apps.filter((a) =>
    hasReached(a, ['applied', 'interviewing', 'offer'])
  ).length;
  const interviewCount = apps.filter((a) => hasReached(a, ['interviewing', 'offer'])).length;
  const offerCount = apps.filter((a) => hasReached(a, ['offer'])).length;

  const appliedToInterviewPct =
    appliedCount > 0 ? Math.round((interviewCount / appliedCount) * 100) : 0;
  const interviewToOfferPct =
    interviewCount > 0 ? Math.round((offerCount / interviewCount) * 100) : 0;

  return {
    appliedCount,
    interviewCount,
    offerCount,
    appliedToInterviewPct,
    interviewToOfferPct,
  };
}

export function generateFollowUpEmail(
  app: Application,
  userName: string
): { subject: string; body: string } {
  const days = daysSince(app.lastTouchedAt);
  const greetingName = app.contactName?.trim() || `${app.company} Hiring Team`;
  const signer = userName.trim() || 'Alex';
  const elapsedPhrase =
    days === 0
      ? 'recently'
      : days === 1
        ? 'yesterday'
        : `${days} days ago`;

  if (app.stage === 'interviewing') {
    return {
      subject: `Following up: ${app.role} at ${app.company}`,
      body: `Hi ${greetingName},

I hope your week is going well! I wanted to follow up regarding the ${app.role} interview process following our conversation ${elapsedPhrase}.

I remain very excited about what the team at ${app.company} is building and would love to know if there are any updates on next steps or anything additional I can share from my side.

Thank you again for your time and consideration.

Best regards,
${signer}`,
    };
  }

  if (app.stage === 'offer') {
    return {
      subject: `${app.role} Offer — Thank You & Next Steps`,
      body: `Hi ${greetingName},

Thank you again for extending the offer for the ${app.role} role at ${app.company}. I'm thrilled about the opportunity to join the team.

I'm reviewing the details carefully and wanted to check in on a quick question regarding the timeline and onboarding details. Would you have 15 minutes to connect this week?

Warm regards,
${signer}`,
    };
  }

  return {
    subject: `Application follow-up: ${app.role} at ${app.company}`,
    body: `Hi ${greetingName},

I hope you're having a great week. I submitted my application for the ${app.role} position at ${app.company} ${elapsedPhrase} and wanted to briefly reiterate my enthusiasm for the role.

With my background shipping high-craft user experiences and collaborating closely across product and engineering, I'd be thrilled to contribute to ${app.company}'s roadmap. Please let me know if there is any extra context or portfolio work I can pass along.

Thanks so much for your time!

Best,
${signer}`,
  };
}

export function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `app_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}
