"use client";

import { useEffect, useRef } from "react";
import { Sun, Sunrise, Sunset } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { formatTimeLocale } from "@/components/ui/IOSTimePicker";
import { triggerHaptic } from "@/hooks/ui/useHapticFeedback";

const RECOMMENDED = [
  { hour: 8, minute: 0, Icon: Sunrise },
  { hour: 12, minute: 0, Icon: Sun },
  { hour: 17, minute: 30, Icon: Sunset },
];

const ALL_TIMES = Array.from({ length: 48 }, (_, i) => ({
  hour: Math.floor(i / 2),
  minute: (i % 2) * 30,
}));

const labelClass = "mb-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-text-muted";

interface TimeGridProps {
  value: { hour: number; minute: number };
  isTimeDisabled: (hour: number, minute: number) => boolean;
  onSelect: (hour: number, minute: number) => void;
}

/** Every half hour at a glance: one tap picks the time. */
export default function TimeGrid({ value, isTimeDisabled, onSelect }: TimeGridProps) {
  const { t } = useLanguage();
  const format = (hour: number, minute: number) => formatTimeLocale(hour, minute, t.ui.timeLocale);
  const listRef = useRef<HTMLDivElement>(null);
  const currentRef = useRef<HTMLButtonElement>(null);

  // Open the list on the current value instead of midnight. Scrolls the list
  // only (scrollIntoView would also scroll the dialog around it).
  useEffect(() => {
    const list = listRef.current;
    const current = currentRef.current;
    if (!list || !current) return;
    list.scrollTop = current.offsetTop - list.clientHeight / 2 + current.offsetHeight / 2;
  }, []);

  const pick = (hour: number, minute: number) => {
    triggerHaptic("medium");
    onSelect(hour, minute);
  };

  return (
    <div>
      <p className={labelClass}>{t.scheduler.recommendedTimes}</p>
      <div className="grid grid-cols-3 gap-2">
        {RECOMMENDED.map(({ hour, minute, Icon }) => (
          <button
            key={`${hour}-${minute}`}
            type="button"
            onClick={() => pick(hour, minute)}
            disabled={isTimeDisabled(hour, minute)}
            className="flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-xl border border-primary/25 bg-primary/5 text-[13px] font-semibold tabular-nums text-gray-900 transition-colors hover:border-primary disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:border-primary/25 dark:text-white"
          >
            <Icon aria-hidden className="h-4 w-4 text-primary" />
            {format(hour, minute)}
          </button>
        ))}
      </div>

      <p className={`${labelClass} mt-4`}>{t.scheduler.allTimes}</p>
      <div
        ref={listRef}
        role="listbox"
        aria-label={t.scheduler.chooseTime}
        data-scrollable
        className="relative grid max-h-[232px] grid-cols-4 gap-1.5 overflow-y-auto overscroll-contain rounded-2xl border border-gray-200 p-2 dark:border-dark-border"
      >
        {ALL_TIMES.map(({ hour, minute }) => {
          const selected = value.hour === hour && value.minute === minute;
          const disabled = isTimeDisabled(hour, minute);
          return (
            <button
              key={`${hour}-${minute}`}
              ref={selected ? currentRef : undefined}
              type="button"
              role="option"
              aria-selected={selected}
              onClick={() => pick(hour, minute)}
              disabled={disabled}
              className={`no-min-size flex h-10 items-center justify-center rounded-[10px] text-[13px] tabular-nums transition-colors md:h-9 ${
                disabled
                  ? "cursor-not-allowed text-gray-300 dark:text-gray-600"
                  : selected
                    ? "bg-primary font-semibold text-white/100"
                    : "font-medium text-gray-700 hover:bg-primary/10 hover:text-primary dark:text-gray-200"
              }`}
            >
              {format(hour, minute)}
            </button>
          );
        })}
      </div>
    </div>
  );
}
