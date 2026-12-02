"use client";

import { useState, useEffect, useCallback, useMemo, useRef, useId } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { motion, animate, useInView, useReducedMotion } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";
import ProtectedRoute from "@/components/layout/ProtectedRoute";
import MainLayout from "@/components/layout/MainLayout";
import {
  getLinkedInPosts,
  markLinkedInPostDeleted,
  getScheduledPosts,
  LinkedInPostData,
} from "@/lib/db/firestore";
import { getAuthHeaders } from "@/lib/api/client";
import toast from "@/components/ui/Toast";
import { useLanguage } from "@/contexts/LanguageContext";
import { usePageTitle } from "@/hooks/ui/usePageTitle";

// =============================================================================
// ANALYTICS PAGE — a short, calm read on how often you publish.
// Everything is computed from the timestamps of your own `linkedinPosts`
// (plus the count of pending `scheduledPosts`). No LinkedIn API needed.
// =============================================================================

type PeriodFilter = "7d" | "30d" | "all";

const EASE_OUT = [0.22, 1, 0.36, 1] as const;
const BRAND = "#F8935D";

const panelClass =
  "relative overflow-hidden rounded-2xl border border-[#F8935D]/10 dark:border-dark-border bg-white/80 dark:bg-dark-card";

/** Number that counts up once when it scrolls into view (final value under reduced motion). */
function CountUp({
  value,
  decimals = 0,
  suffix = "",
}: {
  value: number;
  decimals?: number;
  suffix?: string;
}) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-30px" });
  const [shown, setShown] = useState(reduce ? value : 0);

  useEffect(() => {
    if (!inView) return;
    if (reduce) {
      setShown(value);
      return;
    }
    const controls = animate(0, value, {
      duration: 1.2,
      ease: EASE_OUT,
      onUpdate: (n) => setShown(n),
    });
    return () => controls.stop();
  }, [inView, value, reduce]);

  return (
    <span ref={ref} className="tabular-nums">
      {decimals > 0 ? shown.toFixed(decimals) : Math.round(shown)}
      {suffix}
    </span>
  );
}

/** One big number with a short label and an optional hint underneath. */
function VitalCard({
  label,
  hint,
  delay,
  children,
}: {
  label: string;
  hint?: string;
  delay: number;
  children: React.ReactNode;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay, ease: EASE_OUT }}
      className={`group ${panelClass} p-4 sm:p-5`}
    >
      <div
        className="pointer-events-none absolute -top-12 -right-12 h-32 w-32 rounded-full opacity-40 transition-opacity duration-700 group-hover:opacity-80"
        style={{ background: `radial-gradient(circle, ${BRAND}33 0%, transparent 70%)` }}
      />
      <div className="relative">
        <span className="mb-3 block truncate text-[10px] font-semibold uppercase tracking-[0.18em] text-gray-500 dark:text-gray-400">
          {label}
        </span>
        <p className="m-0 text-3xl font-bold leading-none text-gray-900 dark:text-white sm:text-4xl">
          {children}
        </p>
        {hint && <span className="mt-2 block truncate text-[11px] text-gray-500 dark:text-gray-400">{hint}</span>}
      </div>
    </motion.div>
  );
}

function Panel({
  title,
  caption,
  delay,
  children,
}: {
  title: string;
  caption?: string;
  delay: number;
  children: React.ReactNode;
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay, ease: EASE_OUT }}
      className={`${panelClass} p-5 sm:p-6`}
    >
      <div className="mb-4 flex items-center gap-2">
        <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: BRAND }} />
        <h2 className="m-0 text-[10px] font-semibold uppercase tracking-[0.22em] text-gray-600 dark:text-gray-300">
          {title}
        </h2>
      </div>
      {children}
      {caption && <p className="mt-4 mb-0 text-[11px] text-gray-500 dark:text-gray-400">{caption}</p>}
    </motion.section>
  );
}

/** A label, a thin animated bar and a value. */
function BarRow({ label, value, max, delay = 0 }: { label: string; value: number; max: number; delay?: number }) {
  const pct = max > 0 ? Math.max(value > 0 ? 4 : 0, (value / max) * 100) : 0;
  return (
    <div className="flex items-center gap-3">
      <span className="w-14 shrink-0 truncate text-[10px] font-medium uppercase tracking-[0.12em] text-gray-500 capitalize dark:text-gray-400">
        {label}
      </span>
      <div className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-gray-100 dark:bg-white/[0.06]">
        <motion.div
          className="absolute inset-y-0 left-0 rounded-full"
          style={{ backgroundColor: BRAND }}
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.7, delay, ease: EASE_OUT }}
        />
      </div>
      <span className="w-6 shrink-0 text-right text-xs font-medium tabular-nums text-gray-700 dark:text-gray-200">
        {value}
      </span>
    </div>
  );
}

