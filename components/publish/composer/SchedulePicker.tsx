"use client";

import { AnimatePresence, motion } from "framer-motion";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { stepSwap } from "@/lib/motion";
import { useLanguage } from "@/contexts/LanguageContext";
import TimeGrid from "./TimeGrid";

interface SchedulePickerProps {
  step: "date" | "time";
  onStepChange: (step: "date" | "time") => void;
  onBack: () => void;

  monthLabel: string;
  weekdays: string[];
  /** Days of the displayed month, padded with `null` before the 1st. */
  calendarDays: (Date | null)[];
  onShiftMonth: (offset: 1 | -1) => void;

  isDateDisabled: (date: Date | null) => boolean;
  isDateToday: (date: Date | null) => boolean;
  isDateSelected: (date: Date | null) => boolean;
  todayAvailable: boolean;
  onPickDate: (date: Date) => void;

  selectedDateLabel: string;
  time: { hour: number; minute: number };
  isTimeDisabled: (hour: number, minute: number) => boolean;
  onPickTime: (hour: number, minute: number) => void;
}

const navClass =
  "no-min-size flex h-9 w-9 items-center justify-center rounded-lg text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900 dark:hover:bg-[#2A3040] dark:hover:text-white";

/** Date, then time. Replaces the settings column (desktop) or the sheet body. */
export default function SchedulePicker({
  step,
  onStepChange,
  onBack,
  monthLabel,
  weekdays,
  calendarDays,
  onShiftMonth,
  isDateDisabled,
  isDateToday,
  isDateSelected,
  todayAvailable,
  onPickDate,
  selectedDateLabel,
  time,
  isTimeDisabled,
  onPickTime,
}: SchedulePickerProps) {
  const { t } = useLanguage();

  const shortcuts = [
    { label: t.scheduler.todayShort, days: 0, requiresValid: true },
    { label: t.scheduler.tomorrow, days: 1, requiresValid: false },
    { label: t.scheduler.in3Days, days: 3, requiresValid: false },
    { label: t.scheduler.oneWeek, days: 7, requiresValid: false },
  ];

  return (
    <div>
      <div className="mb-4 flex items-center gap-2">
        <button type="button" onClick={onBack} aria-label={t.dashboard.back} className={`${navClass} -ml-2 shrink-0`}>
          <ChevronLeft aria-hidden className="h-5 w-5" />
        </button>
        <div className="min-w-0">
          <h3 className="text-[15px] font-semibold leading-tight tracking-tight text-gray-900 dark:text-white">
            {step === "date" ? t.scheduler.whenPublish : t.scheduler.chooseTime}
          </h3>
          <p className="mt-0.5 truncate text-xs text-text-muted">
            {step === "date" ? t.scheduler.chooseDate : selectedDateLabel}
          </p>
        </div>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {step === "date" ? (
          <motion.div key="schedule-date" {...stepSwap()}>
            <div className="mb-3 flex flex-wrap gap-1.5">
              {shortcuts.map(({ label, days, requiresValid }) => {
                const date = new Date();
                date.setDate(date.getDate() + days);
                date.setHours(0, 0, 0, 0);
                const selected = isDateSelected(date);
                const unavailable = requiresValid && !todayAvailable;
                return (
                  <button
                    key={days}
                    type="button"
                    onClick={() => {
                      if (!unavailable && !isDateDisabled(date)) onPickDate(date);
                    }}
                    disabled={unavailable}
                    className={`no-min-size min-h-[34px] flex-1 whitespace-nowrap rounded-full border px-2.5 text-[12px] font-medium transition-colors ${
                      unavailable
                        ? "cursor-not-allowed border-gray-200 text-text-muted opacity-40 dark:border-dark-border"
                        : selected
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-gray-200 text-gray-700 hover:border-primary/50 dark:border-dark-border dark:text-gray-200"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            <div className="rounded-2xl border border-gray-200 p-2.5 dark:border-dark-border">
              <div className="mb-1 flex items-center justify-between">
                <button type="button" onClick={() => onShiftMonth(-1)} className={navClass} aria-label="Previous month">
                  <ChevronLeft aria-hidden className="h-4 w-4" />
                </button>
                <span className="text-sm font-semibold tracking-tight text-gray-900 dark:text-white">{monthLabel}</span>
                <button type="button" onClick={() => onShiftMonth(1)} className={navClass} aria-label="Next month">
                  <ChevronRight aria-hidden className="h-4 w-4" />
                </button>
              </div>
              <div className="grid grid-cols-7">
                {weekdays.map((day) => (
                  <div key={day} className="py-1.5 text-center text-[10px] font-semibold uppercase tracking-wider text-text-muted">
                    {day}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-0.5">
                {calendarDays.map((date, index) => {
                  const selected = isDateSelected(date);
                  const today = isDateToday(date);
                  const disabled = isDateDisabled(date);
                  return (
                    <button
                      key={index}
                      type="button"
                      onClick={() => {
                        if (date && !disabled) onPickDate(date);
                      }}
                      disabled={disabled}
                      className={`no-min-size flex h-10 items-center justify-center rounded-[10px] text-[13px] tabular-nums transition-colors md:h-9
                        ${!date ? "invisible" : ""}
                        ${disabled ? "cursor-not-allowed text-gray-300 dark:text-gray-600" : "cursor-pointer"}
                        ${selected ? "bg-primary font-semibold text-white/100 shadow-sm" : ""}
                        ${today && !selected ? "font-semibold text-primary ring-1 ring-inset ring-primary" : ""}
                        ${!selected && !today && !disabled ? "font-medium text-gray-700 hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-[#2A3040]" : ""}
                      `}
                    >
                      {date?.getDate()}
                    </button>
                  );
                })}
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div key="schedule-time" {...stepSwap()}>
            <button
              type="button"
              onClick={() => onStepChange("date")}
              className="mb-3 inline-flex min-h-[36px] items-center gap-2 rounded-full border border-gray-200 px-3 text-xs font-medium text-gray-700 transition-colors hover:border-primary/50 dark:border-dark-border dark:text-gray-200"
            >
              <CalendarDays aria-hidden className="h-3.5 w-3.5 text-primary" />
              {t.ui.changeDate}
            </button>
            <TimeGrid value={time} isTimeDisabled={isTimeDisabled} onSelect={onPickTime} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
