"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Check } from "lucide-react";
import type { PanelRow } from "./OnboardingProfilePanel";

const smoothEase = [0.22, 1, 0.36, 1] as const;

/** Time between two checklist steps, and how long the last one stays on screen. */
const STEP_MS = 750;
const REDIRECT_AFTER_MS = STEP_MS * 3 + 900;

interface OnboardingRecapProps {
  userName: string;
  rows: PanelRow[];
  title: string;
  subtitle: string;
  checklist: [string, string, string];
  redirecting: string;
  onRedirect: () => void;
}

/**
 * Final screen: the finished profile, then a short "preparing your space"
 * checklist, then the redirect (to /app or the plan picker).
 */
export default function OnboardingRecap({
  userName,
  rows,
  title,
  subtitle,
  checklist,
  redirecting,
  onRedirect,
}: OnboardingRecapProps) {
  const reduced = useReducedMotion();
  const [done, setDone] = useState(0);

  // The parent re-renders while the profile refreshes: keep the latest
  // callback in a ref so those renders do not restart the redirect timer.
  const redirectRef = useRef(onRedirect);
  redirectRef.current = onRedirect;

  useEffect(() => {
    const timers = [1, 2, 3].map((n) => setTimeout(() => setDone(n), STEP_MS * n));
    const redirect = setTimeout(() => redirectRef.current(), REDIRECT_AFTER_MS);
    return () => {
      timers.forEach(clearTimeout);
      clearTimeout(redirect);
    };
  }, []);

  const initials =
    userName
      .split(" ")
      .map((w) => w[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) || "?";

  return (
    <div className="flex min-h-full w-full flex-col items-center justify-center px-4 py-8 sm:px-6">
      <div className="w-full max-w-[460px]">
        <div className="text-center">
          <motion.div
            initial={reduced ? false : { scale: 0.4, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 220, damping: 16 }}
            className="relative mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 ring-1 ring-emerald-200"
          >
            {!reduced && (
              <motion.span
                aria-hidden
                initial={{ scale: 1, opacity: 0.5 }}
                animate={{ scale: 1.7, opacity: 0 }}
                transition={{ duration: 1.2, delay: 0.2, ease: "easeOut" }}
                className="absolute inset-0 rounded-full bg-emerald-300"
              />
            )}
            <svg className="relative h-8 w-8 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <motion.path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2.8}
                d="M5 13l4 4L19 7"
                initial={reduced ? false : { pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.5, delay: 0.25, ease: "easeOut" }}
              />
            </svg>
          </motion.div>
          <motion.h1
            initial={reduced ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1, ease: smoothEase }}
            className="text-balance text-[26px] font-bold tracking-[-0.02em] text-gray-900 sm:text-[30px]"
          >
            {title}
          </motion.h1>
          <motion.p
            initial={reduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.25 }}
            className="mt-1.5 text-[14.5px] text-gray-500"
          >
            {subtitle}
          </motion.p>
        </div>

        {/* Profile card */}
        <motion.div
          initial={reduced ? false : { opacity: 0, y: 24, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.6, delay: 0.2, ease: smoothEase }}
          className="mt-7 rounded-3xl border border-gray-200/80 bg-white p-5 shadow-[0_24px_60px_-30px_rgba(15,17,21,0.3)]"
        >
          <div className="flex items-center gap-3 border-b border-gray-100 pb-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#F8935D] to-[#F76B54] text-sm font-bold !text-white">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-semibold text-gray-900">{userName}</p>
              <p className="truncate text-[12.5px] text-gray-500">
                {[rows[0]?.value, rows[2]?.value].filter(Boolean).join(" · ")}
              </p>
            </div>
          </div>
          <dl className="mt-4 grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2">
            {rows.slice(2).map((row, i) => {
              const Icon = row.step.icon;
              return (
                <motion.div
                  key={row.id}
                  initial={reduced ? false : { opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.35, delay: 0.35 + i * 0.05, ease: smoothEase }}
                  className="flex items-start gap-2.5"
                >
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Icon aria-hidden className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0">
                    <dt className="text-[10.5px] font-semibold uppercase leading-none tracking-wider text-gray-400">
                      {row.label}
                    </dt>
                    <dd className="mt-1 text-[13px] font-medium leading-snug text-gray-900 [overflow-wrap:anywhere]">
                      {row.value}
                    </dd>
                  </div>
                </motion.div>
              );
            })}
          </dl>
        </motion.div>

        {/* Preparation checklist */}
        <ul className="mt-6 space-y-2.5" aria-live="polite">
          {checklist.map((label, i) => {
            const isDone = done > i;
            const isActive = done === i;
            return (
              <li
                key={label}
                className={`flex items-center gap-3 text-[14px] transition-opacity duration-300 ${
                  isDone || isActive ? "opacity-100" : "opacity-40"
                }`}
              >
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full transition-colors duration-300 ${
                    isDone ? "bg-emerald-500 !text-white" : "bg-gray-100 text-gray-400"
                  }`}
                >
                  {isDone ? (
                    <Check aria-hidden className="h-3.5 w-3.5" strokeWidth={3} />
                  ) : isActive ? (
                    <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-gray-300 border-t-primary" />
                  ) : null}
                </span>
                <span className={isDone ? "font-medium text-gray-900" : "text-gray-500"}>{label}</span>
              </li>
            );
          })}
        </ul>
        <p className="mt-5 text-center text-[12.5px] text-gray-400">{redirecting}</p>
      </div>
    </div>
  );
}