// Period filter — an active pill that glides between the options.
function PeriodFilterComponent({
  selected,
  onChange,
}: {
  selected: PeriodFilter;
  onChange: (period: PeriodFilter) => void;
}) {
  const { t } = useLanguage();
  // The page body is rendered twice (desktop + mobile portal): one pill id per copy.
  const pillId = useId();
  const options: { value: PeriodFilter; label: string }[] = [
    { value: "7d", label: t.analytics.periodFilter.days7 },
    { value: "30d", label: t.analytics.periodFilter.days30 },
    { value: "all", label: t.analytics.periodFilter.all },
  ];

  return (
    <div className="relative inline-flex items-center rounded-full border border-gray-200 bg-gray-100 p-1 dark:border-dark-border dark:bg-dark-elevated">
      {options.map((option) => {
        const active = selected === option.value;
        return (
          <button
            key={option.value}
            onClick={() => onChange(option.value)}
            aria-pressed={active}
            className={`relative cursor-pointer whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
              active ? "text-white" : "text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
            }`}
          >
            {active && (
              <motion.span
                layoutId={pillId}
                className="absolute inset-0 rounded-full bg-primary"
                transition={{ type: "spring", stiffness: 380, damping: 32, mass: 0.8 }}
              />
            )}
            <span className="relative">{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}

// Bar chart — publications per day over the selected period.
function PostsPerDayChart({ data }: { data: { date: string; count: number }[] }) {
  const { t } = useLanguage();
  const chartHeight = 200;
  const chartWidth = 600;
  const padding = { top: 20, right: 20, bottom: 40, left: 40 };
  const innerWidth = chartWidth - padding.left - padding.right;
  const innerHeight = chartHeight - padding.top - padding.bottom;

  const maxValue = useMemo(() => Math.max(...data.map((d) => d.count), 1), [data]);

  const xAxisLabels = useMemo(() => {
    if (data.length <= 7) return data.map((d) => d.date);
    const step = Math.ceil(data.length / 6);
    return data.filter((_, i) => i % step === 0 || i === data.length - 1).map((d) => d.date);
  }, [data]);

  if (data.length === 0) {
    return (
      <div className="flex h-[200px] items-center justify-center text-gray-400">{t.analytics.noDataForPeriod}</div>
    );
  }

  // Bars never touch on dense periods.
  const slotWidth = innerWidth / data.length;
  const barWidth = Math.max(4, Math.min(28, slotWidth * 0.7));
  const yAxisLabels = [0, Math.max(1, Math.round(maxValue / 2)), maxValue];

  return (
    <div className="relative -mx-1 w-full overflow-x-auto px-1">
      <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="w-full min-w-[360px]" preserveAspectRatio="xMidYMid meet">
        {yAxisLabels.map((value, i) => {
          const y = padding.top + innerHeight - (value / maxValue) * innerHeight;
          return (
            <g key={i}>
              <line
                x1={padding.left}
                y1={y}
                x2={chartWidth - padding.right}
                y2={y}
                stroke="currentColor"
                strokeOpacity={0.1}
                strokeDasharray="4 4"
              />
              <text x={padding.left - 8} y={y + 4} textAnchor="end" className="fill-gray-400 text-[10px]">
                {value}
              </text>
            </g>
          );
        })}

        {data.map((d, i) => {
          const barHeight = (d.count / maxValue) * innerHeight;
          const x = padding.left + i * slotWidth + (slotWidth - barWidth) / 2;
          const y = padding.top + innerHeight - barHeight;
          return (
            <motion.rect
              key={i}
              x={x}
              y={y}
              width={barWidth}
              height={barHeight}
              rx={2}
              fill={BRAND}
              initial={{ scaleY: 0, transformOrigin: `${x + barWidth / 2}px ${padding.top + innerHeight}px` }}
              animate={{ scaleY: 1 }}
              transition={{ duration: 0.4, delay: Math.min(i * 0.015, 0.3), ease: "easeOut" }}
            />
          );
        })}

        {xAxisLabels.map((label, i) => {
          const dataIndex = data.findIndex((d) => d.date === label);
          const x = padding.left + dataIndex * slotWidth + slotWidth / 2;
          return (
            <text key={i} x={x} y={chartHeight - 10} textAnchor="middle" className="fill-gray-400 text-[10px]">
              {label}
            </text>
          );
        })}
      </svg>
    </div>
  );
}

// One publication: date, a two-line preview, metrics when we really have them.
function PostRow({ post, onRemove }: { post: LinkedInPostData; onRemove: (post: LinkedInPostData) => void }) {
  const { t } = useLanguage();
  const publishedDate = post.publishedAt?.toDate?.() || new Date();
  const hasMetrics = post.metrics && (post.metrics.source === "api" || post.metrics.source === "extension");

  return (
    <li className="flex items-start gap-4 px-5 py-4 sm:px-6">
      <div className="min-w-0 flex-1">
        <p className="m-0 mb-1 text-[11px] tabular-nums text-gray-500 dark:text-gray-400">
          {publishedDate.toLocaleDateString(t.ui.timeLocale, {
            day: "numeric",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          })}
          {post.organizationName ? ` · ${post.organizationName}` : ""}
        </p>
        <p className="m-0 line-clamp-2 text-sm text-gray-800 dark:text-gray-200">{post.content}</p>
        {(hasMetrics || post.postUrl) && (
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500 dark:text-gray-400">
            {hasMetrics && post.metrics && (
              <>
                <span>
                  <strong className="font-semibold text-gray-900 dark:text-white">{post.metrics.likes || 0}</strong>{" "}
                  {t.analytics.legendLikes}
                </span>
                <span>
                  <strong className="font-semibold text-gray-900 dark:text-white">{post.metrics.comments || 0}</strong>{" "}
                  {t.analytics.legendComments}
                </span>
                <span>
                  <strong className="font-semibold text-gray-900 dark:text-white">{post.metrics.shares || 0}</strong>{" "}
                  {t.analytics.legendShares}
                </span>
              </>
            )}
            {post.postUrl && (
              <a
                href={post.postUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#0077B5] hover:underline"
              >
                {t.analytics.viewOnLinkedIn}
              </a>
            )}
          </div>
        )}
      </div>
      <button
        onClick={() => onRemove(post)}
        className="shrink-0 rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-500/10"
        title={t.ui.removeStatsNote}
        aria-label={t.ui.removeStatsNote}
      >
        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
          />
        </svg>
      </button>
    </li>
  );
}

function EmptyState() {
  const { t } = useLanguage();
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="py-16 text-center">
      <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl border border-gray-200 bg-gray-100 dark:border-dark-border dark:bg-dark-card md:h-20 md:w-20">
        <svg
          className="h-8 w-8 text-gray-400 dark:text-text-muted md:h-10 md:w-10"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
          />
        </svg>
      </div>
      <h3 className="mb-2 text-xl font-semibold text-gray-900 dark:text-white">{t.ui.noPostsGenerated}</h3>
      <p className="mx-auto mb-6 max-w-sm text-gray-500 dark:text-gray-400">{t.analytics.emptyStateDescription}</p>
      <Link
        href="/app"
        className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 font-medium text-white transition-colors duration-200 hover:bg-primary-hover"
      >
        <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
        </svg>
        {t.analytics.createPost}
      </Link>
    </motion.div>
  );
}

function AnalyticsContent() {
  const { user } = useAuth();
  const { t } = useLanguage();
  usePageTitle("analytics");
  const [posts, setPosts] = useState<LinkedInPostData[]>([]);
  const [loading, setLoading] = useState(true);
  const [periodFilter, setPeriodFilter] = useState<PeriodFilter>("30d");
  const [isVerifying, setIsVerifying] = useState(false);
  const [upcomingScheduledCount, setUpcomingScheduledCount] = useState(0);

  // Enable full scrolling on the Analytics page (mouse wheel, trackpad, touch, keyboard)
  useEffect(() => {
    document.documentElement.classList.add("analytics-scroll-enabled");
    document.body.classList.add("analytics-scroll-enabled");
    document.body.classList.remove("pwa-mobile", "no-scroll", "scroll-locked", "modal-open");

    return () => {
      document.documentElement.classList.remove("analytics-scroll-enabled");
      document.body.classList.remove("analytics-scroll-enabled");
    };
  }, []);

  const loadData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [postsData, scheduledData] = await Promise.all([
        getLinkedInPosts(user.uid, 100),
        getScheduledPosts(user.uid, "pending"),
      ]);
      setPosts(postsData);
      // Only future scheduled posts: past-dated "pending" docs are stuck retries.
      const nowMs = Date.now();
      const upcoming = scheduledData.filter((p) => {
        const ts: { toMillis?: () => number } | undefined = p.scheduledAt;
        return (ts?.toMillis?.() ?? 0) > nowMs;
      }).length;
      setUpcomingScheduledCount(upcoming);
    } catch (error) {
      console.error("Error loading analytics:", error);
    } finally {
      setLoading(false);
    }
  }, [user]);

  // Verify all posts still exist on LinkedIn
  const handleVerifyPosts = useCallback(async () => {
    if (!user || isVerifying) return;
    setIsVerifying(true);
    try {
      const headers = await getAuthHeaders();
      const response = await fetch("/api/linkedin/verify-posts", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...headers },
        body: JSON.stringify({ userId: user.uid }),
      });
      const data = await response.json();

      if (!response.ok) {
        toast.error(data.message || t.analytics.verifyError);
        return;
      }

      if (data.deleted?.length > 0) {
        setPosts((prev) => prev.filter((p) => !data.deleted.includes(p.id)));
        toast.success(`${data.deleted.length} ${t.analytics.postsDeleted}`);
      } else {
        toast.success(`${data.verified} ${t.analytics.postsVerified}`);
      }
    } catch (error) {
      console.error("Error verifying posts:", error);
      toast.error(t.analytics.verifyFailed);
    } finally {
      setIsVerifying(false);
    }
  }, [user, isVerifying, t]);

  // Manually remove a single post from stats
  const handleRemovePost = useCallback(
    async (post: LinkedInPostData) => {
      try {
        await markLinkedInPostDeleted(post.id);
        setPosts((prev) => prev.filter((p) => p.id !== post.id));
        toast.success(t.analytics.postRemoved);
      } catch (error) {
        console.error("Error removing post:", error);
        toast.error(t.analytics.postRemoveError);
      }
    },
    [t],
  );

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredPosts = useMemo(() => {
    if (periodFilter === "all") return posts;
    const daysAgo = periodFilter === "7d" ? 7 : 30;
    const cutoffDate = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);
    return posts.filter((post) => (post.publishedAt?.toDate?.() || new Date(0)) >= cutoffDate);
  }, [posts, periodFilter]);

  const metrics = useMemo(() => {
    const now = new Date();
    const daysInPeriod = periodFilter === "7d" ? 7 : periodFilter === "30d" ? 30 : 90;

    // Dense per-day series, so empty days show as empty slots rather than gaps.
    const perDayCounts: Record<string, number> = {};
    for (let i = daysInPeriod - 1; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      perDayCounts[d.toLocaleDateString(t.ui.timeLocale, { day: "2-digit", month: "2-digit" })] = 0;
    }
    filteredPosts.forEach((post) => {
      const date = post.publishedAt?.toDate?.();
      if (!date) return;
      const key = date.toLocaleDateString(t.ui.timeLocale, { day: "2-digit", month: "2-digit" });
      if (key in perDayCounts) perDayCounts[key]++;
    });
    const postsPerDay = Object.entries(perDayCounts).map(([date, count]) => ({ date, count }));

    // Streak: consecutive days with at least one publication, over ALL posts.
    const daysWithPost = new Set<string>();
    posts.forEach((post) => {
      const date = post.publishedAt?.toDate?.();
      if (date) daysWithPost.add(date.toISOString().slice(0, 10));
    });
    let streak = 0;
    const cursor = new Date();
    // No post yet today: start from yesterday so a daily publisher keeps the streak mid-day.
    if (!daysWithPost.has(cursor.toISOString().slice(0, 10))) cursor.setDate(cursor.getDate() - 1);
    while (daysWithPost.has(cursor.toISOString().slice(0, 10))) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    }

    // Rolling frequency: posts per week over the last 30 days.
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const last30dCount = posts.filter((p) => {
      const d = p.publishedAt?.toDate?.();
      return d && d >= thirtyDaysAgo;
    }).length;

    // Day-of-week and hour-of-day patterns (period-filtered).
    const weekdayCounts = [0, 0, 0, 0, 0, 0, 0]; // Sun-Sat
    const hourCounts = new Array<number>(24).fill(0);
    let totalLength = 0;
    filteredPosts.forEach((post) => {
      const date = post.publishedAt?.toDate?.();
      if (!date) return;
      weekdayCounts[date.getDay()]++;
      hourCounts[date.getHours()]++;
      totalLength += (post.content || "").length;
    });

    // Monday first, localized short names (Jan 7 2024 is a Sunday).
    const weekdays = [1, 2, 3, 4, 5, 6, 0].map((idx) => ({
      label: new Date(2024, 0, 7 + idx).toLocaleDateString(t.ui.timeLocale, { weekday: "short" }),
      count: weekdayCounts[idx],
    }));
    const topHours = hourCounts
      .map((count, hour) => ({ hour, count }))
      .filter((h) => h.count > 0)
      .sort((a, b) => b.count - a.count || a.hour - b.hour)
      .slice(0, 5);

    return {
      postsPerDay,
      streak,
      avgPostsPerWeek: last30dCount / (30 / 7),
      weekdays,
      maxWeekday: Math.max(...weekdayCounts, 0),
      topHours,
      avgLength: filteredPosts.length > 0 ? Math.round(totalLength / filteredPosts.length) : 0,
    };
  }, [posts, filteredPosts, periodFilter, t]);

  // Mobile renders the page through a portal under <body> so the desktop sidebar
  // offset on MainLayout's <main> can never push the content sideways (same recipe as /history).
  const contentInner = (
    <div className="app-content-wrapper flex h-full flex-col">
      <div className="app-scroll-container min-h-0 flex-1 overflow-y-auto overflow-x-hidden scroll-smooth">
        <div className="mx-auto w-full px-4 py-6 sm:px-5 sm:py-7 md:px-6 md:py-8 lg:max-w-4xl lg:px-8 lg:py-10 xl:max-w-5xl 2xl:max-w-6xl">
          {loading ? (
            <div className="space-y-4" role="status" aria-label={t.common.loading}>
              <div className="mb-8">
                <div className="mb-2 h-7 w-32 animate-pulse rounded-lg bg-gray-100 dark:bg-white/[0.06]" />
                <div className="h-4 w-56 animate-pulse rounded-lg bg-gray-100 dark:bg-white/[0.06]" />
              </div>
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="h-28 animate-pulse rounded-2xl bg-gray-100 dark:bg-white/[0.06]" />
                ))}
              </div>
              <div className="h-64 animate-pulse rounded-2xl bg-gray-100 dark:bg-white/[0.06]" />
            </div>
          ) : posts.length === 0 ? (
            <EmptyState />
          ) : (
            <>
              {/* Header */}
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, ease: EASE_OUT }}
                className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <h1 className="m-0 text-2xl font-bold text-gray-900 dark:text-white md:text-3xl">Analytics</h1>
                  <p className="mt-1.5 mb-0 text-sm text-gray-600 dark:text-text-muted">
                    {filteredPosts.length} {t.analytics.publicationsOnPeriod}
                  </p>
                </div>
                <PeriodFilterComponent selected={periodFilter} onChange={setPeriodFilter} />
              </motion.div>

              {/* Four numbers */}
              <div className="mb-5 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
                <VitalCard
                  label={t.analytics.publications}
                  hint={metrics.avgLength > 0 ? `${metrics.avgLength} ${t.analytics.avgPostLengthCaption}` : undefined}
                  delay={0}
                >
                  <CountUp value={filteredPosts.length} />
                </VitalCard>
                <VitalCard label={t.analytics.scheduledUpcoming} delay={0.06}>
                  <CountUp value={upcomingScheduledCount} />
                </VitalCard>
                <VitalCard label={t.analytics.streakLabel} delay={0.12}>
                  {metrics.streak > 0 ? (
                    <>
                      <CountUp value={metrics.streak} />
                      <span className="ml-1.5 text-sm font-medium text-gray-500 dark:text-gray-400">
                        {metrics.streak > 1 ? t.analytics.daysPlural : t.analytics.daySingular}
                      </span>
                    </>
                  ) : (
                    "—"
                  )}
                </VitalCard>
                <VitalCard label={t.analytics.weeklyFrequency} delay={0.18}>
                  <CountUp value={metrics.avgPostsPerWeek} decimals={1} />
                </VitalCard>
              </div>

              {/* Publications per day */}
              <div className="mb-5">
                <Panel title={t.analytics.postsPerDayTitle} delay={0.22}>
                  <PostsPerDayChart data={metrics.postsPerDay} />
                </Panel>
              </div>

              {/* Patterns */}
              <div className="mb-5 grid grid-cols-1 gap-4 md:grid-cols-2">
                <Panel title={t.analytics.bestDayOfWeek} caption={t.analytics.bestDayCaption} delay={0.28}>
                  <div className="space-y-3">
                    {metrics.weekdays.map((d, i) => (
                      <BarRow key={i} label={d.label} value={d.count} max={metrics.maxWeekday} delay={0.3 + i * 0.04} />
                    ))}
                  </div>
                </Panel>
                <Panel title={t.analytics.bestHourOfDay} caption={t.analytics.bestHourCaption} delay={0.32}>
                  {metrics.topHours.length === 0 ? (
                    <p className="m-0 py-6 text-center text-sm text-gray-400">—</p>
                  ) : (
                    <div className="space-y-3">
                      {metrics.topHours.map((h, i) => (
                        <BarRow
                          key={h.hour}
                          label={`${String(h.hour).padStart(2, "0")}:00`}
                          value={h.count}
                          max={metrics.topHours[0].count}
                          delay={0.34 + i * 0.05}
                        />
                      ))}
                    </div>
                  )}
                </Panel>
              </div>

              {/* Publications */}
              <motion.section
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.38, ease: EASE_OUT }}
                className={panelClass}
              >
                <div className="flex items-center justify-between gap-3 px-5 py-4 sm:px-6">
                  <h2 className="m-0 text-[10px] font-semibold uppercase tracking-[0.22em] text-gray-600 dark:text-gray-300">
                    {t.analytics.yourPublications} ({filteredPosts.length})
                  </h2>
                  <button
                    onClick={handleVerifyPosts}
                    disabled={isVerifying}
                    className="flex shrink-0 items-center gap-1.5 rounded-lg bg-gray-100 px-3 py-1.5 text-xs font-medium text-gray-600 transition-colors hover:bg-gray-200 disabled:opacity-50 dark:bg-dark-elevated dark:text-gray-400 dark:hover:bg-dark-hover"
                  >
                    {isVerifying && (
                      <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-gray-400 border-t-transparent" />
                    )}
                    {isVerifying ? t.analytics.verifying : t.analytics.verifyPosts}
                  </button>
                </div>
                {filteredPosts.length === 0 ? (
                  <p className="m-0 border-t border-gray-100 px-6 py-8 text-center text-sm text-gray-400 dark:border-dark-border">
                    {t.analytics.noDataForPeriod}
                  </p>
                ) : (
                  <ul className="m-0 list-none divide-y divide-gray-100 border-t border-gray-100 p-0 dark:divide-dark-border dark:border-dark-border">
                    {filteredPosts.map((post) => (
                      <PostRow key={post.id} post={post} onRemove={handleRemovePost} />
                    ))}
                  </ul>
                )}
              </motion.section>
            </>
          )}

          {/* Bottom spacing for mobile navigation */}
          <div className="h-20 md:h-8" />
        </div>
      </div>
    </div>
  );

  return (
    <MainLayout posts={[]} showMobileHeader={true} headerTitle="Analytics">
      {/* Desktop: inline inside MainLayout. `lg:block w-full` (not flex) so mx-auto centers in the full main area. */}
      <div className="hidden h-full w-full lg:block">{contentInner}</div>

      {/* Mobile: through a portal so it bypasses MainLayout's containing block (see MobileAnalyticsPortal). */}
      <MobileAnalyticsPortal>{contentInner}</MobileAnalyticsPortal>
    </MainLayout>
  );
}

// See MobileHistoryPortal on /history — same recipe.
function MobileAnalyticsPortal({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);
  if (!mounted) return null;
  return createPortal(
    <div
      data-mobile-page-portal=""
      className="lg:hidden fixed left-0 right-0 bottom-0 z-30 overflow-y-auto overflow-x-hidden overscroll-contain"
      style={{
        top: "calc(env(safe-area-inset-top, 0px) + 56px + var(--mobile-banner-h, 0px))",
        paddingBottom: "env(safe-area-inset-bottom, 0px)",
      }}
    >
      {children}
    </div>,
    document.body,
  );
}

export default function AnalyticsPage() {
  return (
    <ProtectedRoute requireOnboarding requireSubscription>
      <AnalyticsContent />
    </ProtectedRoute>
  );
}
