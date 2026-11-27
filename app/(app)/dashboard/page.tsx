"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import {
  getDashboardStats,
  DashboardStats,
  hasDashboardBeenVisited,
  markDashboardVisited,
} from "@/lib/db/firestore";
import KPICard from "@/components/dashboard/KPICard";
import ActivityChart from "@/components/dashboard/ActivityChart";
import ResponseModeChart from "@/components/dashboard/ResponseModeChart";
import FeatureUsageChart from "@/components/dashboard/FeatureUsageChart";
import InsightsSection from "@/components/dashboard/InsightsSection";
import MarketingOverview from "@/components/dashboard/MarketingOverview";
import { AnimatedLogo } from "@/components/ui/Logo";
import ProtectedRoute from "@/components/layout/ProtectedRoute";
import PageHeader from "@/components/layout/PageHeader";
import PageNavDropdown from "@/components/layout/PageNavDropdown";
import { useLanguage } from "@/contexts/LanguageContext";
import { useSubscription } from "@/contexts/SubscriptionContext";
import { usePageTitle } from "@/hooks/ui/usePageTitle";

function DashboardContent() {
  const { user, userProfile, loading } = useAuth();
  // Use the EFFECTIVE plan from SubscriptionContext (gift/founder override
  // already applied) — reading userProfile?.subscription?.plan directly here
  // would show "Free" for whitelisted Max users with stale Firestore records.
  const { currentPlan } = useSubscription();
  const router = useRouter();
  const { t, language } = useLanguage();
  usePageTitle("dashboard");
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loadingStats, setLoadingStats] = useState(true);
  const [isVisible, setIsVisible] = useState(false);

  // Fetch stats and check onboarding
  useEffect(() => {
    async function fetchData() {
      if (!user) return;

      try {
        const [statsData, hasVisited] = await Promise.all([
          getDashboardStats(user.uid),
          hasDashboardBeenVisited(user.uid),
        ]);
        setStats(statsData);
        // The old 4-slide intro described charts this page no longer has;
        // the page explains itself now, so just record the first visit.
        if (!hasVisited) markDashboardVisited(user.uid).catch(() => {});
      } catch (error) {
        console.error("Error fetching dashboard stats:", error);
      } finally {
        setLoadingStats(false);
      }
    }

    if (!loading && user) {
      fetchData();
    }
  }, [user, loading]);

  // Animate in — no setTimeout, trigger immediately when data is ready
  useEffect(() => {
    if (!loadingStats) {
      setIsVisible(true);
    }
  }, [loadingStats]);

  // Enable full scrolling on Dashboard page (mouse wheel, trackpad, touch, keyboard)
  useEffect(() => {
    document.documentElement.classList.add("dashboard-scroll-enabled");
    document.body.classList.add("dashboard-scroll-enabled");
    // Remove any classes that might block scroll
    document.body.classList.remove("pwa-mobile", "no-scroll", "scroll-locked", "modal-open");

    return () => {
      document.documentElement.classList.remove("dashboard-scroll-enabled");
      document.body.classList.remove("dashboard-scroll-enabled");
    };
  }, []);

  // Loading state
  if (loading || loadingStats) {
    return (
      <div className="min-h-screen bg-transparent flex items-center justify-center">
        <div className="text-center">
          <div className="mx-auto mb-4">
            <AnimatedLogo size="xl" />
          </div>
          <p className="text-text-muted">{t.ui.loadingDashboard}</p>
        </div>
      </div>
    );
  }

  if (!user || !stats) {
    return null;
  }

  const firstName = userProfile?.displayName?.split(" ")[0] || t.dashboard.user;

  // The 6 KPIs, in scroll order, split across the two counter-drifting marquee
  // rows below. Values, icons and semantic colours are exactly the ones the
  // static grid used — only the layout (infinite scroll) changes.
  const kpiCards = [
    {
      title: t.dashboard.postsGenerated,
      value: stats.totalPosts,
      subtitle: t.dashboard.sinceBeginning,
      color: "primary" as const,
      tooltip: t.dashboard.tooltipPostsGenerated,
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      ),
    },
    {
      title: t.dashboard.postsPublished,
      value: stats.publishedPosts,
      subtitle: t.dashboard.onLinkedIn,
      color: "accent" as const,
      tooltip: t.dashboard.tooltipPostsPublished,
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
        </svg>
      ),
    },
    {
      title: t.dashboard.thisWeek,
      value: stats.postsLast7Days,
      subtitle: t.dashboard.last7Days,
      color: "warning" as const,
      tooltip: t.dashboard.tooltipThisWeek,
      trend:
        stats.postsLast7Days > 0
          ? { value: Math.round((stats.postsLast7Days / 7) * 100), isPositive: true }
          : undefined,
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
        </svg>
      ),
    },
    {
      title: t.dashboard.thisMonth,
      value: stats.postsLast30Days,
      subtitle: t.dashboard.last30Days,
      color: "primary" as const,
      tooltip: t.dashboard.tooltipThisMonth,
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
      ),
    },
    {
      title: t.dashboard.scheduled,
      value: stats.scheduledPostsCount,
      subtitle: t.dashboard.upcoming,
      color: "warning" as const,
      tooltip: t.dashboard.tooltipScheduled,
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
    },
    {
      title: t.dashboard.sessions,
      value: stats.totalSessions,
      subtitle: t.dashboard.conversations,
      color: "success" as const,
      tooltip: t.dashboard.tooltipSessions,
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
        </svg>
      ),
    },
  ];

  return (
    <div
      className="posty-soft-schedule"
      style={{
        height: "100dvh",
        maxHeight: "100dvh",
        overflowY: "auto",
        overflowX: "hidden",
        WebkitOverflowScrolling: "touch",
        touchAction: "pan-y",
      }}
    >


      <PageHeader
        title={<PageNavDropdown fallbackLabel="Dashboard" />}
        onBack={() => router.back()}
        backLabel={t.dashboard.back}
        maxWidthClass="max-w-7xl"
        actions={
          <Link
            href="/profile"
            className="px-3 py-2 bg-white/70 dark:bg-white/[0.04] hover:bg-white dark:hover:bg-white/[0.07] border border-gray-200/80 dark:border-dark-border text-gray-700 dark:text-text-secondary hover:text-gray-900 dark:hover:text-white text-sm font-medium rounded-xl backdrop-blur-[10px] transition-colors duration-200"
          >
            {t.dashboard.myProfile}
          </Link>
        }
      />

      {/* Main content */}
      <main className="relative z-10 px-4 sm:px-6 lg:px-12 py-6 sm:py-8 max-w-7xl mx-auto">
        {/* Welcome section */}
        <div
          className={`
            mb-10 transition-all duration-400 ease-out
            ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"}
          `}
        >
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <h1 className="text-2xl lg:text-3xl font-bold text-silver-shimmer dark:text-white mb-2">
                {t.dashboard.hello} {firstName} !
              </h1>
              <p className="text-text-secondary">
                {t.dashboard.welcomeSubtitle}
              </p>
            </div>

            {/* Plan badge */}
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/subscription"
                className="px-4 py-2.5 rounded-xl border border-gray-200/80 dark:border-dark-border bg-white/70 dark:bg-white/[0.04] hover:bg-white dark:hover:bg-white/[0.07] backdrop-blur-[10px] transition-colors duration-200"
              >
                <p className="text-xs text-text-muted">{t.dashboard.currentPlan}</p>
                <p className="text-sm font-semibold text-gray-900 dark:text-white">
                  {currentPlan === "pro"
                    ? "Pro"
                    : currentPlan === "max"
                      ? "Max"
                      : t.dashboard.free}
                </p>
              </Link>
              <Link
                href="/app"
                className="px-5 py-3 bg-primary hover:bg-primary-hover text-white text-sm font-semibold rounded-xl shadow-sm hover:shadow-md transition-all duration-200"
              >
                {t.dashboard.createPost}
              </Link>
            </div>
          </div>
        </div>

        {/* Marketing progress: pipeline, next action, business context, strategy */}
        <MarketingOverview />

        {/* KPI Cards — static grid: figures stay put so they can be read and
            compared at a glance (they used to drift in two marquee rows). */}
        <div
          className={`
            mb-10 transition-all duration-400 ease-out delay-75
            ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"}
          `}
        >
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3 sm:gap-4">
            {kpiCards.map((c) => (
              <div key={c.title} className="min-w-0 [&>*]:h-full [&>*]:w-full">
                <KPICard {...c} />
              </div>
            ))}
          </div>
        </div>

        {/* Activity chart — full width to highlight the daily trend */}
        <div
          className={`
            mb-10 transition-all duration-400 ease-out delay-100
            ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"}
          `}
        >
          <ActivityChart
            data={stats.postsByDay}
            title={t.dashboard.generationActivity}
            subtitle={t.ui.postEvolution}
          />
        </div>

        {/* Response mode (donut) + Feature usage (bars) — complementary breakdowns */}
        <div
          className={`
            grid lg:grid-cols-2 gap-6 mb-10
            transition-all duration-400 ease-out
            ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"}
          `}
          style={{ transitionDelay: "150ms" }}
        >
          <ResponseModeChart data={stats.responseModeDistribution} />
          <FeatureUsageChart data={stats.featureUsage} />
        </div>

        {/* Insights section */}
        <div
          className={`
            transition-all duration-400 ease-out delay-150
            ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"}
          `}
        >
          <InsightsSection
            stats={stats}
            userStyle={userProfile?.profile?.linkedinStyle}
            userProfile={userProfile}
          />
        </div>

        {/* Recent activity */}
        {stats.recentActivity.length > 0 && (
          <div
            className={`
              mt-10 transition-all duration-400 ease-out delay-200
              ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"}
            `}
          >
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">{t.dashboard.recentActivity}</h3>
            <div className="space-y-2.5">
              {stats.recentActivity.map((activity, index) => (
                <div
                  key={index}
                  className="posty-card-glass posty-card-glass-hover flex items-center gap-4 p-3 rounded-xl"
                >
                  <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center flex-shrink-0 border border-primary/20">
                    <svg className="w-5 h-5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-900 dark:text-white truncate">
                      {activity.content}...
                    </p>
                    <p className="text-xs text-gray-500 dark:text-text-muted">
                      {new Date(activity.date).toLocaleDateString(language === "en" ? "en-US" : "fr-FR", {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                  <Link
                    href="/history"
                    className="text-xs text-primary hover:text-primary-hover transition-colors duration-200 font-medium px-2.5 py-1 bg-primary/10 hover:bg-primary/15 rounded-lg"
                  >
                    {t.dashboard.view}
                  </Link>
                </div>
              ))}
            </div>
            <Link
              href="/history"
              className="mt-4 block text-center text-sm text-primary hover:text-primary-hover transition-colors duration-200 font-medium"
            >
              {t.dashboard.viewAllHistory}
            </Link>
          </div>
        )}

      </main>

      {/* Footer */}
      <footer className="relative z-10 py-8 px-4 sm:px-6 text-center border-t border-[#F8935D]/10 mt-12">
        <div className="flex items-center justify-center gap-6 text-xs text-text-subtle">
          <Link href="/legal/privacy" className="hover:text-[#F8935D] transition-colors duration-200">
            {t.dashboard.privacy}
          </Link>
          <Link href="/legal/terms" className="hover:text-[#F8935D] transition-colors duration-200">
            {t.dashboard.terms}
          </Link>
          <Link href="/profile" className="hover:text-[#F8935D] transition-colors duration-200">
            {t.dashboard.myProfile}
          </Link>
        </div>
      </footer>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <ProtectedRoute requireOnboarding minimumPlan="pro">
      <DashboardContent />
    </ProtectedRoute>
  );
}
