import React, { useEffect, useState } from 'react';

interface CompanyLogoProps {
  company: string;
  domain: string;
  size?: 'sm' | 'md' | 'lg';
}

const PALETTES = [
  'from-indigo-500/25 to-violet-500/25 text-indigo-300 border-indigo-400/25',
  'from-amber-500/25 to-orange-500/25 text-amber-300 border-amber-400/25',
  'from-emerald-500/25 to-teal-500/25 text-emerald-300 border-emerald-400/25',
  'from-sky-500/25 to-cyan-500/25 text-sky-300 border-sky-400/25',
  'from-rose-500/25 to-pink-500/25 text-rose-300 border-rose-400/25',
];

function getInitials(company: string): string {
  const words = company.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

function getPalette(company: string): string {
  let hash = 0;
  for (let i = 0; i < company.length; i++) {
    hash = company.charCodeAt(i) + ((hash << 5) - hash);
  }
  return PALETTES[Math.abs(hash) % PALETTES.length];
}

export const CompanyLogo: React.FC<CompanyLogoProps> = ({
  company,
  domain,
  size = 'md',
}) => {
  const [sourceIndex, setSourceIndex] = useState(0);

  const cleanDomain = domain.replace(/^https?:\/\//, '').split('/')[0].trim();

  useEffect(() => {
    setSourceIndex(0);
  }, [cleanDomain, company]);

  const sizeClasses =
    size === 'sm'
      ? 'w-7 h-7 rounded-lg text-[11px]'
      : size === 'lg'
        ? 'w-12 h-12 rounded-xl text-base'
        : 'w-9 h-9 rounded-lg text-xs';

  const sources = cleanDomain
    ? [
        `https://www.google.com/s2/favicons?domain=${encodeURIComponent(cleanDomain)}&sz=128`,
        `https://icons.duckduckgo.com/ip3/${encodeURIComponent(cleanDomain)}.ico`,
      ]
    : [];

  if (sourceIndex >= sources.length || !cleanDomain) {
    return (
      <div
        className={`${sizeClasses} shrink-0 flex items-center justify-center font-mono font-semibold bg-gradient-to-br ${getPalette(
          company
        )} border select-none`}
        aria-hidden="true"
      >
        {getInitials(company)}
      </div>
    );
  }

  return (
    <div
      className={`${sizeClasses} shrink-0 overflow-hidden bg-white dark:bg-[#1E2229] border border-slate-200 dark:border-white/[0.08] flex items-center justify-center p-1`}
    >
      <img
        src={sources[sourceIndex]}
        alt={`${company} logo`}
        className="w-full h-full object-contain rounded-[4px]"
        loading="lazy"
        onError={() => setSourceIndex((prev) => prev + 1)}
      />
    </div>
  );
};
