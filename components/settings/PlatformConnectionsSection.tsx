"use client";

import { useState, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useScrollLock } from "@/hooks/ui/useScrollLock";
import { useAuth } from "@/contexts/AuthContext";
import { useSubscription } from "@/contexts/SubscriptionContext";
import { useLinkedIn } from "@/contexts/LinkedInContext";
import { useFacebook } from "@/contexts/FacebookContext";
import { useThreads } from "@/contexts/ThreadsContext";
import { useBluesky } from "@/contexts/BlueskyContext";
import { useMastodon } from "@/contexts/MastodonContext";
import { useDiscord } from "@/contexts/DiscordContext";
import { useX } from "@/contexts/XContext";
import { useInstagram } from "@/contexts/InstagramContext";
import { useReddit } from "@/contexts/RedditContext";
import { useThreadsz } from "@/contexts/ThreadszContext";
import { useLanguage } from "@/contexts/LanguageContext";
import Button from "@/components/ui/Button";
import { LinkedInIcon } from "@/components/linkedin/LinkedInConnectButton";
import LinkedInDisconnectModal from "@/components/linkedin/LinkedInDisconnectModal";
import BlueskyConnectModal from "@/components/bluesky/BlueskyConnectModal";
import MastodonConnectModal from "@/components/mastodon/MastodonConnectModal";
import { BlueskyIcon, MastodonIcon, DiscordIcon } from "@/components/publish/platform-icons";
import { isTokenExpired } from "@/lib/platforms/linkedin";
import { PLATFORM_INFO, Platform, PlanType, getMaxPlatformConnections } from "@/lib/config/plans";
import { canUsePlatform, canConnectPlatform, getAllPlatformsAccessStatus } from "@/lib/config/permissions";
import Link from "next/link";
import { isPlatformVisible } from "@/lib/config/hidden-platforms";

// Platform icon colors for Tailwind classes
const platformColors: Record<Platform, { text: string; bg: string }> = {
  linkedin: { text: "text-[#0A66C2]", bg: "bg-[#0A66C2]/15" },
  threads: { text: "text-black dark:text-white", bg: "bg-black/10 dark:bg-white/15" },
  facebook: { text: "text-[#1877F2]", bg: "bg-[#1877F2]/15" },
  bluesky: { text: "text-[#0085FF]", bg: "bg-[#0085FF]/15" },
  mastodon: { text: "text-[#6364FF]", bg: "bg-[#6364FF]/15" },
  discord: { text: "text-[#5865F2]", bg: "bg-[#5865F2]/15" },
  x: { text: "text-black dark:text-white", bg: "bg-black/10 dark:bg-white/15" },
  instagram: { text: "text-[#E1306C]", bg: "bg-[#E1306C]/15" },
  reddit: { text: "text-[#FF4500]", bg: "bg-[#FF4500]/15" },
  threadsz: { text: "text-black dark:text-white", bg: "bg-black/10 dark:bg-white/15" },
};

