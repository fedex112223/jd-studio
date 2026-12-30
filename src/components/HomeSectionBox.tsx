import React from 'react';
import { ChevronDown } from 'lucide-react';

interface HomeSectionBoxProps {
  id?: string;
  testId?: string;
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
  badgeText?: string;
  expanded: boolean;
  collapsible?: boolean;
  onToggle?: () => void;
  children: React.ReactNode;
}

export const HomeSectionBox: React.FC<HomeSectionBoxProps> = ({
  id,
  testId,
  icon,
  title,
  subtitle,
  badgeText,
  expanded,
  collapsible = true,
  onToggle,
  children,
}) => {
  return (
    <section
      id={id}
      data-testid={testId}
      className="bg-neutral-900/75 border border-neutral-800/90 rounded-2xl overflow-hidden shadow-lg shadow-black/20"
    >
      {collapsible ? (
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={expanded}
          data-testid={testId ? `${testId}-toggle` : undefined}
          className="w-full px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-neutral-800/50 transition-colors"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-neutral-800 border border-neutral-700/80 flex items-center justify-center shrink-0">
              {icon}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm sm:text-base font-semibold text-neutral-100 leading-tight truncate">
                  {title}
                </h2>
                {badgeText && (
                  <span className="px-2 py-0.5 rounded-full bg-neutral-800 border border-neutral-700 text-[10px] font-semibold text-neutral-300 whitespace-nowrap tabular-nums">
                    {badgeText}
                  </span>
                )}
              </div>
              {subtitle && (
                <p className="text-[11px] sm:text-xs text-neutral-400 truncate mt-0.5">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <span
            className="w-8 h-8 rounded-xl bg-neutral-800/80 border border-neutral-700/70 flex items-center justify-center shrink-0 text-neutral-300"
            aria-hidden="true"
          >
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-200 ${
                expanded ? 'rotate-180' : ''
              }`}
            />
          </span>
        </button>
      ) : (
        <div className="w-full px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 border-b border-neutral-800/80">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-neutral-800 border border-neutral-700/80 flex items-center justify-center shrink-0">
              {icon}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm sm:text-base font-semibold text-neutral-100 leading-tight truncate">
                  {title}
                </h2>
                {badgeText && (
                  <span className="px-2 py-0.5 rounded-full bg-neutral-800 border border-neutral-700 text-[10px] font-semibold text-neutral-300 whitespace-nowrap tabular-nums">
                    {badgeText}
                  </span>
                )}
              </div>
              {subtitle && (
                <p className="text-[11px] sm:text-xs text-neutral-400 truncate mt-0.5">
                  {subtitle}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {expanded && (
        <div
          className={`px-3.5 sm:px-5 pb-4 sm:pb-5 ${
            collapsible ? 'pt-3 border-t border-neutral-800/70' : 'pt-4'
          }`}
        >
          {children}
        </div>
      )}
    </section>
  );
};
