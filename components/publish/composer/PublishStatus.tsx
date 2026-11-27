"use client";

/**
 * The screens that follow the composer: confirmation, progress, success and
 * error. Presentation only — publishing logic stays in the modal.
 */

import { ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, ArrowUpRight, Check, Clock, Send, X } from "lucide-react";
import Button from "@/components/ui/Button";
import { useLanguage } from "@/contexts/LanguageContext";
import type { PlatformOption } from "@/components/publish/platforms-config";

function PlatformChips({ platforms }: { platforms: PlatformOption[] }) {
  return (
    <span className="flex flex-wrap items-center justify-center gap-1.5">
      {platforms.map((p) => (
        <span
          key={p.id}
          className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 py-1 pl-2 pr-2.5 text-[13px] font-medium text-gray-800 dark:border-dark-border dark:text-gray-100"
        >
          <span className={`flex [&>svg]:h-3.5 [&>svg]:w-3.5 ${p.color}`}>{p.icon}</span>
          {p.name}
        </span>
      ))}
    </span>
  );
}

export function ConfirmView({
  isSchedule,
  platforms,
  scheduleLabel,
  timezone,
  details,
  excerpt,
  warning,
}: {
  isSchedule: boolean;
  platforms: PlatformOption[];
  scheduleLabel: string;
  timezone: string;
  /** Short facts about the publication: audience, author, media. */
  details: { icon: ReactNode; label: string }[];
  excerpt: string;
  /** Something that will not be published as the user might expect. */
  warning?: string;
}) {
  const { t } = useLanguage();
  return (
    <div className="text-center">
      <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-warm-orange to-warm-coral text-white/100 shadow-[0_12px_28px_-12px_rgba(248,147,93,0.9)]">
        {isSchedule ? <Clock aria-hidden className="h-6 w-6" /> : <Send aria-hidden className="h-6 w-6" />}
      </span>
      <h3 className="text-xl font-semibold tracking-tight text-gray-900 dark:text-white">
        {isSchedule ? t.ui.confirmScheduling : t.ui.confirmPublish}
      </h3>

      {isSchedule ? (
        <>
          <p className="mt-1.5 text-sm text-text-secondary">{t.publish.confirmScheduleDesc}</p>
          <p className="mt-2 text-base font-semibold text-primary">{scheduleLabel}</p>
          <p className="mt-0.5 text-xs text-text-muted">{timezone}</p>
        </>
      ) : (
        <p className="mt-1.5 text-sm text-text-secondary">{t.publish.confirmPublishDesc}</p>
      )}

      <div className="mt-3">
        <PlatformChips platforms={platforms} />
      </div>

      <div className="mt-5 rounded-2xl border border-gray-200 text-left dark:border-dark-border">
        <p className="line-clamp-3 whitespace-pre-line px-4 py-3 text-[13px] leading-relaxed text-gray-600 dark:text-gray-300">
          {excerpt}
        </p>
        {details.length > 0 && (
          <ul className="flex flex-wrap gap-x-4 gap-y-1.5 border-t border-gray-100 px-4 py-2.5 dark:border-dark-border">
            {details.map((d) => (
              <li key={d.label} className="flex items-center gap-1.5 text-xs font-medium text-gray-600 dark:text-gray-300">
                <span aria-hidden className="text-primary">{d.icon}</span>
                {d.label}
              </li>
            ))}
          </ul>
        )}
      </div>

      {warning && (
        <p
          role="alert"
          className="mt-3 flex items-start gap-2 rounded-xl border border-warning/30 bg-warning/10 px-3.5 py-2.5 text-left text-[13px] font-medium leading-snug text-amber-800 dark:text-amber-300"
        >
          <AlertCircle aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
          {warning}
        </p>
      )}
    </div>
  );
}