// Platform icons
const PlatformIcons: Record<Platform, React.FC<{ className?: string }>> = {
  linkedin: LinkedInIcon,
  threads: ({ className }) => (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M12.186 24h-.007c-3.581-.024-6.334-1.205-8.184-3.509C2.35 18.44 1.5 15.586 1.472 12.01v-.017c.03-3.579.879-6.43 2.525-8.482C5.845 1.205 8.6.024 12.18 0h.014c2.746.02 5.043.725 6.826 2.098 1.677 1.29 2.858 3.13 3.509 5.467l-2.04.569c-1.104-3.96-3.898-5.984-8.304-6.015-2.91.022-5.11.936-6.54 2.717C4.307 6.504 3.616 8.914 3.589 12c.027 3.086.718 5.496 2.057 7.164 1.43 1.783 3.631 2.698 6.54 2.717 2.623-.02 4.358-.631 5.8-2.045 1.647-1.613 1.618-3.593 1.09-4.798-.31-.71-.873-1.3-1.634-1.75-.192 1.352-.622 2.446-1.284 3.272-.886 1.102-2.14 1.704-3.73 1.79-1.202.065-2.361-.218-3.259-.801-1.063-.689-1.685-1.74-1.752-2.96-.065-1.187.408-2.26 1.33-3.017.88-.724 2.107-1.138 3.552-1.199 1.07-.044 2.064.068 2.967.315-.024-1.058-.175-1.878-.453-2.45-.354-.73-.942-1.1-1.746-1.1h-.075c-.596.02-1.09.218-1.468.591-.33.326-.53.77-.59 1.318l-2.07-.248c.101-.886.476-1.653 1.084-2.22.71-.662 1.652-1.013 2.723-1.054h.11c1.387 0 2.467.522 3.213 1.552.637.88.975 2.106 1.005 3.648v.156c1.145.504 2.06 1.265 2.652 2.226.756 1.227.911 2.759.436 4.313-.59 1.93-1.776 3.404-3.438 4.267-1.457.756-3.24 1.156-5.3 1.19zm-1.042-6.594c-.036 0-.072 0-.108.002-.982.053-1.74.358-2.19.882-.403.47-.583 1.04-.549 1.686.044.822.457 1.397 1.127 1.83.618.4 1.42.583 2.198.543 1.122-.06 1.98-.46 2.546-1.166.49-.61.82-1.49.954-2.553-.946-.326-2.024-.485-3.123-.485-.288 0-.576.013-.855.038v.223z" />
    </svg>
  ),
  facebook: ({ className }) => (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
    </svg>
  ),
  bluesky: BlueskyIcon,
  mastodon: MastodonIcon,
  discord: DiscordIcon,
  x: ({ className }) => (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  ),
  instagram: ({ className }) => (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zm0 10.162a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" />
    </svg>
  ),
  reddit: ({ className }) => (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm5.01 4.744c.688 0 1.25.561 1.25 1.249a1.25 1.25 0 01-2.498.056l-2.597-.547-.8 3.747c1.824.07 3.48.632 4.674 1.488.308-.309.73-.491 1.207-.491.968 0 1.754.786 1.754 1.754 0 .716-.435 1.333-1.01 1.614a3.111 3.111 0 01.042.52c0 2.694-3.13 4.87-7.004 4.87-3.874 0-7.004-2.176-7.004-4.87 0-.183.015-.366.043-.534A1.748 1.748 0 014.028 12.5c0-.968.786-1.754 1.754-1.754.463 0 .898.196 1.207.49 1.207-.883 2.878-1.43 4.744-1.487l.885-4.182a.342.342 0 01.14-.197.35.35 0 01.238-.042l2.906.617a1.214 1.214 0 011.108-.701zM9.25 12C8.561 12 8 12.562 8 13.25c0 .687.561 1.248 1.25 1.248.687 0 1.248-.561 1.248-1.249 0-.688-.561-1.249-1.249-1.249zm5.5 0c-.687 0-1.248.561-1.248 1.25 0 .687.561 1.248 1.249 1.248.688 0 1.249-.561 1.249-1.249 0-.687-.562-1.249-1.25-1.249zm-5.466 3.99a.327.327 0 00-.231.094.33.33 0 000 .463c.842.842 2.484.913 2.961.913.477 0 2.105-.056 2.961-.913a.361.361 0 00.029-.463.33.33 0 00-.464 0c-.547.533-1.684.73-2.512.73-.828 0-1.979-.196-2.512-.73a.326.326 0 00-.232-.095z" />
    </svg>
  ),
  threadsz: ({ className }) => (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M12.186 24h-.007c-3.581-.024-6.334-1.205-8.184-3.509C2.35 18.44 1.5 15.586 1.472 12.01v-.017c.03-3.579.879-6.43 2.525-8.482C5.845 1.205 8.6.024 12.18 0h.014c2.746.02 5.043.725 6.826 2.098 1.677 1.29 2.858 3.13 3.509 5.467l-2.04.569c-1.104-3.96-3.898-5.984-8.304-6.015-2.91.022-5.11.936-6.54 2.717C4.307 6.504 3.616 8.914 3.589 12c.027 3.086.718 5.496 2.057 7.164 1.43 1.783 3.631 2.698 6.54 2.717 2.623-.02 4.358-.631 5.8-2.045 1.647-1.613 1.618-3.593 1.09-4.798-.31-.71-.873-1.3-1.634-1.75-.192 1.352-.622 2.446-1.284 3.272-.886 1.102-2.14 1.704-3.73 1.79-1.202.065-2.361-.218-3.259-.801-1.063-.689-1.685-1.74-1.752-2.96-.065-1.187.408-2.26 1.33-3.017.88-.724 2.107-1.138 3.552-1.199 1.07-.044 2.064.068 2.967.315-.024-1.058-.175-1.878-.453-2.45-.354-.73-.942-1.1-1.746-1.1h-.075c-.596.02-1.09.218-1.468.591-.33.326-.53.77-.59 1.318l-2.07-.248c.101-.886.476-1.653 1.084-2.22.71-.662 1.652-1.013 2.723-1.054h.11c1.387 0 2.467.522 3.213 1.552.637.88.975 2.106 1.005 3.648v.156c1.145.504 2.06 1.265 2.652 2.226.756 1.227.911 2.759.436 4.313-.59 1.93-1.776 3.404-3.438 4.267-1.457.756-3.24 1.156-5.3 1.19zm-1.042-6.594c-.036 0-.072 0-.108.002-.982.053-1.74.358-2.19.882-.403.47-.583 1.04-.549 1.686.044.822.457 1.397 1.127 1.83.618.4 1.42.583 2.198.543 1.122-.06 1.98-.46 2.546-1.166.49-.61.82-1.49.954-2.553-.946-.326-2.024-.485-3.123-.485-.288 0-.576.013-.855.038v.223z" />
    </svg>
  ),
};

