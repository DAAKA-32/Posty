"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Check } from "lucide-react";
import { OPTION_ICONS, OTHER_ICON, type StepConfig, type StepOption } from "./flow";

const smoothEase = [0.22, 1, 0.36, 1] as const;

interface OnboardingStepBodyProps {
  step: StepConfig;
  options: StepOption[];
  /** string for select/input steps, string[] for multi-select */
  value: string | string[];
  otherLabel: string;
  otherText: string;
  inputPlaceholder: string;
  otherPlaceholder: string;
  onSelect: (value: string) => void;
  onToggle: (value: string) => void;
  onOtherText: (text: string) => void;
}

/** The answer area of one step: a text field or a grid of option cards. */
export default function OnboardingStepBody({
  step,
  options,
  value,
  otherLabel,
  otherText,
  inputPlaceholder,
  otherPlaceholder,
  onSelect,
  onToggle,
  onOtherText,
}: OnboardingStepBodyProps) {
  const reduced = useReducedMotion();

  if (step.type === "input") {
    const RoleIcon = step.icon;
    return (
      <div className="relative">
        <RoleIcon
          aria-hidden
          className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400"
        />
        <input
          type="text"
          value={value as string}
          onChange={(e) => onSelect(e.target.value)}
          placeholder={inputPlaceholder}
          maxLength={80}
          autoComplete="organization-title"
          enterKeyHint="next"
          aria-label={inputPlaceholder}
          // Mobile keyboards would otherwise scroll the field under the sticky bar
          autoFocus
          className="w-full rounded-2xl border border-gray-200 bg-white py-4 pl-12 pr-4 text-[16px] text-gray-900 shadow-sm transition-[border-color,box-shadow] duration-200 placeholder:text-gray-400 hover:border-gray-300 focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/15"
        />
      </div>
    );
  }

  const multi = step.type === "multi-select";
  const selected: string[] = multi ? (value as string[]) || [] : value ? [value as string] : [];
  const otherSelected = multi && selected.includes(otherLabel);

  return (
    <div>
      <div
        role={multi ? "group" : "radiogroup"}
        className="grid grid-cols-1 gap-2.5 sm:grid-cols-2"
      >
        {options.map((option, i) => {
          const isSelected = selected.includes(option.label);
          const Icon = option.isOther ? OTHER_ICON : OPTION_ICONS[option.key] ?? step.icon;
          return (
            <motion.button
              key={option.key}
              type="button"
              role={multi ? "checkbox" : "radio"}
              aria-checked={isSelected}
              initial={reduced ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: Math.min(i, 8) * 0.035, ease: smoothEase }}
              whileTap={reduced ? undefined : { scale: 0.98 }}
              onClick={() => (multi ? onToggle(option.label) : onSelect(option.label))}
              className={`group flex min-h-[60px] w-full items-center gap-3 rounded-2xl border px-3.5 py-2.5 text-left transition-[border-color,background-color,box-shadow] duration-200 focus-visible:rounded-2xl ${
                isSelected
                  ? "border-primary bg-primary/[0.06] shadow-[0_8px_22px_-14px_rgba(248,147,93,0.9)] ring-1 ring-primary/40"
                  : "border-gray-200 bg-white hover:border-primary/40 hover:bg-primary/[0.04]"
              }`}
            >
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors duration-200 ${
                  isSelected
                    ? "bg-primary !text-white"
                    : "bg-gray-100 text-gray-500 group-hover:bg-primary/10 group-hover:text-primary"
                }`}
              >
                <Icon aria-hidden className="h-[18px] w-[18px]" />
              </span>
              <span
                className={`min-w-0 flex-1 text-[14px] font-medium leading-snug ${
                  isSelected ? "text-gray-900" : "text-gray-700"
                }`}
              >
                {option.label}
              </span>
              <span
                aria-hidden
                className={`flex h-5 w-5 shrink-0 items-center justify-center border-2 transition-colors duration-200 ${
                  multi ? "rounded-md" : "rounded-full"
                } ${isSelected ? "border-primary bg-primary" : "border-gray-300 bg-white"}`}
              >
                {isSelected && (
                  <motion.span
                    initial={reduced ? false : { scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 380, damping: 20 }}
                    className="flex"
                  >
                    <Check className="h-3 w-3 !text-white" strokeWidth={3.5} />
                  </motion.span>
                )}
              </span>
            </motion.button>
          );
        })}
      </div>

      {otherSelected && (
        <motion.div
          initial={reduced ? false : { opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: smoothEase }}
          className="mt-3"
        >
          <input
            type="text"
            value={otherText}
            onChange={(e) => onOtherText(e.target.value)}
            placeholder={otherPlaceholder}
            aria-label={otherPlaceholder}
            maxLength={80}
            enterKeyHint="next"
            autoFocus
            className="w-full rounded-2xl border border-primary/40 bg-white px-4 py-3.5 text-[16px] text-gray-900 placeholder:text-gray-400 focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/15"
          />
        </motion.div>
      )}
    </div>
  );
}