const RADIUS = 44;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function PublishingView({
  progress,
  message,
  platforms,
}: {
  progress: number;
  message: ReactNode;
  platforms: PlatformOption[];
}) {
  return (
    <div className="py-8 text-center" aria-live="polite">
      <div className="relative mx-auto mb-6 h-28 w-28">
        <svg aria-hidden className="h-full w-full -rotate-90" viewBox="0 0 100 100">
          <defs>
            <linearGradient id="posty-publish-ring" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#F8935D" />
              <stop offset="100%" stopColor="#F13452" />
            </linearGradient>
          </defs>
          <circle cx="50" cy="50" r={RADIUS} fill="none" stroke="rgba(248,147,93,0.16)" strokeWidth="6" />
          <motion.circle
            cx="50"
            cy="50"
            r={RADIUS}
            fill="none"
            stroke="url(#posty-publish-ring)"
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            initial={{ strokeDashoffset: CIRCUMFERENCE }}
            animate={{ strokeDashoffset: CIRCUMFERENCE * (1 - progress / 100) }}
            transition={{ duration: 0.3, ease: "easeOut" }}
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center text-xl font-semibold tabular-nums text-gray-900 dark:text-white">
          {progress}%
        </span>
      </div>

      <AnimatePresence mode="wait">
        <motion.p
          key={String(message)}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2 }}
          className="text-base font-semibold text-gray-900 dark:text-white"
        >
          {message}
        </motion.p>
      </AnimatePresence>

      <div className="mt-4">
        <PlatformChips platforms={platforms} />
      </div>
    </div>
  );
}

export function SuccessView({
  title,
  description,
  links,
  scheduleLink,
  onClose,
}: {
  title: string;
  description: ReactNode;
  links: { platform: string; url: string; option?: PlatformOption }[];
  scheduleLink?: () => void;
  onClose: () => void;
}) {
  const { t } = useLanguage();
  return (
    <div className="pb-1 pt-2 text-center">
      <motion.span
        className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500 text-white/100 shadow-[0_0_0_10px_rgba(16,185,129,0.12)]"
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: "spring", damping: 15, stiffness: 200 }}
      >
        <Check aria-hidden className="h-8 w-8" strokeWidth={3} />
      </motion.span>
      <h3 className="text-xl font-semibold tracking-tight text-gray-900 dark:text-white">{title}</h3>
      <p className="mt-1.5 text-sm text-text-secondary">{description}</p>

      {links.length > 0 && (
        <div className="mt-5 flex flex-col gap-2">
          {links.map((link) => {
            const name = link.option?.name ?? link.platform;
            return (
              <a
                key={link.platform}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${t.publish.viewPostOn} ${name}`}
                className="flex min-h-[48px] items-center gap-3 rounded-xl border border-gray-200 px-4 text-sm font-medium text-gray-800 transition-colors hover:border-primary/50 hover:bg-primary/5 dark:border-dark-border dark:text-gray-100"
              >
                {link.option && <span className={`flex ${link.option.color}`}>{link.option.icon}</span>}
                <span className="flex-1 text-left">
                  {t.publish.viewPostOn} {name}
                </span>
                <ArrowUpRight aria-hidden className="h-4 w-4 text-text-muted" />
              </a>
            );
          })}
        </div>
      )}

      {scheduleLink && (
        <button
          type="button"
          onClick={scheduleLink}
          className="mt-3 inline-flex min-h-[44px] items-center gap-1.5 px-4 text-sm font-semibold text-primary hover:underline"
        >
          {t.publish.viewSchedule}
          <ArrowUpRight aria-hidden className="h-4 w-4" />
        </button>
      )}

      <Button fullWidth onClick={onClose} className="mt-4 min-h-[48px] !rounded-xl">
        {t.common.close}
      </Button>
    </div>
  );
}

export function ErrorView({ title, error }: { title: string; error?: string }) {
  return (
    <div className="text-center" role="alert">
      <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-error/10 text-error">
        <X aria-hidden className="h-7 w-7" />
      </span>
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{title}</h3>
      <p className="mt-3 whitespace-pre-line rounded-xl bg-error/5 px-4 py-3 text-sm leading-relaxed text-error">{error}</p>
    </div>
  );
}