// Platform profile avatar with error fallback
function PlatformProfileAvatar({
  src,
  name,
  platform,
  userPhotoURL,
  onRefresh,
}: {
  src?: string;
  name: string;
  platform: Platform;
  userPhotoURL?: string | null;
  onRefresh?: () => Promise<string | null>;
}) {
  const [imgError, setImgError] = useState(false);
  const refreshedRef = useRef(false);
  const colors = platformColors[platform];
  const Icon = PlatformIcons[platform];

  // LinkedIn CDN URLs are signed and expire. On first image error, try to
  // fetch a fresh URL from the platform API before showing the initial fallback.
  const handleError = useCallback(async () => {
    if (onRefresh && !refreshedRef.current) {
      refreshedRef.current = true;
      const fresh = await onRefresh();
      if (fresh) return; // context updates `src` → React will re-render with new URL
    }
    setImgError(true);
  }, [onRefresh]);

  // Try: 1) platform profilePicture, 2) user's auth photoURL, 3) initial fallback
  const photoUrl = !imgError && src ? src : null;
  const fallbackUrl = !photoUrl && userPhotoURL ? userPhotoURL : null;

  if (photoUrl) {
    return (
      <img
        src={photoUrl}
        alt={name}
        className="w-8 h-8 rounded-full object-cover border-2 border-gray-200 dark:border-dark-border"
        onError={handleError}
        referrerPolicy="no-referrer"
      />
    );
  }

  if (fallbackUrl) {
    return (
      <img
        src={fallbackUrl}
        alt={name}
        className="w-8 h-8 rounded-full object-cover border-2 border-gray-200 dark:border-dark-border"
        onError={(e) => {
          // If even the fallback fails, replace with initial
          (e.target as HTMLImageElement).style.display = "none";
          (e.target as HTMLImageElement).nextElementSibling?.classList.remove("hidden");
        }}
        referrerPolicy="no-referrer"
      />
    );
  }

  // Final fallback: colored circle with initial letter
  const initial = name?.charAt(0)?.toUpperCase() || "?";
  return (
    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${colors.bg} border-2 border-gray-200 dark:border-dark-border`}>
      <span className={`text-sm font-semibold ${colors.text}`}>{initial}</span>
    </div>
  );
}

// Animation variants
const smoothEase = [0.22, 1, 0.36, 1] as const;

const sectionVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: smoothEase },
  },
};

const itemVariants = {
  hidden: { opacity: 0, x: -10 },
  visible: { opacity: 1, x: 0, transition: { duration: 0.3, ease: smoothEase } },
};

// Plan badge component
function PlanBadge({ plan, className = "" }: { plan: PlanType; className?: string }) {
  const colors: Record<string, string> = {
    pro: "bg-primary/10 text-primary border-primary/20",
    max: "bg-accent/10 text-accent border-accent/20",
  };

  const labels: Record<string, string> = {
    pro: "Pro",
    max: "Max",
  };

  return (
    <span className={`px-2 py-0.5 text-xs font-medium rounded-md border ${colors[plan] || "bg-text-muted/10 text-text-muted border-text-muted/20"} ${className}`}>
      {labels[plan] || plan}
    </span>
  );
}

// Connection status indicator — rendered as a solid pill so the state reads
// at a glance: GREEN "Connected", RED "Not connected", AMBER "Session expired".
function ConnectionStatus({ connected, tokenValid, t }: { connected: boolean; tokenValid: boolean; t: any }) {
  const pill =
    "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border whitespace-nowrap";

  if (!connected) {
    return (
      <span className={`${pill} bg-gray-500/[0.06] text-gray-500 dark:text-gray-400 border-gray-500/15`}>
        <span className="w-1.5 h-1.5 rounded-full bg-gray-400" />
        {t.settings.notConnected}
      </span>
    );
  }

  if (!tokenValid) {
    return (
      <span className={`${pill} bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20`}>
        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
        {t.settings.sessionExpired}
      </span>
    );
  }

  return (
    <motion.span
      initial={{ scale: 0.85, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className={`${pill} bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20`}
    >
      <motion.span
        animate={{ scale: [1, 1.25, 1], opacity: [1, 0.65, 1] }}
        transition={{ duration: 2, repeat: Infinity }}
        className="w-1.5 h-1.5 rounded-full bg-emerald-500"
      />
      {t.settings.connected}
    </motion.span>
  );
}

export default function PlatformConnectionsSection() {
  const { t } = useLanguage();
  const { user } = useAuth();
  const { currentPlan, subscription } = useSubscription();
  const {
    connection: linkedInConnection,
    connectLinkedIn,
    disconnectLinkedIn,
    isLoading: linkedInLoading,
    refreshProfilePhoto: refreshLinkedInPhoto,
  } = useLinkedIn();
  const {
    connection: facebookConnection,
    isTokenValid: facebookTokenValid,
    isLoading: facebookLoading,
    connectFacebook,
    disconnectFacebook,
    profileName: facebookProfileName,
    profilePicture: facebookProfilePicture,
  } = useFacebook();
  const {
    connection: threadsConnection,
    isTokenValid: threadsTokenValid,
    isLoading: threadsLoading,
    connectThreads,
    disconnectThreads,
    profileName: threadsProfileName,
    profilePicture: threadsProfilePicture,
    username: threadsUsername,
  } = useThreads();
  const {
    connection: blueskyConnection,
    isLoading: blueskyLoading,
    disconnectBluesky,
    handle: blueskyHandle,
  } = useBluesky();
  const {
    connection: mastodonConnection,
    isLoading: mastodonLoading,
    disconnectMastodon,
    acct: mastodonAcct,
  } = useMastodon();
  const {
    connection: discordConnection,
    isLoading: discordLoading,
    connectDiscord,
    disconnectDiscord,
    webhookName: discordWebhookName,
  } = useDiscord();
  const {
    connection: xConnection,
    isLoading: xLoading,
    connectX,
    disconnectX,
    username: xUsername,
    profilePicture: xProfilePicture,
  } = useX();
  const {
    connection: instagramConnection,
    isLoading: instagramLoading,
    connectInstagram,
    disconnectInstagram,
    username: instagramUsername,
    profilePicture: instagramProfilePicture,
  } = useInstagram();
  const {
    connection: redditConnection,
    isLoading: redditLoading,
    connectReddit,
    disconnectReddit,
    username: redditUsername,
    profilePicture: redditProfilePicture,
  } = useReddit();
  const {
    connection: threadszConnection,
    isLoading: threadszLoading,
    connectThreadsz,
    disconnectThreadsz,
    username: threadszUsername,
    profilePicture: threadszProfilePicture,
  } = useThreadsz();

  const [showLinkedInDisconnectModal, setShowLinkedInDisconnectModal] = useState(false);
  const [showFacebookDisconnectConfirm, setShowFacebookDisconnectConfirm] = useState(false);
  const [showThreadsDisconnectConfirm, setShowThreadsDisconnectConfirm] = useState(false);
  const [showBlueskyConnectModal, setShowBlueskyConnectModal] = useState(false);
  const [showBlueskyDisconnectConfirm, setShowBlueskyDisconnectConfirm] = useState(false);
  const [showMastodonConnectModal, setShowMastodonConnectModal] = useState(false);
  const [showMastodonDisconnectConfirm, setShowMastodonDisconnectConfirm] = useState(false);
  const [showDiscordDisconnectConfirm, setShowDiscordDisconnectConfirm] = useState(false);
  const [showXDisconnectConfirm, setShowXDisconnectConfirm] = useState(false);
  const [showInstagramDisconnectConfirm, setShowInstagramDisconnectConfirm] = useState(false);
  const [showRedditDisconnectConfirm, setShowRedditDisconnectConfirm] = useState(false);
  const [showThreadszDisconnectConfirm, setShowThreadszDisconnectConfirm] = useState(false);
  // Accordion: which platform row is expanded (single-open). null = all collapsed.
  const [expandedPlatform, setExpandedPlatform] = useState<Platform | null>(null);
  useScrollLock(
    showFacebookDisconnectConfirm ||
      showThreadsDisconnectConfirm ||
      showBlueskyDisconnectConfirm ||
      showMastodonDisconnectConfirm ||
      showDiscordDisconnectConfirm ||
      showXDisconnectConfirm ||
      showInstagramDisconnectConfirm ||
      showRedditDisconnectConfirm ||
      showThreadszDisconnectConfirm
  );

  // Get all platforms access status
  const platformsStatus = getAllPlatformsAccessStatus(subscription);

  // LinkedIn specific checks
  const linkedInTokenValid = linkedInConnection
    ? !isTokenExpired(linkedInConnection.expiresAt.toDate())
    : false;

  // Count connected platforms
  const connectedCount =
    (linkedInConnection ? 1 : 0) +
    (facebookConnection ? 1 : 0) +
    (threadsConnection ? 1 : 0) +
    (blueskyConnection ? 1 : 0) +
    (mastodonConnection ? 1 : 0) +
    (discordConnection ? 1 : 0) +
    (xConnection ? 1 : 0) +
    (instagramConnection ? 1 : 0) +
    (redditConnection ? 1 : 0) +
    (threadszConnection ? 1 : 0);

  // Get max connections for current plan
  const connectionResult = canConnectPlatform(subscription, connectedCount);

  const handleLinkedInDisconnect = async () => {
    await disconnectLinkedIn();
    setShowLinkedInDisconnectModal(false);
  };

  const handleFacebookDisconnect = async () => {
    await disconnectFacebook();
    setShowFacebookDisconnectConfirm(false);
  };

  const handleThreadsDisconnect = async () => {
    await disconnectThreads();
    setShowThreadsDisconnectConfirm(false);
  };

  const handleBlueskyDisconnect = async () => {
    await disconnectBluesky();
    setShowBlueskyDisconnectConfirm(false);
  };

  const handleMastodonDisconnect = async () => {
    await disconnectMastodon();
    setShowMastodonDisconnectConfirm(false);
  };

  const handleDiscordDisconnect = async () => {
    await disconnectDiscord();
    setShowDiscordDisconnectConfirm(false);
  };

  const handleXDisconnect = async () => {
    await disconnectX();
    setShowXDisconnectConfirm(false);
  };

  const handleInstagramDisconnect = async () => {
    await disconnectInstagram();
    setShowInstagramDisconnectConfirm(false);
  };

  const handleRedditDisconnect = async () => {
    await disconnectReddit();
    setShowRedditDisconnectConfirm(false);
  };

  const handleThreadszDisconnect = async () => {
    await disconnectThreadsz();
    setShowThreadszDisconnectConfirm(false);
  };

  // Render platform card
  //
  // STABLE LAYOUT: every card uses a 3-zone flex column with a fixed
  // baseline height. This guarantees that "Connect", "Reconnect" and
  // "Disconnect" buttons remain pixel-aligned across all rows of the grid
  // regardless of state (loading, connected, session expired, etc.).
  //
  //   ┌────────────────────────────────────┐
  //   │ Zone 1 — Header (icon + meta)      │  fixed
  //   ├────────────────────────────────────┤
  //   │ Zone 2 — Body (flex-1, centered)   │  absorbs height variance
  //   │   • status + profile info          │
  //   ├────────────────────────────────────┤
  //   │ Zone 3 — Action footer             │  always present
  //   │   • Connect / Reconnect / Disconnect│
  //   └────────────────────────────────────┘
  const renderPlatformCard = (platform: Platform) => {
    const info = PLATFORM_INFO[platform];
    const Icon = PlatformIcons[platform];
    const colors = platformColors[platform];
    const access = platformsStatus.find(p => p.platform === platform);
    const hasAccess = access?.hasAccess ?? false;
    const requiredPlan = info.minPlan;

    const isConnected =
      platform === "linkedin" ? !!linkedInConnection
      : platform === "facebook" ? !!facebookConnection
      : platform === "threads" ? !!threadsConnection
      : platform === "bluesky" ? !!blueskyConnection
      : platform === "mastodon" ? !!mastodonConnection
      : platform === "discord" ? !!discordConnection
      : platform === "x" ? !!xConnection
      : platform === "instagram" ? !!instagramConnection
      : platform === "reddit" ? !!redditConnection
      : platform === "threadsz" ? !!threadszConnection
      : false;
    // Bluesky, Mastodon and Discord have no UI-visible token expiration: their
    // publish routes either auto-refresh (Bluesky) or use long-lived tokens
    // (Mastodon personal access token, Discord webhook URL).
    const isTokenValid =
      platform === "linkedin" ? linkedInTokenValid
      : platform === "facebook" ? facebookTokenValid
      : platform === "threads" ? threadsTokenValid
      : platform === "bluesky" ? true
      : platform === "mastodon" ? true
      : platform === "discord" ? true
      // X + Instagram + Reddit routes go through Zernio — token lifecycle is
      // managed server-side by Zernio, the local doc has no expiry to track.
      : platform === "x" ? true
      : platform === "instagram" ? true
      : platform === "reddit" ? true
      : platform === "threadsz" ? true
      : false;
    const connectionData =
      platform === "linkedin" ? linkedInConnection
      : platform === "facebook" ? facebookConnection
      : platform === "threads" ? threadsConnection
      : platform === "bluesky"
        ? blueskyConnection
          ? {
              profileName: blueskyConnection.profileName || blueskyConnection.handle,
              profilePicture: blueskyConnection.profilePicture,
              username: blueskyConnection.handle,
            }
          : null
      : platform === "mastodon"
        ? mastodonConnection
          ? {
              profileName: mastodonConnection.profileName || mastodonConnection.username,
              profilePicture: mastodonConnection.profilePicture,
              username: mastodonConnection.acct,
            }
          : null
      : platform === "discord"
        ? discordConnection
          ? {
              profileName: discordConnection.webhookName || "Discord webhook",
              profilePicture: discordConnection.webhookAvatar,
              username: discordConnection.channelId || undefined,
            }
          : null
      : platform === "x"
        ? xConnection
          ? {
              profileName: xUsername || "X",
              profilePicture: xProfilePicture ?? undefined,
              username: xUsername || undefined,
            }
          : null
      : platform === "instagram"
        ? instagramConnection
          ? {
              profileName: instagramUsername || "Instagram",
              profilePicture: instagramProfilePicture ?? undefined,
              username: instagramUsername || undefined,
            }
          : null
      : platform === "reddit"
        ? redditConnection
          ? {
              profileName: redditUsername || "Reddit",
              profilePicture: redditProfilePicture ?? undefined,
              username: redditUsername || undefined,
            }
          : null
      : platform === "threadsz"
        ? threadszConnection
          ? {
              profileName: threadszUsername || "Threads",
              profilePicture: threadszProfilePicture ?? undefined,
              username: threadszUsername || undefined,
            }
          : null
      : null;
    const isLoading =
      platform === "linkedin" ? linkedInLoading
      : platform === "facebook" ? facebookLoading
      : platform === "threads" ? threadsLoading
      : platform === "bluesky" ? blueskyLoading
      : platform === "mastodon" ? mastodonLoading
      : platform === "discord" ? discordLoading
      : platform === "x" ? xLoading
      : platform === "instagram" ? instagramLoading
      : platform === "reddit" ? redditLoading
      : platform === "threadsz" ? threadszLoading
      : false;

    // Threads, Facebook and Reddit are not self-serve for anyone: their APIs
    // need a business verification / app review we run per account. Every user
    // (whatever their plan) sees "activated on request" + a contact CTA instead
    // of a Connect button or an upgrade pitch.
    const isOnRequestPlatform =
      platform === "threads" || platform === "facebook" || platform === "reddit" || platform === "threadsz";

    // Centralised connect/disconnect dispatch — keeps the action zone tidy.
    const triggerConnect = () => {
      if (platform === "linkedin") connectLinkedIn();
      else if (platform === "facebook") connectFacebook();
      else if (platform === "threads") connectThreads();
      else if (platform === "bluesky") setShowBlueskyConnectModal(true);
      else if (platform === "mastodon") setShowMastodonConnectModal(true);
      else if (platform === "discord") connectDiscord();
      else if (platform === "x") connectX();
      else if (platform === "instagram") connectInstagram();
      else if (platform === "reddit") connectReddit();
      else if (platform === "threadsz") connectThreadsz();
    };
    const triggerDisconnect = () => {
      if (platform === "linkedin") setShowLinkedInDisconnectModal(true);
      else if (platform === "facebook") setShowFacebookDisconnectConfirm(true);
      else if (platform === "threads") setShowThreadsDisconnectConfirm(true);
      else if (platform === "bluesky") setShowBlueskyDisconnectConfirm(true);
      else if (platform === "mastodon") setShowMastodonDisconnectConfirm(true);
      else if (platform === "discord") setShowDiscordDisconnectConfirm(true);
      else if (platform === "x") setShowXDisconnectConfirm(true);
      else if (platform === "instagram") setShowInstagramDisconnectConfirm(true);
      else if (platform === "reddit") setShowRedditDisconnectConfirm(true);
      else if (platform === "threadsz") setShowThreadszDisconnectConfirm(true);
    };
    const connectLabel =
      platform === "linkedin" ? t.settings.connectLinkedIn
      : platform === "facebook" ? t.settings.connectFacebook
      : platform === "threads" ? t.settings.connectThreads
      : platform === "bluesky" ? (t.settings as any).connectBluesky ?? "Connecter Bluesky"
      : platform === "mastodon" ? (t.settings as any).connectMastodon ?? "Connecter Mastodon"
      : platform === "discord" ? (t.settings as any).connectDiscord ?? "Connecter Discord"
      : platform === "x" ? "Connecter X"
      : platform === "instagram" ? "Connecter Instagram"
      : platform === "reddit" ? "Connecter Reddit"
      : platform === "threadsz" ? "Connecter Threads"
      : t.settings.comingSoonButton;
    const reconnectLabel =
      platform === "linkedin" ? (t.linkedinErrors?.sessionExpiredAction ?? t.settings.connectLinkedIn)
      : platform === "facebook" ? t.settings.reconnectFacebook
      : platform === "threads" ? t.settings.reconnectThreads
      : connectLabel;

    const isExpanded = expandedPlatform === platform;

    // Left rail only for states that matter: live (green) or expired (amber).
    // "Not connected" is a normal state, not an error, so it gets no rail.
    const railColor =
      isOnRequestPlatform || !hasAccess || !isConnected
        ? "bg-transparent"
        : !isTokenValid
        ? "bg-amber-500/70"
        : "bg-emerald-500/70";

    // Reconnect label when the session is still healthy (generic, i18n-safe).
    const healthyReconnectLabel = (t.settings as any).reconnect ?? reconnectLabel;

    return (
      <motion.div
        key={platform}
        variants={itemVariants}
        className={`
          relative overflow-hidden rounded-xl border transition-all duration-200
          bg-gray-50 dark:bg-dark-bg
          ${isExpanded
            ? "border-primary/30 shadow-[0_2px_20px_rgba(232,147,77,0.08)]"
            : "border-gray-200 dark:border-dark-border hover:border-primary/30"}
        `}
      >
        {/* Left status accent rail — GREEN live · AMBER expired · RED off · GREY locked */}
        <span className={`absolute left-0 top-0 bottom-0 w-[3px] transition-colors duration-300 ${railColor}`} />

        {/* ── Collapsed header (click to toggle the dropdown) ───────────── */}
        <button
          type="button"
          onClick={() => setExpandedPlatform(isExpanded ? null : platform)}
          aria-expanded={isExpanded}
          className="w-full flex items-center gap-3 sm:gap-4 p-3.5 sm:p-4 pl-4 sm:pl-5 text-left"
        >
          {/* Icon / profile avatar */}
          <div className="shrink-0">
            {hasAccess && isConnected && connectionData ? (
              <PlatformProfileAvatar
                src={connectionData.profilePicture}
                name={connectionData.profileName}
                platform={platform}
                userPhotoURL={user?.photoURL}
                onRefresh={platform === "linkedin" ? refreshLinkedInPhoto : undefined}
              />
            ) : (
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${colors.bg} ${!hasAccess ? "opacity-70" : ""}`}>
                <Icon className={`w-5 h-5 ${colors.text}`} />
              </div>
            )}
          </div>

          {/* Name + plan badge (+ handle when connected) */}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 min-w-0">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-white truncate">{info.name}</h3>
              {isOnRequestPlatform ? (
                <span className="sm:hidden shrink-0 px-2 py-0.5 text-[10px] font-medium rounded-md border bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25">
                  {t.settings.onRequestBadge}
                </span>
              ) : !hasAccess && requiredPlan && requiredPlan !== "free" ? (
                <PlanBadge plan={requiredPlan} />
              ) : null}
            </div>
            {hasAccess && isConnected && connectionData && (
              <p className="text-xs text-text-muted truncate mt-0.5">
                {"username" in connectionData && (connectionData as any).username
                  ? `@${(connectionData as any).username}`
                  : connectionData.profileName}
              </p>
            )}
          </div>

          {/* Status pill + chevron */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {isLoading ? (
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                className={`w-4 h-4 border-2 border-t-transparent rounded-full ${colors.text}`}
              />
            ) : isOnRequestPlatform ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25 whitespace-nowrap">
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
                <span className="hidden sm:inline">{t.settings.onRequestStatus}</span>
              </span>
            ) : !hasAccess ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border bg-gray-500/10 text-gray-500 dark:text-gray-400 border-gray-500/20 whitespace-nowrap">
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
                <span className="hidden sm:inline">{(t.settings as any).locked ?? "Verrouillé"}</span>
              </span>
            ) : (
              <ConnectionStatus connected={isConnected} tokenValid={isTokenValid} t={t} />
            )}
            <svg
              className={`w-4 h-4 text-text-muted transition-transform duration-300 ${isExpanded ? "rotate-180" : ""}`}
              fill="none" stroke="currentColor" viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        </button>

        {/* ── Expanded panel: details + actions ─────────────────────────── */}
        <AnimatePresence initial={false}>
          {isExpanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25, ease: smoothEase }}
              className="overflow-hidden"
            >
              <div className="px-4 sm:px-5 pb-4 pt-3 ml-[3px] border-t border-gray-200 dark:border-dark-border">
                {isOnRequestPlatform ? (
                  /* Activated by our team: explanation + contact CTA (all plans) */
                  <div className="flex flex-col gap-3 pt-2">
                    <p className="text-xs text-text-muted leading-relaxed">
                      {t.settings.onRequestPlatformDesc.replace("{platform}", info.name)}
                    </p>
                    <a
                      href={`mailto:postygroup@gmail.com?subject=${encodeURIComponent(`Posty — ${info.name} activation`)}`}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-primary hover:bg-primary/90 rounded-lg transition-colors"
                    >
                      {t.settings.onRequestContactCta}
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </a>
                  </div>
                ) : !hasAccess ? (
                  /* Locked → explanation + upgrade CTA */
                  <div className="flex flex-col gap-3 pt-2">
                    <p className="text-xs text-text-muted leading-relaxed">
                      {t.settings.upgradeToUnlockPlatform}
                    </p>
                    <Link
                      href="/subscription"
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-primary hover:bg-primary/90 rounded-lg transition-colors"
                    >
                      {t.ui.viewPlans}
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </Link>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3 pt-2">
                    {/* Description */}
                    <p className="text-xs text-text-muted leading-relaxed">
                      {/* Threads / Facebook / Reddit never reach this branch:
                          they are handled by the on-request block above. */}
                      {platform === "linkedin" ? t.settings.platformLinkedinDesc : info.description}
                    </p>

                    {/* Connected profile detail card */}
                    {isConnected && connectionData && (
                      <div className="flex items-center gap-3 p-2.5 rounded-lg bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border">
                        <PlatformProfileAvatar
                          src={connectionData.profilePicture}
                          name={connectionData.profileName}
                          platform={platform}
                          userPhotoURL={user?.photoURL}
                          onRefresh={platform === "linkedin" ? refreshLinkedInPhoto : undefined}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{connectionData.profileName}</p>
                          {"username" in connectionData && (connectionData as any).username && (
                            <p className="text-xs text-text-muted truncate">@{(connectionData as any).username}</p>
                          )}
                          <div className="mt-1">
                            <ConnectionStatus connected={isConnected} tokenValid={isTokenValid} t={t} />
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Actions */}
                    {isLoading ? (
                      <div className="flex items-center gap-2">
                        <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }} className={`w-4 h-4 border-2 border-t-transparent rounded-full ${colors.text}`} />
                        <span className="text-xs text-text-muted">{t.common.loading}</span>
                      </div>
                    ) : isConnected ? (
                      <div className="flex flex-col sm:flex-row gap-2">
                        {/* Reconnect (amber-toned only when the session is expired) */}
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={triggerConnect}
                          className={`flex-1 ${!isTokenValid ? "!border-warning/40 !text-warning hover:!bg-warning/10" : ""}`}
                        >
                          <svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                          </svg>
                          {!isTokenValid ? reconnectLabel : healthyReconnectLabel}
                        </Button>
                        {/* Disconnect */}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={triggerDisconnect}
                          className="flex-1 text-text-muted hover:text-error hover:bg-error/5"
                        >
                          <svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                          </svg>
                          {t.settings.disconnect}
                        </Button>
                      </div>
                    ) : (
                      /* Not connected → primary Connect */
                      <Button variant="secondary" size="sm" onClick={triggerConnect} className="w-full">
                        <Icon className={`w-4 h-4 mr-2 ${colors.text}`} />
                        {connectLabel}
                      </Button>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    );
  };

  return (
    <>
      <motion.section
        variants={sectionVariants}
        initial="hidden"
        animate="visible"
        className="group bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border hover:border-primary/20 rounded-xl p-4 md:p-5 lg:p-6 transition-all duration-300 hover:shadow-[0_0_30px_rgba(232,147,77,0.08)]"
      >
        {/* Section Header */}
        <div className="flex items-center justify-between mb-5 lg:mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 lg:w-12 lg:h-12 rounded-xl bg-gradient-to-br from-primary/15 to-accent/10 border border-primary/20 flex items-center justify-center group-hover:shadow-glow transition-shadow duration-300">
              <svg className="w-5 h-5 lg:w-6 lg:h-6 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
              </svg>
            </div>
            <div>
              <h2 className="text-base lg:text-lg font-semibold text-gray-900 dark:text-white">{t.settings.connectedPlatforms}</h2>
              <p className="text-xs lg:text-sm text-text-muted mt-0.5">
                {t.settings.manageSocialConnections}
              </p>
            </div>
          </div>
          {/* Security Badge */}
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-emerald-500/10 border border-emerald-500/20 rounded-lg">
            <svg className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
            <span className="text-xs text-emerald-700 dark:text-emerald-400 font-medium hidden sm:inline">{t.settings.securedBadge}</span>
          </div>
        </div>

        {/* Connection Limit Info */}
        <motion.div
          variants={itemVariants}
          className="flex items-center justify-between p-3 mb-5 bg-gray-50 dark:bg-dark-bg rounded-xl border border-gray-200 dark:border-dark-border"
        >
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
              <svg className="w-4 h-4 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </div>
            <p className="text-sm text-gray-900 dark:text-white font-medium">{t.settings.connectionsUsed}</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden sm:block w-24 h-1.5 rounded-full bg-gray-200 dark:bg-dark-border overflow-hidden" aria-hidden="true">
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-500"
                style={{ width: `${Math.min(100, (connectedCount / Math.max(1, currentPlan ? getMaxPlatformConnections(currentPlan as PlanType) : 1)) * 100)}%` }}
              />
            </div>
            <p className="text-sm font-semibold text-gray-900 dark:text-white tabular-nums">
              {connectedCount}
              <span className="font-normal text-text-muted"> / {currentPlan ? getMaxPlatformConnections(currentPlan as PlanType) : 0}</span>
            </p>
          </div>
        </motion.div>

        {/* Plan Benefits Info */}
        {!currentPlan && (
          <motion.div
            variants={itemVariants}
            className="flex items-start gap-3 p-3 mb-5 bg-primary/5 border border-primary/20 rounded-xl"
          >
            <svg className="w-5 h-5 text-primary shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
            <div>
              <p className="text-sm text-gray-900 dark:text-white font-medium">{t.settings.unlockMorePlatforms}</p>
              <p className="text-xs text-text-muted mt-1">
                {t.settings.unlockMorePlatformsDesc
                  .split("{pro}")[0]}
                <span className="text-primary font-medium">Pro</span>
                {t.settings.unlockMorePlatformsDesc
                  .split("{pro}")[1]?.split("{max}")[0]}
                <span className="text-accent font-medium">Max</span>
                {t.settings.unlockMorePlatformsDesc
                  .split("{max}")[1]}
              </p>
              <Link
                href="/subscription"
                className="inline-flex items-center gap-1 mt-2 text-xs text-primary hover:text-accent transition-colors"
              >
                {t.ui.viewPlans}
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </Link>
            </div>
          </motion.div>
        )}

        {/* Platform list — stacked one under another for at-a-glance status */}
        <div className="flex flex-col gap-2.5">
          {/* Reddit is enabled (Zernio-backed, Max-only — gated via
              PLATFORM_INFO.reddit.minPlan + the plan allowedPlatforms arrays).
              X and Instagram stay omitted for now: their Zernio backend is in
              place (contexts, /api/auth/zernio/*, publish routes, scheduler
              cases) and can be re-enabled by appending them here. Keep an eye
              on Zernio's free tier (2 accounts/profile) as more get enabled. */}
          {(["linkedin", "threads", "facebook", "bluesky", "mastodon", "discord", "reddit", "threadsz"] as Platform[])
            .filter(isPlatformVisible)
            .map(renderPlatformCard)}
        </div>

        {/* Security Notice */}
        <motion.div
          variants={itemVariants}
          className="flex items-center gap-3 p-3 mt-5 bg-accent/5 border border-accent/10 rounded-xl"
        >
          <svg className="w-5 h-5 text-accent shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
          </svg>
          <p className="text-xs lg:text-sm text-text-secondary">
            {t.settings.credentialsSecurityNotice}
          </p>
        </motion.div>
      </motion.section>

      {/* LinkedIn Disconnect Modal */}
      <LinkedInDisconnectModal
        isOpen={showLinkedInDisconnectModal}
        onClose={() => setShowLinkedInDisconnectModal(false)}
        onConfirm={handleLinkedInDisconnect}
        profileName={linkedInConnection?.profileName}
      />

      {/* Facebook Disconnect Confirmation */}
      <AnimatePresence>
        {showFacebookDisconnectConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={() => setShowFacebookDisconnectConfirm(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-2xl p-6 max-w-sm w-full shadow-xl"
            >
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">{t.settings.disconnectFacebook}</h3>
              <p className="text-sm text-text-muted mb-4">
                {t.settings.disconnectFacebookConfirm.replace("{name}", facebookProfileName || "Facebook")}
              </p>
              <div className="flex gap-3">
                <Button variant="ghost" size="sm" onClick={() => setShowFacebookDisconnectConfirm(false)} className="flex-1">
                  {t.common.cancel}
                </Button>
                <Button variant="primary" size="sm" onClick={handleFacebookDisconnect} className="flex-1 !bg-error hover:!bg-error/80">
                  {t.settings.disconnect}
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Threads Disconnect Confirmation */}
      <AnimatePresence>
        {showThreadsDisconnectConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={() => setShowThreadsDisconnectConfirm(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-2xl p-6 max-w-sm w-full shadow-xl"
            >
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">{t.settings.disconnectThreads}</h3>
              <p className="text-sm text-text-muted mb-4">
                {t.settings.disconnectThreadsConfirm.replace("{name}", threadsUsername ? `@${threadsUsername}` : threadsProfileName || "Threads")}
              </p>
              <div className="flex gap-3">
                <Button variant="ghost" size="sm" onClick={() => setShowThreadsDisconnectConfirm(false)} className="flex-1">
                  {t.common.cancel}
                </Button>
                <Button variant="primary" size="sm" onClick={handleThreadsDisconnect} className="flex-1 !bg-error hover:!bg-error/80">
                  {t.settings.disconnect}
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bluesky Connect Modal */}
      <BlueskyConnectModal
        isOpen={showBlueskyConnectModal}
        onClose={() => setShowBlueskyConnectModal(false)}
      />

      {/* Bluesky Disconnect Confirmation */}
      <AnimatePresence>
        {showBlueskyDisconnectConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={() => setShowBlueskyDisconnectConfirm(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-2xl p-6 max-w-sm w-full shadow-xl"
            >
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                Déconnecter Bluesky
              </h3>
              <p className="text-sm text-text-muted mb-4">
                Voulez-vous vraiment déconnecter {blueskyHandle ? `@${blueskyHandle}` : "Bluesky"} ?
              </p>
              <div className="flex gap-3">
                <Button variant="ghost" size="sm" onClick={() => setShowBlueskyDisconnectConfirm(false)} className="flex-1">
                  {t.common.cancel}
                </Button>
                <Button variant="primary" size="sm" onClick={handleBlueskyDisconnect} className="flex-1 !bg-error hover:!bg-error/80">
                  {t.settings.disconnect}
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mastodon Connect Modal */}
      <MastodonConnectModal
        isOpen={showMastodonConnectModal}
        onClose={() => setShowMastodonConnectModal(false)}
      />

      {/* Mastodon Disconnect Confirmation */}
      <AnimatePresence>
        {showMastodonDisconnectConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={() => setShowMastodonDisconnectConfirm(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-2xl p-6 max-w-sm w-full shadow-xl"
            >
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                Déconnecter Mastodon
              </h3>
              <p className="text-sm text-text-muted mb-4">
                Voulez-vous vraiment déconnecter {mastodonAcct ? `@${mastodonAcct}` : "Mastodon"} ?
              </p>
              <div className="flex gap-3">
                <Button variant="ghost" size="sm" onClick={() => setShowMastodonDisconnectConfirm(false)} className="flex-1">
                  {t.common.cancel}
                </Button>
                <Button variant="primary" size="sm" onClick={handleMastodonDisconnect} className="flex-1 !bg-error hover:!bg-error/80">
                  {t.settings.disconnect}
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Discord uses OAuth redirect — no modal needed (the connect button
          triggers a full-page redirect to Discord). */}

      {/* Discord Disconnect Confirmation */}
      <AnimatePresence>
        {showDiscordDisconnectConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={() => setShowDiscordDisconnectConfirm(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-2xl p-6 max-w-sm w-full shadow-xl"
            >
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                Déconnecter Discord
              </h3>
              <p className="text-sm text-text-muted mb-4">
                Voulez-vous vraiment déconnecter {discordWebhookName ? `"${discordWebhookName}"` : "ce webhook Discord"} ?
              </p>
              <div className="flex gap-3">
                <Button variant="ghost" size="sm" onClick={() => setShowDiscordDisconnectConfirm(false)} className="flex-1">
                  {t.common.cancel}
                </Button>
                <Button variant="primary" size="sm" onClick={handleDiscordDisconnect} className="flex-1 !bg-error hover:!bg-error/80">
                  {t.settings.disconnect}
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* X Disconnect Confirmation — routed through Zernio so disconnect
          only removes the local mapping; the OAuth token on Zernio side
          stays attached to the user's Zernio profile until they revoke it
          from their X account settings or reconnect. */}
      <AnimatePresence>
        {showXDisconnectConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={() => setShowXDisconnectConfirm(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-2xl p-6 max-w-sm w-full shadow-xl"
            >
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                Déconnecter X
              </h3>
              <p className="text-sm text-text-muted mb-4">
                Voulez-vous vraiment déconnecter {xUsername ? `@${xUsername}` : "X"} ?
              </p>
              <div className="flex gap-3">
                <Button variant="ghost" size="sm" onClick={() => setShowXDisconnectConfirm(false)} className="flex-1">
                  {t.common.cancel}
                </Button>
                <Button variant="primary" size="sm" onClick={handleXDisconnect} className="flex-1 !bg-error hover:!bg-error/80">
                  {t.settings.disconnect}
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Instagram Disconnect Confirmation */}
      <AnimatePresence>
        {showInstagramDisconnectConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={() => setShowInstagramDisconnectConfirm(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-2xl p-6 max-w-sm w-full shadow-xl"
            >
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                Déconnecter Instagram
              </h3>
              <p className="text-sm text-text-muted mb-4">
                Voulez-vous vraiment déconnecter {instagramUsername ? `@${instagramUsername}` : "Instagram"} ?
              </p>
              <div className="flex gap-3">
                <Button variant="ghost" size="sm" onClick={() => setShowInstagramDisconnectConfirm(false)} className="flex-1">
                  {t.common.cancel}
                </Button>
                <Button variant="primary" size="sm" onClick={handleInstagramDisconnect} className="flex-1 !bg-error hover:!bg-error/80">
                  {t.settings.disconnect}
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Reddit Disconnect Confirmation */}
      <AnimatePresence>
        {showRedditDisconnectConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={() => setShowRedditDisconnectConfirm(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-2xl p-6 max-w-sm w-full shadow-xl"
            >
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                Déconnecter Reddit
              </h3>
              <p className="text-sm text-text-muted mb-4">
                Voulez-vous vraiment déconnecter {redditUsername ? `u/${redditUsername}` : "Reddit"} ?
              </p>
              <div className="flex gap-3">
                <Button variant="ghost" size="sm" onClick={() => setShowRedditDisconnectConfirm(false)} className="flex-1">
                  {t.common.cancel}
                </Button>
                <Button variant="primary" size="sm" onClick={handleRedditDisconnect} className="flex-1 !bg-error hover:!bg-error/80">
                  {t.settings.disconnect}
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Threads (Zernio) Disconnect Confirmation */}
      <AnimatePresence>
        {showThreadszDisconnectConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={() => setShowThreadszDisconnectConfirm(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-2xl p-6 max-w-sm w-full shadow-xl"
            >
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                Déconnecter Threads
              </h3>
              <p className="text-sm text-text-muted mb-4">
                Voulez-vous vraiment déconnecter {threadszUsername ? `@${threadszUsername}` : "Threads"} ?
              </p>
              <div className="flex gap-3">
                <Button variant="ghost" size="sm" onClick={() => setShowThreadszDisconnectConfirm(false)} className="flex-1">
                  {t.common.cancel}
                </Button>
                <Button variant="primary" size="sm" onClick={handleThreadszDisconnect} className="flex-1 !bg-error hover:!bg-error/80">
                  {t.settings.disconnect}
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
