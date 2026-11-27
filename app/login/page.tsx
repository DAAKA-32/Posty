"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { Fingerprint, Sparkles } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import AuthPanel from "@/components/auth/AuthPanel";
import ConnectionLoader from "@/components/shared/ConnectionLoader";
import { usePageTitle } from "@/hooks/ui/usePageTitle";

// Premium animation easings - inspired by Linear, Notion
const smoothEase = [0.25, 0.1, 0.25, 1] as const;

/**
 * RotatingHero — desktop-only marketing headline rotator.
 *
 * Cycles through `t.auth.loginHeroRotator` (6 strings) every ROTATION_MS,
 * fading the previous line out as the next fades in. Every message is also
 * rendered invisibly in the same grid cell, so the block always reserves the
 * height of the longest one (in any locale) and the layout never reflows.
 *
 * Respects `prefers-reduced-motion`: when set, renders only the first line
 * statically with no interval.
 */
const ROTATION_MS = 4000;

function RotatingHero({ messages }: { messages: readonly string[] }) {
  const reduced = useReducedMotion();
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (reduced || messages.length <= 1) return;
    const id = setInterval(
      () => setIndex((i) => (i + 1) % messages.length),
      ROTATION_MS,
    );
    return () => clearInterval(id);
  }, [messages.length, reduced]);

  const current = reduced ? 0 : index;

  // Transition recipe: old line drifts up + softens via blur, new line rises
  // from below + de-blurs as it fades in.
  return (
    <div
      className="grid text-balance text-[34px] font-bold leading-[1.15] tracking-[-0.03em] text-gray-900 xl:text-[44px]"
      aria-live="polite"
      aria-atomic="true"
    >
      {messages.map((message) => (
        <span key={message} aria-hidden className="invisible [grid-area:1/1]">
          {message}
        </span>
      ))}
      <AnimatePresence mode="wait" initial={false}>
        <motion.p
          key={current}
          initial={{ opacity: 0, y: 10, filter: "blur(6px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          exit={{ opacity: 0, y: -10, filter: "blur(6px)" }}
          transition={{
            opacity: { duration: 0.55, ease: smoothEase },
            y: { duration: 0.7, ease: smoothEase },
            filter: { duration: 0.5, ease: smoothEase },
          }}
          className="self-center [grid-area:1/1]"
        >
          {messages[current] ?? ""}
        </motion.p>
      </AnimatePresence>
    </div>
  );
}

/**
 * `useSearchParams()` must sit inside a Suspense boundary — without one, Next
 * opts the whole route out of prerendering and the search-params read becomes a
 * client-side-render bailout. Same pattern as /auth/action, /onboarding,
 * /checkout/success and /subscription.
 *
 * `fallback={null}` deliberately matches this page's own loading branch below:
 * an authenticated visitor must never see a flash of the login form.
 */
export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginPageContent />
    </Suspense>
  );
}

