"use client";

import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Check } from "lucide-react";
import type { StepConfig } from "./flow";

const smoothEase = [0.22, 1, 0.36, 1] as const;

export interface PanelRow {
  id: string;
  label: string;
  value: string;
  step: StepConfig;
}

interface OnboardingProfilePanelProps {
  userName: string;
  rows: PanelRow[];
  currentStep: number;
  /** Highest step index the user is allowed to jump back to */
  maxReachedStep: number;
  onJump: (index: number) => void;
  greeting: string;
  timeEstimate: string;
  previewTitle: string;
  previewEmpty: string;
}

/**
 * Desktop-only side panel. Shows the profile Posty is building, live: every
 * answer lands on its row as soon as it is chosen, and completed rows are
 * shortcuts back to their step.
 */
export default function OnboardingProfilePanel({
  userName,
  rows,
  currentStep,
  maxReachedStep,
  onJump,
  greeting,
  timeEstimate,
  previewTitle,
  previewEmpty,
}: OnboardingProfilePanelProps) {
  const reduced = useReducedMotion();
  const initials =
    userName
      .split(" ")
      .map((w) => w[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) || "?";
  const subtitle = [rows[0]?.value, rows[2]?.value].filter(Boolean).join(" · ");
  const filled = rows.filter((r) => r.value).length;

  return (
    <aside className="relative hidden w-[44%] max-w-[600px] shrink-0 flex-col justify-center overflow-hidden px-10 lg:flex xl:px-16">
      <div className="absolute left-8 top-7 xl:left-12">
        <Link href="/" className="inline-flex items-center gap-3" aria-label="Posty">
          <Image
            src="/logo.png"
            alt=""
            width={44}
            height={44}
            className="h-11 w-11 rounded-2xl shadow-[0_14px_32px_-12px_rgba(248,147,93,0.8)] ring-1 ring-white/70"
          />
          <span translate="no" className="notranslate text-silver-solid text-[24px] font-bold leading-none tracking-[-0.03em]">
            Posty
          </span>
        </Link>
      </div>

      <motion.div
        initial={reduced ? false : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.05, ease: smoothEase }}
        className="mx-auto w-full max-w-[440px]"
      >
        <h2 className="text-balance text-[30px] font-bold leading-[1.15] tracking-[-0.03em] text-gray-900 xl:text-[36px]">
          {greeting}
        </h2>
        <p className="mt-2.5 text-[15px] text-gray-600">{timeEstimate}</p>

        {/* Live profile card */}
        <div className="mt-8 rounded-3xl border border-white/80 bg-white/70 p-5 shadow-[0_24px_60px_-28px_rgba(15,17,21,0.3)] backdrop-blur-[10px]">
          <div className="flex items-center gap-3 border-b border-gray-200/70 pb-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#F8935D] to-[#F76B54] text-[15px] font-bold !text-white shadow-sm">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-semibold text-gray-900">{userName}</p>
              <p className="truncate text-[12.5px] text-gray-500">{subtitle || previewTitle}</p>
            </div>
            <span className="shrink-0 rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold tabular-nums text-gray-600 ring-1 ring-gray-200">
              {filled}/{rows.length}
            </span>
          </div>

          <ol className="mt-3 space-y-0.5">
            {rows.map((row, i) => {
              const done = !!row.value && i !== currentStep;
              const active = i === currentStep;
              const reachable = i <= maxReachedStep && !active;
              const Icon = row.step.icon;
              return (
                <li key={row.id}>
                  <button
                    type="button"
                    disabled={!reachable}
                    onClick={() => onJump(i)}
                    aria-current={active ? "step" : undefined}
                    className={`flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors duration-200 ${
                      active ? "bg-primary/[0.08]" : reachable ? "hover:bg-gray-900/[0.04]" : ""
                    } ${reachable ? "cursor-pointer" : "cursor-default"}`}
                  >
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors duration-300 ${
                        done
                          ? "bg-gradient-to-br from-[#F8935D] to-[#F76B54] !text-white"
                          : active
                            ? "bg-white text-primary ring-2 ring-primary"
                            : "bg-gray-100 text-gray-400"
                      }`}
                    >
                      {done ? <Check aria-hidden className="h-4 w-4" strokeWidth={3} /> : <Icon aria-hidden className="h-4 w-4" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[10.5px] font-semibold uppercase leading-none tracking-wider text-gray-400">
                        {row.label}
                      </span>
                      <span className="mt-1 block min-h-[18px]">
                        <AnimatePresence mode="wait" initial={false}>
                          <motion.span
                            key={row.value || "empty"}
                            initial={reduced ? false : { opacity: 0, y: 4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.2 }}
                            className={`block truncate text-[13.5px] leading-tight ${
                              row.value ? "font-medium text-gray-900" : "text-gray-300"
                            }`}
                          >
                            {row.value || previewEmpty}
                          </motion.span>
                        </AnimatePresence>
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      </motion.div>
    </aside>
  );
}
