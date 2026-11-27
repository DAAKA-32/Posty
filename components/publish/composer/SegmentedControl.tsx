"use client";

import { ReactNode } from "react";

interface SegmentedControlProps<T extends string> {
  /** Accessible name of the group. */
  label: string;
  value: T;
  options: { id: T; label: string; icon?: ReactNode }[];
  onChange: (value: T) => void;
}

/** Equal-width segmented choice with a sliding thumb. */
export default function SegmentedControl<T extends string>({
  label,
  value,
  options,
  onChange,
}: SegmentedControlProps<T>) {
  const index = Math.max(0, options.findIndex((o) => o.id === value));

  return (
    <div role="radiogroup" aria-label={label} className="relative flex rounded-xl bg-gray-100 p-1 dark:bg-[#0F1115]">
      <span
        aria-hidden
        className="absolute inset-y-1 left-1 rounded-[9px] bg-white shadow-[0_1px_2px_rgba(15,17,21,0.08),0_3px_10px_-3px_rgba(15,17,21,0.14)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none dark:bg-[#2A3040]"
        style={{
          width: `calc((100% - 8px) / ${options.length})`,
          transform: `translateX(${index * 100}%)`,
        }}
      />
      {options.map((option) => {
        const selected = option.id === value;
        return (
          <button
            key={option.id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(option.id)}
            className={`no-min-size relative z-10 flex min-h-[40px] min-w-0 flex-1 items-center justify-center gap-1.5 rounded-[9px] px-2 py-1.5 text-center text-[13px] font-medium leading-tight transition-colors md:min-h-[36px] ${
              selected ? "text-gray-900 dark:text-white" : "text-gray-500 hover:text-gray-800 dark:hover:text-gray-200"
            }`}
          >
            {option.icon && (
              <span aria-hidden className={`shrink-0 ${selected ? "text-primary" : ""}`}>
                {option.icon}
              </span>
            )}
            <span>{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