function LoginPageContent() {
  const { user, userProfile, loading, needsOnboarding } = useAuth();
  const { t } = useLanguage();
  usePageTitle("login");
  const router = useRouter();
  const searchParams = useSearchParams();
  const [redirecting, setRedirecting] = useState(false);

  // Read ?mode=signup from URL to open signup form directly
  const initialMode = searchParams.get("mode") === "signup" ? "signup" : "login";

  // Force light mode + enable scroll on login page
  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove("dark");
    root.classList.add("light");
    root.style.colorScheme = "light";
    root.setAttribute("data-theme", "light");

    root.classList.add("login-scroll-enabled");
    document.body.classList.add("login-scroll-enabled");
    document.body.classList.remove("pwa-mobile", "no-scroll", "scroll-locked", "modal-open", "bottomsheet-open", "template-modal-open");

    // Guard: re-remove pwa-mobile periodically (other providers re-add it)
    const guard = setInterval(() => {
      document.body.classList.remove("pwa-mobile", "no-scroll", "scroll-locked");
    }, 300);

    return () => {
      clearInterval(guard);
      root.classList.remove("login-scroll-enabled");
      document.body.classList.remove("login-scroll-enabled");
    };
  }, []);

  // Redirect authenticated users based on onboarding status
  // - New users (signup) → /onboarding
  // - Existing users (login) → /app
  useEffect(() => {
    if (!loading && user) {
      setRedirecting(true);

      // Check if user needs onboarding (new signup or first Google login)
      // This uses both in-memory flag AND localStorage for robustness
      if (needsOnboarding() && !userProfile?.onboardingComplete) {
        router.push("/onboarding");
      } else {
        router.push("/app");
      }
    }
  }, [user, userProfile, loading, router, needsOnboarding]);

  // CRITICAL: Block ALL rendering while auth state is loading
  // This prevents any flash of the login page for authenticated users
  // The user sees nothing until we know their auth state
  if (loading) {
    return null; // Invisible - no flash, no loader, just blank
  }

  // If user is authenticated, show minimal loader during redirect
  // This state is very brief as router.push happens immediately
  if (redirecting || user) {
    return (
      <div className="posty-soft-welcome min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-warm-orange/30 border-t-warm-orange rounded-full animate-spin" />
      </div>
    );
  }

  const highlights = [
    { Icon: Sparkles, label: t.landing.featuresGenerationTitle },
    { Icon: Fingerprint, label: t.landing.featuresPersonalizationTitle },
  ];

  const legalLinks = [
    { href: "/legal/privacy", label: t.common.privacy },
    { href: "/legal/terms", label: t.common.terms },
    { href: "/legal/notices", label: t.common.legalNotices },
  ];

  const backLink = (
    <Link
      href="/"
      className="group inline-flex items-center gap-2 text-sm text-gray-600 transition-colors duration-200 hover:text-warm-orange"
    >
      <svg aria-hidden className="h-4 w-4 transition-transform group-hover:-translate-x-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
      </svg>
      {t.common.back}
    </Link>
  );

  // Only render the login page if user is definitely NOT authenticated
  return (
    // The ambient background is painted by the shared `posty-soft-welcome`
    // class — the same fixed gradient used inside /app, so the login page
    // reads as the same "room" the user enters after authenticating.
    <div className="posty-soft-welcome min-h-[100dvh] overflow-x-hidden">
      {/* One responsive shell and ONE AuthPanel instance: below `lg` the form
          is a centred card on the gradient; from `lg` up, the brand column
          appears on the left and the form moves onto a solid white sheet.
          A single instance keeps typed values when a tablet is rotated and
          gives password managers a single form. */}
      <div className="fixed inset-0 z-10 flex">
        {/* Brand column — desktop only, never scrolls */}
        <aside className="relative hidden w-[48%] shrink-0 flex-col justify-center overflow-hidden px-12 lg:flex xl:w-1/2 xl:px-20">
          <div className="absolute left-8 top-7 xl:left-10">{backLink}</div>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.05, ease: smoothEase }}
            className="mx-auto w-full max-w-[500px]"
          >
            <div className="flex items-center gap-3.5">
              <img
                src="/logo.png"
                alt=""
                className="h-14 w-14 rounded-2xl shadow-[0_14px_32px_-12px_rgba(248,147,93,0.8)] ring-1 ring-white/70"
              />
              <p className="text-silver-solid text-[28px] font-bold leading-none tracking-[-0.03em]">
                Posty
              </p>
            </div>

            <div className="mt-9">
              <RotatingHero messages={t.auth.loginHeroRotator ?? []} />
            </div>

            <ul className="mt-9 space-y-3">
              {highlights.map(({ Icon, label }) => (
                <li
                  key={label}
                  className="flex items-center gap-3.5 rounded-2xl border border-white/80 bg-white/60 px-4 py-3.5 shadow-[0_10px_28px_-18px_rgba(15,17,21,0.25)] backdrop-blur-md"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-warm-orange to-warm-coral">
                    <Icon aria-hidden className="h-[18px] w-[18px] text-white/100" />
                  </span>
                  <span className="text-[15px] font-medium leading-snug text-gray-800">{label}</span>
                </li>
              ))}
            </ul>
          </motion.div>
        </aside>

        {/* Form column — the only scroll container (PWA / Capacitor safe) */}
        <div
          className="relative min-w-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain lg:my-3 lg:mr-3 lg:rounded-[28px] lg:bg-white lg:shadow-[0_30px_80px_-30px_rgba(15,17,21,0.28)]"
          style={{
            paddingTop: "max(env(safe-area-inset-top, 0px), 8px)",
            paddingBottom: "max(env(safe-area-inset-bottom, 0px), 8px)",
          }}
          data-allow-scroll
        >
          <div className="flex min-h-full flex-col px-4 sm:px-6 lg:px-10">
            {/* Back link — below `lg`, where the brand column is hidden */}
            <div className="flex shrink-0 items-center py-1 lg:hidden">{backLink}</div>

            {/* `flex-1` + `justify-center`: once the signup form outgrows the
                viewport the column simply grows and scrolls, so nothing ever
                becomes unreachable above the fold. */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.1, ease: smoothEase }}
              className="flex flex-1 flex-col items-center justify-center py-2"
            >
              <div className="w-full max-w-[440px] rounded-3xl border border-white bg-white/90 px-5 py-[clamp(16px,3.2dvh,36px)] shadow-[0_24px_56px_-24px_rgba(15,17,21,0.28)] sm:px-8 lg:max-w-[400px] lg:rounded-none lg:border-0 lg:bg-transparent lg:px-0 lg:shadow-none">
                <AuthPanel initialMode={initialMode} onSuccess={() => {}} />
              </div>
            </motion.div>

            <div className="flex shrink-0 flex-wrap justify-center gap-x-5 gap-y-1 py-1 text-xs text-gray-500 [@media(max-height:700px)]:hidden lg:[@media(max-height:700px)]:flex">
              {legalLinks.map(({ href, label }) => (
                <a
                  key={href}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center transition-colors duration-200 hover:text-warm-orange"
                >
                  {label}
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
