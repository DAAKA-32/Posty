"use client";

import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, Sparkles } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useSubscription } from "@/contexts/SubscriptionContext";
import { completeOnboarding } from "@/lib/db/firestore";
import { trackEvent } from "@/lib/analytics/tracker";
import { OnboardingData, normalizeMultiSelect } from "@/types";
import toast from "@/components/ui/Toast";
import { usePageTitle } from "@/hooks/ui/usePageTitle";
import { useLanguage } from "@/contexts/LanguageContext";
import {
  STEP_CONFIGS,
  type StepId,
  getStepOptions,
  emptyOnboardingData,
  saveOnboardingProgress,
  loadOnboardingProgress,
  clearOnboardingProgress,
  stepDisplayValue,
} from "@/components/onboarding/flow";
import OnboardingProfilePanel, { type PanelRow } from "@/components/onboarding/OnboardingProfilePanel";
import OnboardingStepBody from "@/components/onboarding/OnboardingStepBody";
import OnboardingRecap from "@/components/onboarding/OnboardingRecap";

const smoothEase = [0.22, 1, 0.36, 1] as const;

const slideVariants = {
  enter: (direction: number) => ({ x: direction > 0 ? 40 : -40, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (direction: number) => ({ x: direction < 0 ? 40 : -40, opacity: 0 }),
};

function fillTemplate(template: string, values: Record<string, string | number>): string {
  return Object.entries(values).reduce((acc, [k, v]) => acc.replaceAll(`{${k}}`, String(v)), template);
}

function PageLoader() {
  return (
    <div className="min-h-screen onboarding-shell posty-soft-welcome flex items-center justify-center">
      <div className="w-10 h-10 border-3 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

// =============================================================================
// MAIN ONBOARDING PAGE
// =============================================================================
export default function OnboardingPage() {
  const { user, userProfile, loading, refreshUserProfile, clearOnboardingFlag } = useAuth();
  const { subscription, loading: subscriptionLoading } = useSubscription();
  const { t } = useLanguage();
  usePageTitle("onboarding");
  const router = useRouter();
  const reduced = useReducedMotion();
  // Restore saved progress from localStorage (if any)
  const savedProgress = useRef(loadOnboardingProgress());

  const [currentStep, setCurrentStep] = useState(savedProgress.current?.currentStep ?? 0);
  const [direction, setDirection] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showRecap, setShowRecap] = useState(false);
  // Furthest step reached — completed rows of the side panel jump back to it
  const [maxReachedStep, setMaxReachedStep] = useState(savedProgress.current?.currentStep ?? 0);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Read ?edit=true from URL on client only (avoids useSearchParams + Suspense hydration issues)
  // Lazy initializer runs synchronously on first render, before any useEffect
  const isExplicitEdit = useRef(
    typeof window !== "undefined"
      ? new URLSearchParams(window.location.search).get("edit") === "true"
      : false
  );

  // "Other" text fields for multi-select steps
  const [otherTexts, setOtherTexts] = useState<Record<string, string>>({});

  const [data, setData] = useState<OnboardingData>(savedProgress.current?.data ?? emptyOnboardingData());

  const hasActiveSubscription =
    subscription.status === "active" || subscription.status === "trialing";

  // Edit mode: user already completed onboarding but hasn't paid yet
  // Also true when explicitly navigated with ?edit=true from subscription page
  const isEditMode = (userProfile?.onboardingComplete === true && !hasActiveSubscription) || isExplicitEdit.current;

  // Force light mode on onboarding
  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove("dark");
    root.classList.add("light");
    root.style.colorScheme = "light";
    root.setAttribute("data-theme", "light");
  }, []);

  // Persist progress to localStorage on every step/data change
  useEffect(() => {
    if (!showRecap && !isEditMode) {
      saveOnboardingProgress(currentStep, data);
    }
  }, [currentStep, data, showRecap, isEditMode]);

  // Track the furthest step reached, and bring the new step back to the top
  useEffect(() => {
    setMaxReachedStep((m) => Math.max(m, currentStep));
    scrollRef.current?.scrollTo({ top: 0 });
  }, [currentStep]);

  // Funnel milestone: a first-time user landed on the first step (never on an
  // edit or a resumed session — those are not "starts").
  useEffect(() => {
    if (!isEditMode && !savedProgress.current) void trackEvent("onboarding_started");
  }, [isEditMode]);

  // Pre-fill onboarding data when returning to edit (handles legacy string → array migration)
  useEffect(() => {
    if (isEditMode && userProfile?.profile) {
      const profile = userProfile.profile;
      setData({
        profileType: profile.profileType || "",
        sector: normalizeMultiSelect(profile.sector),
        role: profile.role || "",
        objective: normalizeMultiSelect(profile.objective),
        targetAudience: normalizeMultiSelect(profile.targetAudience),
        communicationTone: normalizeMultiSelect(profile.communicationTone),
        publishingFrequency: profile.publishingFrequency || "",
      });
      // Every answer already exists: all steps are reachable from the side panel
      setMaxReachedStep(STEP_CONFIGS.length - 1);
    }
  }, [isEditMode, userProfile]);

  // Redirect logic — subscription-aware
  useEffect(() => {
    if (loading || subscriptionLoading) return;

    if (!user) {
      router.push("/login");
      return;
    }

    // Explicit edit mode from subscription page — NEVER redirect away
    if (isExplicitEdit.current) return;

    // Recap screen is active — never redirect away
    if (showRecap) return;

    if (userProfile?.onboardingComplete) {
      if (hasActiveSubscription) {
        // PAID user → cannot access onboarding, go to app
        router.push("/app");
      }
      // UNPAID user → stay on onboarding to edit choices
      return;
    }

    // Onboarding NOT complete → always stay on this page.
    // Never redirect to /app here — that would create a redirect loop
    // with ProtectedRoute which sends incomplete users back to /onboarding.
  }, [user, userProfile, loading, subscriptionLoading, router, showRecap, hasActiveSubscription]);

  // Enable scrolling on Onboarding page
  // Strategy: The page uses a fixed scroll container (position:fixed + overflow-y:auto)
  // so it doesn't depend on body scroll. We still add classes as fallback and remove
  // any conflicting classes from other pages/providers.
  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;

    html.classList.add("onboarding-scroll-enabled");
    body.classList.add("onboarding-scroll-enabled");

    // Remove ALL classes that could block scroll (from other pages, modals, PWA shell)
    const blocking = ["pwa-mobile", "no-scroll", "scroll-locked", "modal-open", "bottomsheet-open", "no-bounce", "page-fixed", "template-modal-open"];
    blocking.forEach(cls => {
      html.classList.remove(cls);
      body.classList.remove(cls);
    });

    return () => {
      html.classList.remove("onboarding-scroll-enabled");
      body.classList.remove("onboarding-scroll-enabled");
    };
  }, []);

  const handleSelect = (field: StepId, value: string) => {
    setData((prev) => ({ ...prev, [field]: value }));
  };

  const onboardingT = t.onboarding as unknown as Record<string, string>;
  const otherLabel = onboardingT.otherOption || "Other";

  const handleMultiToggle = (field: StepId, option: string) => {
    setData((prev) => {
      const current = (prev[field] as string[]) || [];
      if (option === otherLabel) {
        // Toggle "Other" — clear otherText when unchecking
        const hasOther = current.includes(otherLabel);
        if (hasOther) {
          setOtherTexts((ot) => ({ ...ot, [field]: "" }));
          return { ...prev, [field]: current.filter((v) => v !== otherLabel) };
        }
        return { ...prev, [field]: [...current, otherLabel] };
      }
      const exists = current.includes(option);
      return {
        ...prev,
        [field]: exists ? current.filter((v) => v !== option) : [...current, option],
      };
    });
  };

  const handleOtherText = (field: StepId, text: string) => {
    setOtherTexts((prev) => ({ ...prev, [field]: text }));
  };

  const goToStep = (index: number) => {
    if (index < 0 || index > STEP_CONFIGS.length - 1 || index === currentStep) return;
    setDirection(index > currentStep ? 1 : -1);
    setCurrentStep(index);
  };

  const handleNext = () => goToStep(currentStep + 1);
  const handleBack = () => goToStep(currentStep - 1);

  const handleSubmit = async () => {
    if (!user) return;

    setIsSubmitting(true);
    try {
      // Merge "Other" custom text into multi-select arrays before saving
      const finalData = { ...data };
      for (const [field, text] of Object.entries(otherTexts)) {
        if (text.trim() && Array.isArray(finalData[field as keyof OnboardingData])) {
          const arr = finalData[field as keyof OnboardingData] as string[];
          // Replace "Other" label with the actual custom text
          (finalData as Record<string, unknown>)[field] = arr.map((v) => v === otherLabel ? text.trim() : v);
        }
      }
      await completeOnboarding(user.uid, finalData);
      clearOnboardingProgress();

      if (isEditMode) {
        // Returning user editing their profile.
        // Whitelisted/gifted/paid users already have an active subscription —
        // skip the picker and send them back to /app. Others go to the picker.
        await refreshUserProfile();
        router.replace(hasActiveSubscription ? "/app" : "/subscription");
      } else {
        // First-time onboarding — show recap, then auto-redirect.
        // The recap's onRedirect (below) routes to /app for already-active users
        // (gifted/founder/paid) or /subscription for users still on the picker.
        // CRITICAL: Set showRecap BEFORE refreshUserProfile/clearOnboardingFlag
        // to prevent the redirect useEffect from navigating to /app during
        // intermediate renders where onboardingComplete=true but showRecap=false.
        setShowRecap(true);
        void trackEvent("onboarding_completed");
        await refreshUserProfile();
        clearOnboardingFlag();
      }
    } catch (error) {
      console.error("Onboarding error:", error);
      toast.error(t.onboarding.errorOccurred);
      setShowRecap(false);
      setIsSubmitting(false);
    }
  };

  // Post-onboarding redirect. Gifted/whitelisted/founder users (and anyone with
  // an active subscription) skip the /subscription picker and go straight to
  // /app — they already have a plan, the picker would be a dead-end.
  const handleRedirectAfterOnboarding = () => {
    router.replace(hasActiveSubscription ? "/app" : "/subscription");
  };

  const stepConfig = STEP_CONFIGS[currentStep];
  const stepOptions = getStepOptions(stepConfig, t.onboarding as unknown as Record<string, unknown>);
  const isLastStep = currentStep === STEP_CONFIGS.length - 1;
  const currentValue = data[stepConfig.id as keyof OnboardingData];
  const canProceed = stepConfig.type === "multi-select"
    ? (currentValue as string[]).length > 0 && (!(currentValue as string[]).includes(otherLabel) || (otherTexts[stepConfig.id]?.trim().length ?? 0) > 0)
    : (currentValue as string).trim().length > 0;

  // Keyboard navigation: Enter advances to the next step (or submits on the
  // last one). Ignored while a button/link has focus — Enter already activates
  // it, and advancing too would skip a step.
  const keyHandlerRef = useRef<() => void>(() => {});
  keyHandlerRef.current = () => {
    if (!canProceed || isSubmitting) return;
    if (isLastStep) void handleSubmit();
    else handleNext();
  };
  useEffect(() => {
    if (showRecap) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Enter" || e.isComposing) return;
      if ((e.target as HTMLElement | null)?.closest?.("button, a")) return;
      e.preventDefault();
      keyHandlerRef.current();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [showRecap]);

  // Rows of the side panel / recap: one per step, with the live answer
  const rows: PanelRow[] = useMemo(
    () =>
      STEP_CONFIGS.map((step) => ({
        id: step.id,
        step,
        label: onboardingT[step.recapLabelKey] ?? step.id,
        value: stepDisplayValue(data, step.id, otherLabel, otherTexts),
      })),
    [data, otherTexts, otherLabel, onboardingT],
  );

  const userName = user?.displayName || user?.email?.split("@")[0] || t.onboarding.defaultUser;
  const firstName = userName.split(" ")[0];

  const handleJump = useCallback(
    (index: number) => goToStep(index),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [currentStep],
  );

  if (loading || subscriptionLoading || !user) {
    return <PageLoader />;
  }

  // Render guard: user already completed onboarding with active subscription.
  // Show loader instead of onboarding form while the useEffect redirect to /app fires.
  // This prevents any visual flash of the onboarding UI for existing users.
  if (
    userProfile?.onboardingComplete &&
    hasActiveSubscription &&
    !isExplicitEdit.current &&
    !showRecap
  ) {
    return <PageLoader />;
  }

  const logo = (
    <Link href="/" className="inline-flex items-center gap-2.5" aria-label="Posty">
      <Image src="/logo.png" alt="" width={36} height={36} className="h-9 w-9 rounded-xl" />
      <span translate="no" className="notranslate text-lg font-bold text-gray-900">Posty</span>
    </Link>
  );

  const stepLabel = `${t.onboarding.step} ${currentStep + 1} ${t.onboarding.of} ${STEP_CONFIGS.length}`;
  const selectedCount = stepConfig.type === "multi-select" ? (currentValue as string[]).length : 0;
  const StepIcon = stepConfig.icon;

  return (
    <div className="fixed inset-0 overflow-hidden">
      <div className="onboarding-shell posty-soft-welcome flex h-full">
        {showRecap ? (
          <div className="flex min-w-0 flex-1 flex-col">
            <header className="flex shrink-0 items-center px-4 pt-[max(env(safe-area-inset-top),16px)] sm:px-8 sm:pt-6">
              {logo}
            </header>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
              <OnboardingRecap
                userName={userName}
                rows={rows}
                title={t.onboarding.recapTitle}
                subtitle={t.onboarding.recapSubtitle}
                checklist={[
                  onboardingT.recapStepSaved,
                  onboardingT.recapStepAi,
                  onboardingT.recapStepSpace,
                ]}
                redirecting={t.onboarding.recapRedirecting}
                onRedirect={handleRedirectAfterOnboarding}
              />
            </div>
          </div>
        ) : (
          <>
            {/* Desktop: the profile being built, live */}
            <OnboardingProfilePanel
              userName={userName}
              rows={rows}
              currentStep={currentStep}
              maxReachedStep={maxReachedStep}
              onJump={handleJump}
              greeting={fillTemplate(onboardingT.greeting, { name: firstName })}
              timeEstimate={fillTemplate(onboardingT.timeEstimate, { n: STEP_CONFIGS.length })}
              previewTitle={onboardingT.previewTitle}
              previewEmpty={onboardingT.previewEmpty}
            />

            <div className="flex min-w-0 flex-1 flex-col lg:my-3 lg:mr-3">
              {/* Mobile / tablet header, on the brand backdrop */}
              <header className="flex shrink-0 items-center justify-between px-4 pb-3 pt-[max(env(safe-area-inset-top),12px)] sm:px-8 sm:pt-5 lg:hidden">
                {logo}
                <span className="text-[13px] font-semibold tabular-nums text-gray-600">
                  {currentStep + 1} / {STEP_CONFIGS.length}
                </span>
              </header>

              {/* The white sheet */}
              <div className="flex min-h-0 flex-1 flex-col rounded-t-[28px] bg-white shadow-[0_-12px_40px_-24px_rgba(15,17,21,0.25)] lg:rounded-[28px] lg:shadow-[0_30px_80px_-30px_rgba(15,17,21,0.28)]">
                {/* Progress */}
                <div className="shrink-0 px-5 pt-5 sm:px-8 lg:px-12 lg:pt-7">
                  <div className="mx-auto w-full max-w-[560px]">
                    <div
                      role="progressbar"
                      aria-label={stepLabel}
                      aria-valuemin={1}
                      aria-valuemax={STEP_CONFIGS.length}
                      aria-valuenow={currentStep + 1}
                      className="flex gap-1.5"
                    >
                      {STEP_CONFIGS.map((step, i) => (
                        <div key={step.id} className="h-1.5 flex-1 overflow-hidden rounded-full bg-gray-100">
                          <motion.div
                            className="h-full rounded-full bg-primary"
                            initial={false}
                            animate={{ width: i <= currentStep ? "100%" : "0%" }}
                            transition={{ duration: reduced ? 0 : 0.4, ease: smoothEase }}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Question + answers — the only scrolling region */}
                <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 sm:px-8 lg:px-12">
                  <div className="mx-auto w-full max-w-[560px] py-[clamp(16px,3.5dvh,36px)]">
                    <AnimatePresence mode="wait" custom={direction} initial={false}>
                      <motion.div
                        key={currentStep}
                        custom={direction}
                        variants={slideVariants}
                        initial="enter"
                        animate="center"
                        exit="exit"
                        transition={{ duration: reduced ? 0 : 0.3, ease: smoothEase }}
                      >
                        <div className="mb-[clamp(16px,3dvh,28px)]">
                          <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-[12px] font-semibold text-primary">
                            <StepIcon aria-hidden className="h-3.5 w-3.5" />
                            <span className="lg:hidden">{onboardingT[stepConfig.recapLabelKey]}</span>
                            <span className="hidden lg:inline">{stepLabel}</span>
                          </p>
                          <h1 className="text-balance text-[26px] font-bold leading-[1.15] tracking-[-0.02em] text-gray-900 sm:text-[30px]">
                            {onboardingT[stepConfig.titleKey]}
                          </h1>
                          <p className="mt-2 text-[15px] leading-relaxed text-gray-500">
                            {onboardingT[stepConfig.subtitleKey]}
                            {stepConfig.type === "multi-select" && (
                              <span className="text-primary"> · {onboardingT.multiSelectHint}</span>
                            )}
                          </p>
                        </div>

                        <OnboardingStepBody
                          step={stepConfig}
                          options={stepOptions}
                          value={currentValue as string | string[]}
                          otherLabel={otherLabel}
                          otherText={otherTexts[stepConfig.id] || ""}
                          inputPlaceholder={onboardingT.rolePlaceholderHint}
                          otherPlaceholder={onboardingT.otherPlaceholder || "..."}
                          onSelect={(v) => handleSelect(stepConfig.id, v)}
                          onToggle={(v) => handleMultiToggle(stepConfig.id, v)}
                          onOtherText={(v) => handleOtherText(stepConfig.id, v)}
                        />

                        <p className="mt-6 flex items-start gap-2 text-[12.5px] leading-relaxed text-gray-500">
                          <Sparkles aria-hidden className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                          <span>{onboardingT.aiInfoNote}</span>
                        </p>
                      </motion.div>
                    </AnimatePresence>
                  </div>
                </div>

                {/* Navigation — always visible below the scrolling area */}
                <div className="shrink-0 border-t border-gray-100 px-5 pb-[max(env(safe-area-inset-bottom),14px)] pt-3.5 sm:px-8 lg:px-12">
                  <div className="mx-auto flex w-full max-w-[560px] items-center gap-3">
                    {currentStep > 0 && (
                      <button
                        type="button"
                        onClick={handleBack}
                        className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 text-sm font-medium text-gray-700 transition-colors duration-200 hover:bg-gray-50 focus-visible:rounded-xl"
                      >
                        <ArrowLeft aria-hidden className="h-4 w-4" />
                        <span className="max-[380px]:sr-only">{t.onboarding.back}</span>
                      </button>
                    )}

                    <div className="hidden min-w-0 flex-1 items-center justify-end gap-3 text-[12.5px] text-gray-400 sm:flex">
                      {selectedCount > 0 && (
                        <span className="font-medium text-gray-500">
                          {fillTemplate(onboardingT.selectedCount, { n: selectedCount })}
                        </span>
                      )}
                      {canProceed && (
                        <span className="hidden items-center gap-1.5 lg:inline-flex">
                          <kbd className="rounded-md border border-gray-200 bg-gray-50 px-1.5 py-0.5 font-sans text-[11px] font-medium text-gray-500">
                            ↵
                          </kbd>
                          {onboardingT.pressEnter}
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={isLastStep ? handleSubmit : handleNext}
                      disabled={!canProceed || isSubmitting}
                      className={`inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl px-6 text-sm font-semibold transition-colors duration-200 focus-visible:rounded-xl sm:flex-none sm:min-w-[160px] ${
                        canProceed && !isSubmitting
                          ? "bg-primary text-white shadow-[0_10px_24px_-12px_rgba(248,147,93,0.95)] hover:bg-primary-hover"
                          : "cursor-not-allowed bg-gray-100 text-gray-400"
                      }`}
                    >
                      {isSubmitting ? (
                        <>
                          <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                          <span>{t.onboarding.saving}</span>
                        </>
                      ) : (
                        <>
                          <span>{isLastStep ? t.onboarding.finish : t.onboarding.next}</span>
                          {!isLastStep && <ArrowRight aria-hidden className="h-4 w-4" />}
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
