"use client";

import { Platform } from "@/types";
import { useSubscription } from "@/contexts/SubscriptionContext";
import { PlanType } from "@/lib/config/plans";
import { canUsePlatform, canPublishSimultaneously } from "@/lib/config/permissions";
import Link from "next/link";
import { Check, Lock, Plus, Zap } from "lucide-react";
import { triggerHaptic } from "@/hooks/ui/useHapticFeedback";
import { useLanguage } from "@/contexts/LanguageContext";
import toast from "@/components/ui/Toast";
import { PLATFORMS } from "./platforms-config";

// Plan badge component
function PlanBadge({ plan }: { plan: PlanType }) {
  return (
    <span className="rounded-full bg-primary/10 px-1.5 text-[9px] font-bold leading-[14px] tracking-wider text-primary">
      {plan.toUpperCase()}
    </span>
  );
}

interface PlatformSelectorProps {
  selectedPlatforms: Platform[];
  connectedPlatforms: Platform[];
  onToggle: (platform: Platform) => void;
  /** Show all platforms including locked ones */
  showAllPlatforms?: boolean;
  /** Called when the user clicks a platform that the user has plan access to but
   *  hasn't connected yet. Parent should open a connect popup. If omitted,
   *  falls back to the legacy toast hint. */
  onConnectRequest?: (platform: Platform) => void;
}

export default function PlatformSelector({
  selectedPlatforms,
  connectedPlatforms,
  onToggle,
  showAllPlatforms = true,
  onConnectRequest,
}: PlatformSelectorProps) {
  const { t } = useLanguage();
  const { subscription, currentPlan } = useSubscription();

  // Check if user can publish to multiple platforms simultaneously
  const canMultiPublish = canPublishSimultaneously(subscription);

  // Filter platforms based on showAllPlatforms prop
  const visiblePlatforms = showAllPlatforms
    ? PLATFORMS
    : PLATFORMS.filter((p) => canUsePlatform(subscription, p.id).allowed);

  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="text-[13px] font-semibold text-gray-900 dark:text-white">
          {t.publish.publishOnLabel}
        </p>
        {selectedPlatforms.length > 1 && !canMultiPublish.allowed && (
          <span className="text-[10px] text-warning">
            {t.publish.simultaneousPublish} <PlanBadge plan="max" />
          </span>
        )}
      </div>
      {/* One row on mobile, 3 × 2 in the desktop settings column */}
      <div className="grid grid-cols-6 gap-1.5 md:grid-cols-3 md:gap-2">
        {visiblePlatforms.map((platform) => {
          const hasAccess = canUsePlatform(subscription, platform.id).allowed;
          const isConnected = connectedPlatforms.includes(platform.id);
          const isSelected = selectedPlatforms.includes(platform.id);
          const isLocked = !hasAccess;

          // Determine if this platform can be toggled
          const canToggle = hasAccess && isConnected;

          // For multi-select: check if selecting this would exceed allowed
          const wouldExceedMultiPublish =
            !isSelected &&
            selectedPlatforms.length >= 1 &&
            !canMultiPublish.allowed;

          const status = isLocked
            ? platform.minPlan.toUpperCase()
            : isConnected
              ? t.publish.connected
              : t.publish.notConnected;
          const isOn = isSelected && isConnected && !isLocked;

          return (
            <button
              key={platform.id}
              type="button"
              aria-pressed={isOn}
              aria-label={`${platform.name} — ${status}`}
              title={status}
              onClick={() => {
                // Plan-locked → never offer connect, just hint about upgrade.
                if (isLocked) {
                  triggerHaptic("error");
                  toast.info(`${platform.name} nécessite un plan supérieur`);
                  return;
                }

                // Connected → toggle selection (or warn about multi-publish gate).
                if (isConnected) {
                  if (wouldExceedMultiPublish) {
                    triggerHaptic("error");
                    toast.warning("Publication multi-plateformes réservée au plan Max");
                    return;
                  }
                  triggerHaptic("selection");
                  onToggle(platform.id);
                  return;
                }

                // Not connected but accessible → ask the parent to open the
                // connect popup. Fall back to the legacy hint if no handler.
                triggerHaptic("light");
                if (onConnectRequest) {
                  onConnectRequest(platform.id);
                } else {
                  toast.info(`Connectez d'abord ${platform.name} dans les Paramètres`);
                }
              }}
              className={`relative flex min-w-0 flex-col items-center gap-1 rounded-2xl border px-0.5 py-2 transition-[border-color,background-color,box-shadow,transform] duration-200 active:scale-[0.97] md:px-1 md:py-2.5 [@media(max-height:760px)]:md:py-2 ${
                isOn
                  ? "border-primary bg-primary/[0.07] shadow-[0_0_0_1px_var(--primary)]"
                  : isLocked || !isConnected
                    ? "border-gray-100 bg-gray-50 hover:border-gray-300 dark:border-dark-border dark:bg-transparent"
                    : wouldExceedMultiPublish
                      ? "cursor-not-allowed border-gray-200 opacity-50 dark:border-dark-border"
                      : "border-gray-200 hover:border-primary/50 dark:border-dark-border"
              }`}
            >
              <span className="relative">
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-full ${platform.color} ${
                    isOn ? platform.bgColor : "bg-gray-100 dark:bg-[#2A3040]"
                  } ${isLocked || !isConnected ? "opacity-45" : ""}`}
                >
                  {platform.icon}
                </span>
                {/* State badge: selected, locked by the plan, or to connect */}
                {(isOn || isLocked || !isConnected) && (
                  <span
                    aria-hidden
                    className={`absolute -bottom-0.5 -right-1 flex h-4 w-4 items-center justify-center rounded-full ring-2 ring-white dark:ring-dark-card ${
                      isOn ? "bg-primary text-white/100" : "bg-gray-200 text-gray-600 dark:bg-[#262B35] dark:text-gray-300"
                    }`}
                  >
                    {isOn ? (
                      <Check className="h-2.5 w-2.5" strokeWidth={4} />
                    ) : isLocked ? (
                      <Lock className="h-2.5 w-2.5" strokeWidth={2.5} />
                    ) : (
                      <Plus className="h-2.5 w-2.5" strokeWidth={3} />
                    )}
                  </span>
                )}
              </span>

              <span
                className={`w-full truncate text-center text-[10px] font-medium md:text-[12px] ${
                  isLocked || !isConnected ? "text-gray-500" : "text-gray-800 dark:text-gray-100"
                }`}
              >
                {platform.name}
              </span>

              {/* Status line — desktop only; mobile relies on the badge */}
              <span className="hidden h-[14px] items-center md:flex [@media(max-height:700px)]:!hidden">
                {isLocked ? (
                  <PlanBadge plan={platform.minPlan} />
                ) : (
                  <span className={`text-[10px] ${isConnected ? "text-emerald-600 dark:text-emerald-400" : "text-gray-400"}`}>
                    {status}
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>

      {/* Upgrade hint */}
      {visiblePlatforms.some((p) => !canUsePlatform(subscription, p.id).allowed) && (
        <Link
          href="/subscription"
          className="no-min-size mt-1 flex items-center justify-center gap-1.5 py-1 text-xs font-medium text-primary hover:underline"
        >
          <Zap aria-hidden className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{t.publish.upgradeToUnlock}</span>
        </Link>
      )}
    </div>
  );
}
