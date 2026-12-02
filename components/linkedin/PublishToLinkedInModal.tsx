"use client";

import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { AlertCircle, Building2, CalendarDays, Clock, Globe, ImageIcon, Lock, Send, Users, Video, Zap } from "lucide-react";
import { stepSwap } from "@/lib/motion";
import Modal from "@/components/ui/Modal";
import BottomSheet from "@/components/ui/BottomSheet";
import Button from "@/components/ui/Button";
import UpgradeProModal from "@/components/ui/UpgradeProModal";
import ConnectPlatformPopup from "@/components/publish/ConnectPlatformPopup";
import { PLATFORMS as ALL_PLATFORMS } from "@/components/publish/platforms-config";
import { useLinkedIn } from "@/contexts/LinkedInContext";
import { LinkedInConnectionData, generateScheduledPostId } from "@/lib/db/firestore";
import { useQuota } from "@/contexts/QuotaContext";
import { useSubscription } from "@/contexts/SubscriptionContext";
import { useScheduling } from "@/contexts/SchedulingContext";
import toast from "@/components/ui/Toast";
import { useLinkedInErrorToast } from "@/components/linkedin/useLinkedInErrorToast";
import PlatformSelector from "@/components/publish/PlatformSelector";
import { Platform, SchedulablePlatform } from "@/types";
import { isSchedulablePlatform, platformDisplayName } from "@/lib/scheduling/platforms";
import { usePlatformSelection } from "@/hooks/gesture/usePlatformSelection";
import { triggerHaptic } from "@/hooks/ui/useHapticFeedback";
import { useFacebook } from "@/contexts/FacebookContext";
import { isPlatformVisible } from "@/lib/config/hidden-platforms";
import { useThreads } from "@/contexts/ThreadsContext";
import { useBluesky } from "@/contexts/BlueskyContext";
import { useMastodon } from "@/contexts/MastodonContext";
import { useDiscord } from "@/contexts/DiscordContext";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { postToLinkedInWithMedia, postToLinkedInWithVideo } from "@/lib/platforms/linkedin";
import { shouldShowFreeSignature, FREE_PLAN_SIGNATURE } from "@/lib/config/plans";
import { formatTimeLocale } from "@/components/ui/IOSTimePicker";
import PostCard from "@/components/publish/composer/PostCard";
import SegmentedControl from "@/components/publish/composer/SegmentedControl";
import SchedulePicker from "@/components/publish/composer/SchedulePicker";
import { ConfirmView, ErrorView, PublishingView, SuccessView } from "@/components/publish/composer/PublishStatus";
import FullScreenTextEditor from "@/components/publish/FullScreenTextEditor";
import { useRouter } from "next/navigation";

// Image upload constraints (match backend)
const MAX_IMAGES = 9;
const MAX_IMAGE_SIZE = 10 * 1024 * 1024; // 10 MB
const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp"];

// Video upload constraints
const MAX_VIDEO_SIZE = 200 * 1024 * 1024; // 200 MB
const ACCEPTED_VIDEO_TYPES = ["video/mp4", "video/quicktime", "video/webm"];

// Scheduling constants
const MIN_SCHEDULE_BUFFER_MINUTES = 5;

// Softer than the app default: the page stays perceptible behind the composer.
// Arbitrary values on purpose: light mode paints any `.backdrop-blur-md` white.
const BACKDROP = "bg-[rgba(17,19,24,0.5)] backdrop-blur-[10px]";

// Scheduling helpers
const getUserTimezone = (): string => Intl.DateTimeFormat().resolvedOptions().timeZone;
const getDaysShort = (t: any) => [t.scheduler.daysSun, t.scheduler.daysMon, t.scheduler.daysTue, t.scheduler.daysWed, t.scheduler.daysThu, t.scheduler.daysFri, t.scheduler.daysSat];
const getDaysFull = (t: any) => [t.scheduler.daysSundayFull, t.scheduler.daysMondayFull, t.scheduler.daysTuesdayFull, t.scheduler.daysWednesdayFull, t.scheduler.daysThursdayFull, t.scheduler.daysFridayFull, t.scheduler.daysSaturdayFull];
const getMonths = (t: any) => [t.scheduler.monthJanuary, t.scheduler.monthFebruary, t.scheduler.monthMarch, t.scheduler.monthApril, t.scheduler.monthMay, t.scheduler.monthJune, t.scheduler.monthJuly, t.scheduler.monthAugust, t.scheduler.monthSeptember, t.scheduler.monthOctober, t.scheduler.monthNovember, t.scheduler.monthDecember];

// Publish mode
type PublishMode = "now" | "schedule";

// Visibility options for LinkedIn posts
type PostVisibility = "PUBLIC" | "CONNECTIONS";

type PublishStep = "preview" | "confirm" | "publishing" | "success" | "error";

interface PublishToLinkedInModalProps {
  isOpen: boolean;
  onClose: () => void;
  content: string;
  linkedInConnection: LinkedInConnectionData | null;
  onPublish: (
    editedContent: string,
    visibility: PostVisibility,
    organizationUrn?: string
  ) => Promise<{ success: boolean; postUrl?: string; error?: string }>;
  // Scheduling props
  postId?: string;
  title?: string;
  initialMode?: PublishMode;
  onScheduleSuccess?: (scheduledPostId: string) => void;
  /**
   * Optional list of fully-resolved image URLs (e.g. Firebase Storage URLs
   * for visuals Posty just generated). When provided, the modal fetches each
   * URL on open and seeds the `images: File[]` state so the user sees the
   * visual already attached instead of having to re-upload. Failed fetches
   * are silently dropped — we never block the open on a network hiccup.
   */
  preloadedImageUrls?: string[];
}

export default function PublishToLinkedInModal({
  isOpen,
  onClose,
  content: initialContent,
  linkedInConnection,
  onPublish,
  postId,
  title,
  initialMode = "now",
  onScheduleSuccess,
  preloadedImageUrls,
}: PublishToLinkedInModalProps) {
  const { user } = useAuth();
  const { t, language } = useLanguage();
  const {
    quota, canPublish, recordPublish,
    isMaxPlan: quotaIsMax, currentPlan: quotaPlan,
    hasWeeklyPublishLimit, weeklyPublishUsed, weeklyPublishLimit: wpLimit,
    weeklyPublishRemaining, canPublishThisWeek,
  } = useQuota();
  const { isMaxPlan: subIsMax, currentPlan: subPlan, canSchedulePosts } = useSubscription();
  // Use either context to detect Max — SubscriptionContext is more reliable (normalizes plan names)
  const isMaxPlan = subIsMax || quotaIsMax;
  const currentPlan = subPlan || quotaPlan;
  const { connectLinkedIn } = useLinkedIn();
  const showLinkedInError = useLinkedInErrorToast();
  const { isConnected: facebookConnected, publishToFacebook, connectFacebook } = useFacebook();
  const { isConnected: threadsConnected, publishToThreads, connectThreads } = useThreads();
  const { isConnected: blueskyConnected, publishToBluesky } = useBluesky();
  const { isConnected: mastodonConnected, publishToMastodon } = useMastodon();
  const { isConnected: discordConnected, publishToDiscord, connectDiscord } = useDiscord();
  const { schedulePostOnPlatforms, isUploading } = useScheduling();
  const router = useRouter();
  const [step, setStep] = useState<PublishStep>("preview");
  const [editedContent, setEditedContent] = useState(initialContent);
  const [visibility, setVisibility] = useState<PostVisibility>("PUBLIC");
  // Publish-as target. "" = personal profile (default). A URN like
  // "urn:li:organization:12345" = publish as that Company Page.
  // Only orgs that the user administers (populated at OAuth) appear.
  const [authorTargetUrn, setAuthorTargetUrn] = useState<string>("");
  const [publishedLinks, setPublishedLinks] = useState<{ platform: string; url: string }[]>([]);
  const [error, setError] = useState<string | undefined>();
  const [progress, setProgress] = useState(0);
  const [publishMessage, setPublishMessage] = useState("");
  const progressIntervalRef = useRef<NodeJS.Timeout | null>(null);
  // Initialize mobile state with SSR-safe check
  const [isMobile, setIsMobile] = useState(() => {
    if (typeof window !== "undefined") {
      return window.innerWidth < 768;
    }
    return false;
  });
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [showFullScreenEditor, setShowFullScreenEditor] = useState(false);
  // Platform pending the "Connect this platform?" popup. Triggered when the
  // user clicks a non-connected platform in the selector.
  const [connectPopupPlatform, setConnectPopupPlatform] = useState<Platform | null>(null);

  // Image state
  const [images, setImages] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);

  // Set once the user attaches their own media (see the preload effect).
  const userAttachedMediaRef = useRef(false);

  // Video state
  const [video, setVideo] = useState<File | null>(null);
  const [videoPreview, setVideoPreview] = useState<string | null>(null);
  const [videoDuration, setVideoDuration] = useState<number | null>(null);

  // Scheduling state
  const [publishMode, setPublishMode] = useState<PublishMode>(initialMode);
  const [scheduledDate, setScheduledDate] = useState<Date>(() => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(9, 0, 0, 0);
    return tomorrow;
  });
  const [scheduledTime, setScheduledTime] = useState({ hour: 9, minute: 0 });
  const [scheduleConfirmed, setScheduleConfirmed] = useState(false);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [scheduleStep, setScheduleStep] = useState<"date" | "time">("date");
  const [isScheduleSubmitting, setIsScheduleSubmitting] = useState(false);
  const timezone = useMemo(() => getUserTimezone(), []);

  /**
   * Sub-view state inside the modal's "preview" step. Drives the slide
   * transition between the compose form and the date/time picker, so the
   * picker no longer expands inline (forcing a scroll) but takes over the
   * full modal body with a back arrow.
   */
  const [composeView, setComposeView] = useState<"compose" | "schedule">("compose");

  // Real-time clock for schedule validation
  const [currentTime, setCurrentTime] = useState(new Date());
  const currentTimeRef = useRef(new Date());

  useEffect(() => {
    if (!isOpen || publishMode !== "schedule") return;
    const now = new Date();
    setCurrentTime(now);
    currentTimeRef.current = now;
    const interval = setInterval(() => {
      const newTime = new Date();
      setCurrentTime(newTime);
      currentTimeRef.current = newTime;
    }, 30000);
    return () => clearInterval(interval);
  }, [isOpen, publishMode]);

  // Check if user can schedule
  const schedulePermission = canSchedulePosts();
  const canSchedule = schedulePermission.allowed;

  // Calendar days
  const calendarDays = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startDay = firstDay.getDay();
    const days: (Date | null)[] = [];
    for (let i = 0; i < startDay; i++) days.push(null);
    for (let day = 1; day <= lastDay.getDate(); day++) days.push(new Date(year, month, day));
    return days;
  }, [currentMonth]);

  const isDateDisabled = useCallback((date: Date | null) => {
    if (!date) return true;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (date < today) return true;
    const checkDate = new Date(date);
    checkDate.setHours(0, 0, 0, 0);
    if (checkDate.getTime() === today.getTime()) {
      const now = currentTimeRef.current;
      const currentTotalMinutes = now.getHours() * 60 + now.getMinutes() + MIN_SCHEDULE_BUFFER_MINUTES;
      return currentTotalMinutes >= 23 * 60 + 30;
    }
    return false;
  }, []);

  const isDateToday = useCallback((date: Date | null) => {
    if (!date) return false;
    const today = new Date();
    return date.getDate() === today.getDate() && date.getMonth() === today.getMonth() && date.getFullYear() === today.getFullYear();
  }, []);

  const isDateSelected = useCallback((date: Date | null) => {
    if (!date) return false;
    return date.getDate() === scheduledDate.getDate() && date.getMonth() === scheduledDate.getMonth() && date.getFullYear() === scheduledDate.getFullYear();
  }, [scheduledDate]);

  const isTimeDisabled = useCallback((hour: number, minute: number) => {
    if (!isDateToday(scheduledDate)) return false;
    const now = currentTimeRef.current;
    const currentTotalMinutes = now.getHours() * 60 + now.getMinutes() + MIN_SCHEDULE_BUFFER_MINUTES;
    return hour * 60 + minute <= currentTotalMinutes;
  }, [scheduledDate, isDateToday]);

  const getFirstAvailableTimeForToday = useCallback(() => {
    const now = currentTimeRef.current;
    let nextHour = now.getHours();
    let nextMinute = now.getMinutes() < 30 ? 30 : 0;
    if (now.getMinutes() >= 30) nextHour++;
    nextMinute += MIN_SCHEDULE_BUFFER_MINUTES;
    if (nextMinute >= 60) { nextHour++; nextMinute -= 60; }
    nextMinute = nextMinute < 30 ? 30 : 0;
    if (nextMinute === 0 && now.getMinutes() >= 30) nextHour++;
    return { hour: Math.min(nextHour, 23), minute: nextMinute };
  }, []);

  const todayHasValidTimeSlots = useCallback(() => {
    const now = currentTimeRef.current;
    return now.getHours() * 60 + now.getMinutes() + MIN_SCHEDULE_BUFFER_MINUTES < 23 * 60 + 30;
  }, []);

  const formattedScheduleDateTime = useMemo(() => {
    const date = new Date(scheduledDate);
    date.setHours(scheduledTime.hour, scheduledTime.minute, 0, 0);
    const dayName = getDaysFull(t)[date.getDay()];
    const day = date.getDate();
    const month = getMonths(t)[date.getMonth()];
    const time = formatTimeLocale(scheduledTime.hour, scheduledTime.minute, t.ui.timeLocale);
    return `${dayName} ${day} ${month} — ${time}`;
  }, [scheduledDate, scheduledTime, t]);

  // Connected platforms
  const connectedPlatforms: Platform[] = [
    ...(linkedInConnection ? ["linkedin" as Platform] : []),
    ...(facebookConnected ? ["facebook" as Platform] : []),
    ...(threadsConnected ? ["threads" as Platform] : []),
    ...(blueskyConnected ? ["bluesky" as Platform] : []),
    ...(mastodonConnected ? ["mastodon" as Platform] : []),
    ...(discordConnected ? ["discord" as Platform] : []),
  ].filter(isPlatformVisible);

  // Smart platform selection with persistence
  const {
    selectedPlatforms,
    togglePlatform,
    saveSelection,
  } = usePlatformSelection({
    connectedPlatforms,
    defaultPlatforms: ["linkedin"],
  });

  const handlePlatformToggle = (platform: Platform) => {
    // Forward toggle for any real publishing platform. The previous whitelist
    // only allowed linkedin/facebook/threads here and dropped clicks on
    // bluesky/mastodon/discord silently — every platform with a publish
    // dispatcher must be toggleable.
    if (
      platform === "linkedin" ||
      platform === "facebook" ||
      platform === "threads" ||
      platform === "bluesky" ||
      platform === "mastodon" ||
      platform === "discord"
    ) {
      togglePlatform(platform);
    }
  };

  // Trigger the connection flow for the platform from the popup. OAuth
  // platforms get an inline redirect; credential-based ones (Bluesky,
  // Mastodon) need the form on the settings page.
  const startPlatformConnection = useCallback((platform: Platform) => {
    switch (platform) {
      case "linkedin":
        connectLinkedIn();
        break;
      case "facebook":
        connectFacebook();
        break;
      case "threads":
        connectThreads();
        break;
      case "discord":
        connectDiscord();
        break;
      case "bluesky":
      case "mastodon":
        onClose();
        router.push("/settings");
        break;
      default:
        onClose();
        router.push("/settings");
    }
  }, [connectLinkedIn, connectFacebook, connectThreads, connectDiscord, onClose, router]);

  // Lookup table for the popup styling (icon + colors per platform).
  const popupPlatformInfo = useMemo(() => {
    if (!connectPopupPlatform) return null;
    const info = ALL_PLATFORMS.find((p) => p.id === connectPopupPlatform);
    return info || null;
  }, [connectPopupPlatform]);

  // Localized publishing messages
  const publishingMessages = [
    { progress: 0, message: t.publish.connectingPlatforms },
    { progress: 30, message: t.publish.preparingContent },
    { progress: 60, message: t.publish.publishingInProgress },
    { progress: 90, message: t.publish.finalizing },
    { progress: 100, message: t.publish.itsLive },
  ];

  // Localized visibility options
  const visibilityOptions: { id: PostVisibility; label: string; icon: React.ReactNode }[] = [
    { id: "PUBLIC", label: t.publish.publicLabel, icon: <Globe className="h-3.5 w-3.5" /> },
    { id: "CONNECTIONS", label: t.publish.connectionsLabel, icon: <Users className="h-3.5 w-3.5" /> },
  ];

  // Detect mobile - check on mount and when modal opens
  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile(); // Immediate check
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  // Force re-check when modal opens
  useEffect(() => {
    if (isOpen && typeof window !== "undefined") {
      setIsMobile(window.innerWidth < 768);
    }
  }, [isOpen]);

  // Reset state when modal opens (platform selection persists via hook)
  useEffect(() => {
    if (isOpen) {
      setStep("preview");
      setEditedContent(initialContent);
      setVisibility("PUBLIC");
      setAuthorTargetUrn("");
      setPublishedLinks([]);
      setError(undefined);
      setProgress(0);
      setPublishMessage(publishingMessages[0].message);
      // Reset images
      imagePreviews.forEach((url) => URL.revokeObjectURL(url));
      setImages([]);
      setImagePreviews([]);
      // Reset video
      if (videoPreview) URL.revokeObjectURL(videoPreview);
      setVideo(null);
      setVideoPreview(null);
      setVideoDuration(null);
      // Reset scheduling state
      scheduleAttemptRef.current = null;
      userAttachedMediaRef.current = false;
      setPublishMode(initialMode);
      setScheduleConfirmed(false);
      setScheduleStep("date");
      setComposeView("compose");
      setCurrentMonth(new Date());
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(9, 0, 0, 0);
      setScheduledDate(tomorrow);
      setScheduledTime({ hour: 9, minute: 0 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialContent, initialMode]);

  // Pre-attach generated visuals when the page passes URLs along. Runs after
  // the reset effect (same `isOpen` trigger, ordered by declaration). Each
  // URL is fetched and converted into a `File` so it goes through the same
  // pipeline as a user-uploaded image — validation, preview, multi-image
  // grid, LinkedIn upload — without any special-case branch downstream.
  //
  // Failures are swallowed: if a fetch hangs or the URL is unreachable, we
  // simply skip that file. The user can still upload manually, and we don't
  // want to block the publish flow on a transient network error.
  useEffect(() => {
    if (!isOpen) return;
    if (!preloadedImageUrls || preloadedImageUrls.length === 0) return;

    let cancelled = false;
    const cap = Math.min(preloadedImageUrls.length, MAX_IMAGES);

    (async () => {
      const fetched = await Promise.all(
        preloadedImageUrls.slice(0, cap).map(async (url, i) => {
          try {
            const res = await fetch(url);
            if (!res.ok) return null;
            const blob = await res.blob();
            if (!ACCEPTED_IMAGE_TYPES.includes(blob.type) && blob.type !== "") {
              // Storage may return application/octet-stream — derive from URL.
              // Fall back to image/png which is what the generator emits.
            }
            const mime = ACCEPTED_IMAGE_TYPES.includes(blob.type)
              ? blob.type
              : "image/png";
            const ext = mime === "image/jpeg" ? "jpg" : mime.split("/")[1] || "png";
            const file = new File([blob], `posty-visuel-${i + 1}.${ext}`, {
              type: mime,
            });
            if (file.size > MAX_IMAGE_SIZE) return null;
            return file;
          } catch {
            return null;
          }
        })
      );

      /* Images take precedence over a video when publishing, so a late visual
       * would silently push the user's own video or images aside. */
      if (cancelled || userAttachedMediaRef.current) return;
      const files = fetched.filter((f): f is File => f !== null);
      if (files.length === 0) return;

      const previews = files.map((f) => URL.createObjectURL(f));
      setImages(files);
      setImagePreviews(previews);
    })();

    return () => {
      cancelled = true;
    };
  }, [isOpen, preloadedImageUrls]);

  // Cleanup object URLs on unmount
  useEffect(() => {
    return () => {
      imagePreviews.forEach((url) => URL.revokeObjectURL(url));
      if (videoPreview) URL.revokeObjectURL(videoPreview);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Cleanup progress interval
  useEffect(() => {
    return () => {
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current);
      }
    };
  }, []);

  // Update message based on progress
  useEffect(() => {
    const currentMessage = [...publishingMessages]
      .reverse()
      .find((m) => progress >= m.progress);
    if (currentMessage) {
      setPublishMessage(currentMessage.message);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progress, t]);

  // ── Image handlers ────────────────────────────────────────────────
  const handleAddImages = (files: FileList | null) => {
    if (!files) return;

    const newFiles: File[] = [];
    const errors: string[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
        errors.push(`${file.name} : ${t.publish.unsupportedImageFormat}`);
        continue;
      }
      if (file.size > MAX_IMAGE_SIZE) {
        errors.push(`${file.name} : ${t.publish.imageTooLarge}`);
        continue;
      }
      if (images.length + newFiles.length >= MAX_IMAGES) {
        errors.push(t.publish.maxImages.replace("{count}", String(MAX_IMAGES)));
        break;
      }
      newFiles.push(file);
    }

    if (errors.length > 0) {
      toast.error(errors[0]);
    }

    if (newFiles.length > 0) {
      userAttachedMediaRef.current = true;
      const previews = newFiles.map((f) => URL.createObjectURL(f));
      setImages((prev) => [...prev, ...newFiles]);
      setImagePreviews((prev) => [...prev, ...previews]);
      triggerHaptic("light");
    }
  };

  const handleRemoveImage = (index: number) => {
    URL.revokeObjectURL(imagePreviews[index]);
    setImages((prev) => prev.filter((_, i) => i !== index));
    setImagePreviews((prev) => prev.filter((_, i) => i !== index));
    triggerHaptic("light");
  };

  // ── Video handlers ─────────────────────────────────────────────────
  const handleAddVideo = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    if (!ACCEPTED_VIDEO_TYPES.includes(file.type)) {
      toast.error(t.publish.unsupportedFormat);
      return;
    }
    if (file.size > MAX_VIDEO_SIZE) {
      toast.error(t.publish.videoTooLarge);
      return;
    }
    const url = URL.createObjectURL(file);
    userAttachedMediaRef.current = true;
    setVideo(file);
    setVideoPreview(url);
    setVideoDuration(null);
    // Extract duration from video metadata
    const el = document.createElement("video");
    el.preload = "metadata";
    el.src = url;
    el.onloadedmetadata = () => setVideoDuration(el.duration);
    triggerHaptic("light");
  };

  const handleRemoveVideo = () => {
    if (videoPreview) URL.revokeObjectURL(videoPreview);
    setVideo(null);
    setVideoPreview(null);
    setVideoDuration(null);
    triggerHaptic("light");
  };

  const handleClose = () => {
    if (step !== "publishing") {
      onClose();
    }
  };

  const handleConfirm = () => {
    // Safety check: prevent publish without platform
    if (selectedPlatforms.length === 0) {
      triggerHaptic("error");
      return;
    }

    if (publishMode === "schedule") {
      if (video) {
        triggerHaptic("error");
        toast.error(t.publish.videoScheduleUnsupported);
        return;
      }
      // Validate schedule is confirmed
      if (!scheduleConfirmed) {
        triggerHaptic("error");
        toast.error(t.publish.scheduleRequired);
        return;
      }
      // Validate scheduling permission
      if (!canSchedule) {
        triggerHaptic("warning");
        setShowUpgradeModal(true);
        return;
      }
      // Bluesky / Mastodon / Discord have no scheduled publisher — refuse up
      // front instead of creating posts that could only fail at publish time.
      const unsupported = selectedPlatforms.filter((p) => !isSchedulablePlatform(p));
      if (unsupported.length > 0) {
        triggerHaptic("error");
        toast.error(
          t.scheduledPublish.unsupportedPlatforms
            .split("{platforms}")
            .join(unsupported.map(platformDisplayName).join(", "))
        );
        return;
      }
    } else {
      // Max plan = unlimited, never block. Pro = check daily quota.
      if (!isMaxPlan && !canPublish) {
        triggerHaptic("warning");
        setShowUpgradeModal(true);
        return;
      }
    }
    // Haptic feedback for proceeding to confirmation
    triggerHaptic("medium");
    setStep("confirm");
  };

  const handlePublish = async () => {
    // Safety check: prevent publish without platform
    if (selectedPlatforms.length === 0) {
      triggerHaptic("error");
      setError(t.ui.noPlatformSelected);
      setStep("error");
      return;
    }

    // Haptic feedback for starting publication
    triggerHaptic("impact");
    setStep("publishing");
    setError(undefined);
    setProgress(0);

    // Start progress animation
    progressIntervalRef.current = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 90) return prev;
        const increment = prev < 30 ? 6 : prev < 60 ? 4 : 2;
        return Math.min(prev + increment, 90);
      });
    }, 150);

    try {
      const results: { platform: string; success: boolean; url?: string; error?: string }[] = [];

      // Publish to LinkedIn if selected
      if (selectedPlatforms.includes("linkedin")) {
        let result: { success: boolean; postUrl?: string; error?: string };
        const orgUrn = authorTargetUrn || undefined;
        if (images.length > 0 && user) {
          result = await postToLinkedInWithMedia(user.uid, editedContent, visibility, images, postId, orgUrn);
        } else if (video && user) {
          result = await postToLinkedInWithVideo(user.uid, editedContent, visibility, video, postId, orgUrn);
        } else {
          result = await onPublish(editedContent, visibility, orgUrn);
        }
        results.push({
          platform: "LinkedIn",
          success: result.success,
          url: result.postUrl,
          error: result.error,
        });
      }

      // Publish to Facebook if selected
      if (selectedPlatforms.includes("facebook")) {
        const result = await publishToFacebook(editedContent);
        results.push({
          platform: "Facebook",
          success: result.success,
          url: result.postUrl,
          error: result.error,
        });
      }

      // Publish to Threads if selected
      if (selectedPlatforms.includes("threads")) {
        const result = await publishToThreads(editedContent);
        const validPermalink = result.permalink && !result.permalink.includes("error=") ? result.permalink : undefined;
        results.push({
          platform: "Threads",
          success: result.success,
          url: validPermalink,
          error: result.error,
        });
      }

      // Publish to Bluesky if selected
      if (selectedPlatforms.includes("bluesky")) {
        const result = await publishToBluesky(editedContent);
        results.push({
          platform: "Bluesky",
          success: result.success,
          url: result.postUrl,
          error: result.error,
        });
      }

      // Publish to Mastodon if selected
      if (selectedPlatforms.includes("mastodon")) {
        const result = await publishToMastodon(editedContent);
        results.push({
          platform: "Mastodon",
          success: result.success,
          url: result.postUrl,
          error: result.error,
        });
      }

      // Publish to Discord if selected
      if (selectedPlatforms.includes("discord")) {
        const result = await publishToDiscord(editedContent);
        results.push({
          platform: "Discord",
          success: result.success,
          url: result.postUrl,
          error: result.error,
        });
      }

      const successResults = results.filter((r) => r.success);
      const failedResults = results.filter((r) => !r.success);

      if (successResults.length > 0) {
        // Record publish in quota
        await recordPublish();
        // Save platform selection for future sessions
        saveSelection();
        // Animate to 100%
        setProgress(100);
        await new Promise((resolve) => setTimeout(resolve, 600));
        // Success haptic feedback - celebratory pattern
        triggerHaptic("success");
        // Store all successful platform links
        setPublishedLinks(
          successResults
            .filter((r) => r.url)
            .map((r) => ({ platform: r.platform, url: r.url! }))
        );
        setStep("success");

        const platformNames = successResults.map((r) => r.platform).join(", ");
        toast.success(t.publish.postPublishedOn.replace("{platforms}", platformNames));

        if (failedResults.length > 0) {
          // If LinkedIn is among the failures, surface a friendly,
          // action-oriented LinkedIn toast instead of dumping the raw error.
          const linkedinFailure = failedResults.find(
            (r) => r.platform.toLowerCase() === "linkedin"
          );
          if (linkedinFailure) {
            showLinkedInError(linkedinFailure.error);
          } else {
            const failedNames = failedResults.map((r) => r.platform).join(", ");
            toast.error(
              t.publish.failedOn
                .replace("{platforms}", failedNames)
                .replace("{error}", failedResults[0].error || "")
            );
          }
        }
      } else {
        // All failed
        triggerHaptic("error");
        setError(failedResults.map((r) => `${r.platform}: ${r.error}`).join("\n") || t.publish.genericError);
        setStep("error");
        setProgress(0);
      }
    } catch (err) {
      // Error haptic feedback
      triggerHaptic("error");
      setError(err instanceof Error ? err.message : t.publish.genericError);
      setStep("error");
      setProgress(0);
    } finally {
      // Always cleanup the interval, regardless of success or error
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current);
        progressIntervalRef.current = null;
      }
    }
  };

  const handleRetry = () => {
    setStep("preview");
    setError(undefined);
    setProgress(0);
  };

  // Idempotency keys for scheduling: one document id per platform, kept while
  // the user retries the SAME post (after a partial failure or a timeout whose
  // write may still land), so a platform that already got its scheduled post
  // is recognised instead of being scheduled — and published — twice.
  const scheduleAttemptRef = useRef<{
    fingerprint: string;
    ids: Partial<Record<SchedulablePlatform, string>>;
  } | null>(null);

  // Handle schedule submission
  const handleScheduleSubmit = async () => {
    if (!scheduleConfirmed) return;

    // Last line of defence: scheduling would drop the video without a word.
    if (video) {
      triggerHaptic("error");
      toast.error(t.publish.videoScheduleUnsupported);
      setStep("preview");
      setComposeView("compose");
      return;
    }

    const scheduledAt = new Date(scheduledDate);
    scheduledAt.setHours(scheduledTime.hour, scheduledTime.minute, 0, 0);

    // Final validation: ensure time is still valid
    const now = new Date();
    const minimumTime = new Date(now.getTime() + MIN_SCHEDULE_BUFFER_MINUTES * 60 * 1000);
    if (scheduledAt <= minimumTime) {
      triggerHaptic("error");
      toast.error(t.scheduler.timePassedToast);
      setScheduleConfirmed(false);
      setStep("preview");
      setScheduleStep("date");
      setComposeView("schedule");
      return;
    }

    setIsScheduleSubmitting(true);
    triggerHaptic("impact");
    setStep("publishing");
    setProgress(0);

    // Progress animation for scheduling
    progressIntervalRef.current = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 90) return prev;
        return Math.min(prev + 8, 90);
      });
    }, 150);

    try {
      // Every selected platform gets its own scheduled post (previously only
      // the first one was scheduled and the others were silently dropped).
      const targets = selectedPlatforms.filter(isSchedulablePlatform);
      const unsupported = selectedPlatforms.filter((p) => !isSchedulablePlatform(p));
      if (targets.length === 0 || unsupported.length > 0) {
        throw new Error(
          t.scheduledPublish.unsupportedPlatforms
            .split("{platforms}")
            .join((unsupported.length > 0 ? unsupported : selectedPlatforms).map(platformDisplayName).join(", "))
        );
      }

      const fingerprint = JSON.stringify([
        editedContent,
        scheduledAt.getTime(),
        visibility,
        authorTargetUrn,
        images.map((f) => `${f.name}:${f.size}`),
      ]);
      if (scheduleAttemptRef.current?.fingerprint !== fingerprint) {
        scheduleAttemptRef.current = { fingerprint, ids: {} };
      }
      const scheduledPostIds = scheduleAttemptRef.current.ids;
      for (const p of targets) scheduledPostIds[p] ??= generateScheduledPostId();

      // Race the schedule calls against a timeout to prevent infinite hang on
      // mobile/PWA (30 s per platform — each may upload images).
      const SCHEDULE_TIMEOUT_MS = 30_000 * targets.length;
      let timeoutId: ReturnType<typeof setTimeout> | undefined;
      const timeoutPromise = new Promise<never>((_, reject) => {
        timeoutId = setTimeout(() => reject(new Error("TIMEOUT")), SCHEDULE_TIMEOUT_MS);
      });

      // Audience + org target propagate to the LinkedIn post so the cron
      // publishes with the same author/visibility the user picked here.
      const results = await Promise.race([
        schedulePostOnPlatforms(
          {
            content: editedContent,
            postId,
            title,
            scheduledAt,
            timezone,
            postType: "feed",
            visibility,
            organizationUrn: authorTargetUrn || undefined,
            imageFiles: images.length > 0 ? images : undefined,
          },
          targets,
          scheduledPostIds
        ),
        timeoutPromise,
      ]).finally(() => clearTimeout(timeoutId));

      const succeeded = results.filter((r) => r.success && r.scheduledPostId);
      const failed = results.filter((r) => !r.success);

      if (failed.length === 0 && succeeded.length > 0) {
        // Clear interval before setting 100% so UI is clean
        if (progressIntervalRef.current) {
          clearInterval(progressIntervalRef.current);
          progressIntervalRef.current = null;
        }
        setProgress(100);
        // Done: a later submission is a new post, not a retry of this one.
        scheduleAttemptRef.current = null;
        await new Promise((resolve) => setTimeout(resolve, 600));
        triggerHaptic("success");
        setStep("success");
        toast.success(t.publish.postScheduled);
        onScheduleSuccess?.(succeeded[0].scheduledPostId!);
      } else {
        triggerHaptic("error");
        setError(
          succeeded.length > 0
            ? t.scheduledPublish.partialScheduleFailure
                .split("{succeeded}")
                .join(succeeded.map((r) => platformDisplayName(r.platform)).join(", "))
                .split("{failed}")
                .join(failed.map((r) => platformDisplayName(r.platform)).join(", "))
            : failed[0]?.error || t.publish.genericError
        );
        setStep("error");
        setProgress(0);
      }
    } catch (err) {
      triggerHaptic("error");
      const isTimeout = err instanceof Error && err.message === "TIMEOUT";
      setError(
        isTimeout
          ? (t.publish.timeoutError || "The request timed out. Please check your connection and try again.")
          : (err instanceof Error ? err.message : t.publish.genericError)
      );
      setStep("error");
      setProgress(0);
    } finally {
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current);
        progressIntervalRef.current = null;
      }
      setIsScheduleSubmitting(false);
    }
  };

  const isConnected = !!linkedInConnection;
  const characterCount = editedContent.length;
  const linkedInLimit = 3000;
  const threadsLimit = 500;
  const blueskyLimit = 300;
  const mastodonLimit = 500;
  const discordLimit = 2000;
  // Character limits of the selected platforms
  const activeLimits = [
    { id: "linkedin" as Platform, name: "LinkedIn", limit: linkedInLimit },
    { id: "threads" as Platform, name: "Threads", limit: threadsLimit },
    { id: "bluesky" as Platform, name: "Bluesky", limit: blueskyLimit },
    { id: "mastodon" as Platform, name: "Mastodon", limit: mastodonLimit },
    { id: "discord" as Platform, name: "Discord", limit: discordLimit },
  ].filter((l) => isPlatformVisible(l.id) && selectedPlatforms.includes(l.id));
  const overLimit = activeLimits.find((l) => characterCount > l.limit);
  const isOverLimit = !!overLimit;
  const noPlatformSelected = selectedPlatforms.length === 0;
  const weeklyLimitReached = publishMode === "now" && hasWeeklyPublishLimit && !canPublishThisWeek;
  const scheduleNotReady = publishMode === "schedule" && !scheduleConfirmed;
  const videoBlocksSchedule = publishMode === "schedule" && !!video;
  const cannotPublishOrSchedule = isOverLimit || !editedContent.trim() || noPlatformSelected || weeklyLimitReached || videoBlocksSchedule || scheduleNotReady;

  // ── Presentation ──────────────────────────────────────────────────
  const selectedOptions = ALL_PLATFORMS.filter((p) => selectedPlatforms.includes(p.id));
  const linkedInSelected = selectedPlatforms.includes("linkedin");
  const organizations = linkedInConnection?.organizations ?? [];
  const authorOrg = organizations.find((o) => o.urn === authorTargetUrn);
  const visibilityOption = visibilityOptions.find((o) => o.id === visibility)!;

  // Media is a LinkedIn-only feature, immediate or scheduled: every other
  // publisher receives the text alone.
  const hasMedia = images.length > 0 || !!video;
  const textOnlyNames = selectedOptions.filter((p) => p.id !== "linkedin").map((p) => p.name).join(", ");
  const mediaNotice =
    !hasMedia || selectedPlatforms.length === 0 || videoBlocksSchedule
      ? undefined
      : !linkedInSelected
        ? t.publish.mediaNotPublished
        : textOnlyNames
          ? t.publish.mediaLinkedInOnly.replace("{platforms}", textOnlyNames)
          : undefined;

  // Brings a warning that appears below the fold into view. Stable identity, so
  // it runs when the element mounts and never fights the user's own scrolling.
  const revealOnMount = useCallback((el: HTMLDivElement | null) => {
    el?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, []);

  const openSchedulePicker = () => {
    setScheduleStep("date");
    setComposeView("schedule");
  };

  const closeSchedulePicker = () => {
    triggerHaptic("light");
    setComposeView("compose");
    /* If the user backs out before confirming, return them to "Publish now" so
     * the modal isn't stuck in an unfinishable "schedule" state. Their
     * date/time selections are preserved. */
    if (!scheduleConfirmed) setPublishMode("now");
  };

  const choosePublishMode = (mode: PublishMode) => {
    triggerHaptic("selection");
    setPublishMode(mode);
    /* Slide into the schedule sub-view (no inline expansion). With a video
     * attached, stay on the settings, where the reason is explained. */
    if (mode === "schedule" && !scheduleConfirmed && canSchedule && !video) openSchedulePicker();
  };

  const pickScheduleDate = (date: Date) => {
    triggerHaptic("light");
    setScheduledDate(date);
    setScheduledTime(isDateToday(date) ? getFirstAvailableTimeForToday() : { hour: 9, minute: 0 });
    setScheduleStep("time");
  };

  const pickScheduleTime = (hour: number, minute: number) => {
    setScheduledTime({ hour, minute });
    setScheduleConfirmed(true);
    setComposeView("compose");
  };

  const renderPostCard = () => (
    <PostCard
      author={
        linkedInSelected && authorOrg
          ? { name: authorOrg.name, isPage: true }
          : {
              name: linkedInConnection?.profileName || t.publish.postContent,
              avatarUrl: linkedInConnection?.profilePicture,
            }
      }
      subtitle={
        linkedInSelected
          ? {
              icon: <span aria-hidden className="shrink-0 [&>svg]:h-3 [&>svg]:w-3">{visibilityOption.icon}</span>,
              label: authorOrg
                ? `${t.publish.publishAsOrgSuffix} · ${visibilityOption.label}`
                : visibilityOption.label,
            }
          : { label: selectedOptions.map((p) => p.name).join(", ") || t.ui.noPlatformSelected }
      }
      value={editedContent}
      onChange={setEditedContent}
      isModified={editedContent !== initialContent}
      onReset={() => setEditedContent(initialContent)}
      compact={isMobile}
      onExpand={() => setShowFullScreenEditor(true)}
      signature={
        shouldShowFreeSignature(currentPlan)
          ? { text: FREE_PLAN_SIGNATURE.trim(), notice: t.publish.freeSignatureNotice }
          : undefined
      }
      limits={activeLimits}
      canAttachMedia={isMaxPlan}
      mediaNotice={mediaNotice}
      onUpgradeMedia={() => { onClose(); router.push("/subscription"); }}
      maxImages={MAX_IMAGES}
      imagePreviews={imagePreviews}
      video={video}
      videoPreview={videoPreview}
      videoDuration={videoDuration}
      onAddImages={handleAddImages}
      onAddVideo={handleAddVideo}
      onRemoveImage={handleRemoveImage}
      onRemoveVideo={handleRemoveVideo}
    />
  );

  const renderSettings = () => (
    <div className="space-y-3 md:space-y-4 [@media(max-height:760px)]:md:space-y-3">
      <PlatformSelector
        selectedPlatforms={selectedPlatforms}
        connectedPlatforms={connectedPlatforms}
        onToggle={handlePlatformToggle}
        showAllPlatforms={true}
        onConnectRequest={(platform) => setConnectPopupPlatform(platform)}
      />

      {noPlatformSelected && (
        <p className="rounded-xl bg-error/10 px-3 py-2.5 text-xs font-medium leading-relaxed text-error">
          {t.ui.noPlatformSelectedFull}
        </p>
      )}

      {/* LinkedIn-only settings, shown while LinkedIn is selected */}
      {isConnected && linkedInSelected && (
        <div className="space-y-2">
          <p className="text-[13px] font-semibold text-gray-900 dark:text-white">
            {organizations.length > 0 ? t.publish.publishAsLabel : t.publish.visibilityLabel}
            <span className="ml-1.5 text-[11px] font-normal text-text-muted">LinkedIn</span>
          </p>

          {/* Publish-as — personal profile or an administered Company Page */}
          {organizations.length > 0 && (
            <select
              value={authorTargetUrn}
              onChange={(e) => {
                triggerHaptic("selection");
                setAuthorTargetUrn(e.target.value);
              }}
              aria-label={t.publish.publishAsLabel}
              className="select-with-arrow h-11 w-full cursor-pointer appearance-none truncate rounded-xl border border-gray-200 pl-3 pr-9 text-[13px] font-medium focus:outline-none dark:border-dark-border dark:bg-[#0F1115] dark:text-white"
            >
              <option value="">
                {linkedInConnection?.profileName
                  ? `${linkedInConnection.profileName} — ${t.publish.publishAsPersonSuffix}`
                  : t.publish.publishAsPersonSuffix}
              </option>
              {organizations.map((org) => (
                <option key={org.urn} value={org.urn}>
                  {org.name} — {t.publish.publishAsOrgSuffix}
                </option>
              ))}
            </select>
          )}

          <SegmentedControl
            label={t.publish.visibilityLabel}
            value={visibility}
            options={visibilityOptions}
            onChange={(id) => {
              triggerHaptic("selection");
              setVisibility(id);
            }}
          />

          {/* Explain the metrics trade-off — honest about the LinkedIn limitation */}
          {organizations.length > 0 && (
            <p className="text-[11px] leading-snug text-text-muted">
              {authorTargetUrn ? t.publish.publishAsOrgMetricsHint : t.publish.publishAsPersonMetricsHint}
            </p>
          )}
        </div>
      )}

      {/* When */}
      <div className="space-y-2">
        <p className="text-[13px] font-semibold text-gray-900 dark:text-white">{t.publish.publishingOptions}</p>
        <SegmentedControl
          label={t.publish.publishingOptions}
          value={publishMode}
          options={[
            { id: "now" as PublishMode, label: t.publish.publishNow, icon: <Send className="h-3.5 w-3.5" /> },
            { id: "schedule" as PublishMode, label: t.publish.schedulePost, icon: <CalendarDays className="h-3.5 w-3.5" /> },
          ]}
          onChange={choosePublishMode}
        />

        {videoBlocksSchedule && (
          <div ref={revealOnMount} role="alert" className="rounded-xl border border-warning/30 bg-warning/10 px-3 py-2.5">
            <p className="flex items-start gap-2 text-[13px] font-medium leading-snug text-gray-900 dark:text-white">
              <Video aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
              {t.publish.videoScheduleUnsupported}
            </p>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 pl-6">
              <button
                type="button"
                onClick={() => choosePublishMode("now")}
                className="no-min-size min-h-[32px] text-xs font-semibold text-primary hover:underline"
              >
                {t.publish.publishNow}
              </button>
              <button
                type="button"
                onClick={handleRemoveVideo}
                className="no-min-size min-h-[32px] text-xs font-semibold text-gray-600 hover:underline dark:text-gray-300"
              >
                {t.publish.removeVideo}
              </button>
            </div>
          </div>
        )}

        {publishMode === "schedule" && canSchedule && !video && (
          <button
            type="button"
            onClick={openSchedulePicker}
            className="flex w-full items-center gap-3 rounded-xl border border-primary/25 bg-primary/5 px-3 py-2.5 text-left transition-colors hover:border-primary/60"
          >
            <Clock aria-hidden className="h-4 w-4 shrink-0 text-primary" />
            <span className="min-w-0 flex-1">
              {scheduleConfirmed ? (
                <>
                  <span className="block text-[11px] text-text-muted">{t.publish.scheduledFor}</span>
                  <span className="block text-[13px] font-semibold tabular-nums text-gray-900 dark:text-white">
                    {formattedScheduleDateTime}
                  </span>
                </>
              ) : (
                <span className="block text-[13px] font-medium text-gray-900 dark:text-white">
                  {t.scheduler.chooseDate}
                </span>
              )}
            </span>
            {scheduleConfirmed && (
              <span className="shrink-0 text-xs font-semibold text-primary">{t.publish.changeSchedule}</span>
            )}
          </button>
        )}

        {publishMode === "schedule" && !canSchedule && (
          <div className="flex items-start gap-2.5 rounded-xl border border-warning/30 bg-warning/10 px-3 py-2.5">
            <Lock aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
            <div>
              <p className="text-[13px] font-medium text-gray-900 dark:text-white">{t.publish.proRequiredForSchedule}</p>
              <button
                type="button"
                onClick={() => { onClose(); router.push("/subscription"); }}
                className="no-min-size mt-0.5 text-xs font-semibold text-primary hover:underline"
              >
                {t.publish.upgradeToSchedule}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Daily quota — only for Pro users */}
      {quota && quota.plan === "pro" && (
        <div className={`flex items-center gap-2 text-xs ${canPublish ? "text-text-muted" : "text-error"}`}>
          <Zap aria-hidden className="h-3.5 w-3.5 shrink-0" />
          <span className="flex-1">
            {canPublish ? (
              <>
                <span className="font-semibold text-gray-900 dark:text-white">{quota.remaining}</span>{" "}
                {quota.remaining > 1 ? t.publish.remainingPublicationsPlural : t.publish.remainingPublications}{" "}
                {quota.remaining > 1 ? t.publish.remainingTodayPlural : t.publish.remainingToday}
              </>
            ) : (
              t.publish.dailyLimitReached
            )}
          </span>
          {!canPublish && (
            <button type="button" onClick={() => setShowUpgradeModal(true)} className="font-semibold text-primary">
              {t.publish.upgradeToMax}
            </button>
          )}
        </div>
      )}

      {/* Weekly quota — Free plan */}
      {hasWeeklyPublishLimit && (
        weeklyLimitReached ? (
          <div className="rounded-xl border border-error/30 bg-error/10 px-3 py-2.5">
            <p className="text-[13px] font-semibold text-error">{t.publish.weeklyLimitReached}</p>
            <p className="mt-0.5 text-xs text-text-muted">{t.publish.weeklyLimitReachedDesc}</p>
            <button
              type="button"
              onClick={() => setShowUpgradeModal(true)}
              className="no-min-size mt-1.5 text-xs font-semibold text-primary hover:underline"
            >
              {t.publish.upgradeForUnlimited}
            </button>
          </div>
        ) : (
          <p className="flex items-center gap-2 text-xs text-text-muted">
            <CalendarDays aria-hidden className="h-3.5 w-3.5 shrink-0" />
            {t.publish.weeklyPublishCount
              .replace("{used}", String(weeklyPublishUsed))
              .replace("{limit}", String(wpLimit))}
          </p>
        )
      )}
    </div>
  );

  const renderSchedulePicker = () => (
    <SchedulePicker
      step={scheduleStep}
      onStepChange={setScheduleStep}
      onBack={closeSchedulePicker}
      monthLabel={`${getMonths(t)[currentMonth.getMonth()]} ${currentMonth.getFullYear()}`}
      weekdays={getDaysShort(t)}
      calendarDays={calendarDays}
      onShiftMonth={(offset) =>
        setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + offset))
      }
      isDateDisabled={isDateDisabled}
      isDateToday={isDateToday}
      isDateSelected={isDateSelected}
      todayAvailable={todayHasValidTimeSlots()}
      onPickDate={pickScheduleDate}
      selectedDateLabel={`${getDaysShort(t)[scheduledDate.getDay()]} ${scheduledDate.getDate()} ${getMonths(t)[scheduledDate.getMonth()]}`}
      time={scheduledTime}
      isTimeDisabled={isTimeDisabled}
      onPickTime={pickScheduleTime}
    />
  );

  /** Settings, or the schedule picker that slides over them. */
  const renderSettingsPane = (mobilePostCard?: React.ReactNode) => (
    <AnimatePresence mode="wait" initial={false}>
      {composeView === "compose" ? (
        <motion.div key="compose-view" {...stepSwap(-1)} className={mobilePostCard ? "space-y-3" : ""}>
          {mobilePostCard}
          {renderSettings()}
        </motion.div>
      ) : (
        <motion.div key="schedule-view" {...stepSwap(1)}>
          {renderSchedulePicker()}
        </motion.div>
      )}
    </AnimatePresence>
  );

  const renderComposer = () => {
    // Mobile: one column — the post, then the settings.
    if (isMobile) return renderSettingsPane(renderPostCard());

    // Desktop: the post on the left, the settings on the right, side by side so
    // that nothing important sits below the fold.
    return (
      <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_340px] grid-rows-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_376px]">
        <div className="flex min-h-0 flex-col overflow-y-auto overscroll-contain bg-[#FFF7F3] p-5 dark:bg-[#0F1115]">
          {renderPostCard()}
        </div>
        <div className="min-h-0 overflow-y-auto overscroll-contain border-l border-gray-100 px-5 py-3 dark:border-dark-border">
          {renderSettingsPane()}
        </div>
      </div>
    );
  };

  // Content to render inside modal/bottom sheet
  const renderContent = () => {
    if (step === "confirm") {
      const details: { icon: React.ReactNode; label: string }[] = [];
      if (linkedInSelected) {
        details.push({ icon: <span className="[&>svg]:h-3.5 [&>svg]:w-3.5">{visibilityOption.icon}</span>, label: visibilityOption.label });
        if (authorOrg) details.push({ icon: <Building2 className="h-3.5 w-3.5" />, label: authorOrg.name });
      }
      // Media is listed only when it will actually be published (LinkedIn)
      if (linkedInSelected && images.length > 0) {
        details.push({ icon: <ImageIcon className="h-3.5 w-3.5" />, label: `${t.publish.images} · ${images.length}` });
      }
      if (linkedInSelected && video) details.push({ icon: <Video className="h-3.5 w-3.5" />, label: t.publish.video });

      return (
        <ConfirmView
          isSchedule={publishMode === "schedule"}
          platforms={selectedOptions}
          scheduleLabel={formattedScheduleDateTime}
          timezone={timezone}
          details={details}
          excerpt={editedContent}
          warning={mediaNotice}
        />
      );
    }

    if (step === "publishing") {
      return (
        <PublishingView
          progress={progress}
          platforms={selectedOptions}
          message={
            progress === 100
              ? publishMode === "schedule" ? t.publish.postScheduled : t.publish.itsLive
              : publishMode === "schedule" ? t.publish.schedulingPost : publishMessage
          }
        />
      );
    }

    if (step === "success") {
      return (
        <SuccessView
          title={publishMode === "schedule" ? t.publish.postScheduled : t.publish.postPublished}
          description={
            publishMode === "schedule" ? (
              <>
                {t.publish.scheduledSuccessfully}
                <br />
                <span className="font-medium text-primary">{formattedScheduleDateTime}</span>
              </>
            ) : (
              <>{t.publish.publishedSuccessfully}{publishedLinks.length > 1 ? t.publish.publishedOnSelectedPlatforms : ""}.</>
            )
          }
          links={
            publishMode === "now"
              ? publishedLinks.map((link) => ({
                  ...link,
                  option: ALL_PLATFORMS.find((p) => p.name === link.platform),
                }))
              : []
          }
          scheduleLink={
            publishMode === "schedule"
              ? () => { handleClose(); router.push("/schedule"); }
              : undefined
          }
          onClose={handleClose}
        />
      );
    }

    if (step === "error") return <ErrorView title={t.publish.publishFailed} error={error} />;

    return renderComposer();
  };

  /** Why the main button is disabled, in words. */
  const blockedReason = noPlatformSelected
    ? t.ui.noPlatformSelected
    : !editedContent.trim()
    ? t.ui.writeContentPlaceholder
    : overLimit
    ? `${overLimit.name} : ${characterCount} / ${overLimit.limit}`
    : weeklyLimitReached
    ? t.publish.weeklyLimitReached
    : videoBlocksSchedule
    ? t.publish.videoScheduleUnsupported
    : scheduleNotReady
    ? t.publish.scheduleRequired
    : null;

  // The settings warning already says it, with the ways out: don't print the
  // same sentence twice. (Behind the schedule picker, the footer says it.)
  const explainedInSettings =
    composeView === "compose" && blockedReason === t.publish.videoScheduleUnsupported;
  const footerReason = explainedInSettings ? null : blockedReason;

  const renderPrimaryButton = (className: string) => (
    <Button
      onClick={handleConfirm}
      disabled={cannotPublishOrSchedule}
      /* Not the gradient variant when disabled: light mode forces white text
         on gradient buttons, which is unreadable on a grey one. */
      variant={cannotPublishOrSchedule ? "ghost" : "primary"}
      className={`!rounded-xl !font-semibold ${className} ${
        cannotPublishOrSchedule ? "!bg-gray-100 !text-gray-500 !opacity-100 dark:!bg-[#2A3040] dark:!text-gray-400" : ""
      }`}
    >
      {publishMode === "schedule" ? (
        <CalendarDays aria-hidden className="mr-2 h-4 w-4" />
      ) : (
        <Send aria-hidden className="mr-2 h-4 w-4" />
      )}
      {publishMode === "schedule" ? t.scheduler.scheduleBtn : t.publish.publish}
    </Button>
  );

  // Footer — fixed at the bottom of the dialog, outside the scroll area.
  // Always render in preview/confirm/error so the modal stays usable even when
  // LinkedIn isn't connected — the publish button is gated by
  // cannotPublishOrSchedule (which becomes true when no connected platform is
  // selected).
  const renderFooter = () => {
    if (step === "preview") {
      if (isMobile) {
        return (
          <>
            {footerReason && (
              <p className="mb-2 text-center text-xs font-medium text-amber-700 dark:text-amber-400">{footerReason}</p>
            )}
            {renderPrimaryButton("w-full min-h-[52px]")}
          </>
        );
      }
      return (
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1 pr-2" aria-live="polite">
            {explainedInSettings ? null : footerReason ? (
              <p className="flex items-center gap-2 text-[13px] font-medium text-amber-700 dark:text-amber-400">
                <AlertCircle aria-hidden className="h-4 w-4 shrink-0" />
                <span className="line-clamp-2 leading-snug">{footerReason}</span>
              </p>
            ) : (
              <div className="flex items-center gap-2.5">
                <span className="flex shrink-0 -space-x-1.5">
                  {selectedOptions.map((p) => (
                    <span
                      key={p.id}
                      title={p.name}
                      className={`flex h-7 w-7 items-center justify-center rounded-full border border-gray-200 bg-white dark:border-dark-border dark:bg-[#16191F] [&>svg]:h-3.5 [&>svg]:w-3.5 ${p.color}`}
                    >
                      {p.icon}
                    </span>
                  ))}
                </span>
                <span className="truncate text-[13px] text-gray-600 dark:text-gray-300">
                  {publishMode === "schedule" ? formattedScheduleDateTime : t.publish.publishNowDesc}
                </span>
              </div>
            )}
          </div>
          <Button variant="ghost" onClick={handleClose} className="min-h-[44px] !rounded-xl px-4 text-sm">
            {t.templates.cancel}
          </Button>
          {renderPrimaryButton("min-h-[44px] min-w-[168px] text-sm")}
        </div>
      );
    }

    if (step === "confirm") {
      return (
        <div className="flex gap-3">
          <Button variant="secondary" fullWidth onClick={() => setStep("preview")} className="min-h-[48px] !rounded-xl">
            {t.publish.back}
          </Button>
          <Button
            fullWidth
            onClick={publishMode === "schedule" ? handleScheduleSubmit : handlePublish}
            isLoading={isScheduleSubmitting || isUploading}
            className="min-h-[48px] !rounded-xl !font-semibold"
          >
            {publishMode === "schedule" ? t.publish.yesSchedule : t.publish.yesPublish}
          </Button>
        </div>
      );
    }

    if (step === "error") {
      return (
        <div className="flex gap-3">
          <Button variant="secondary" fullWidth onClick={handleClose} className="min-h-[48px] !rounded-xl">
            {t.common.close}
          </Button>
          <Button fullWidth onClick={handleRetry} className="min-h-[48px] !rounded-xl !font-semibold">
            {t.publish.retry}
          </Button>
        </div>
      );
    }

    return undefined;
  };

  const isComposer = step === "preview";
  const dialogTitle = step === "success" ? "" : step === "error" ? t.publish.error : t.ui.publishContent;

  // Render mobile (BottomSheet) or desktop (Modal)
  return (
    <>
      {isMobile ? (
        <BottomSheet
          isOpen={isOpen}
          onClose={handleClose}
          title={dialogTitle}
          swipeToDismiss={step !== "publishing"}
          footer={renderFooter()}
          flexBody
          backdropClassName={BACKDROP}
          initialFocus="container"
        >
          {renderContent()}
        </BottomSheet>
      ) : (
        <Modal
          isOpen={isOpen}
          onClose={handleClose}
          title={dialogTitle}
          size={isComposer ? "composer" : "md"}
          className={
            isComposer
              ? "!rounded-3xl h-[min(calc(100dvh-32px),720px)] !max-h-[min(calc(100dvh-32px),720px)]"
              : "!rounded-3xl !max-h-[92dvh]"
          }
          bodyClassName={isComposer ? "flex flex-col overflow-hidden" : undefined}
          compact
          backdropClassName={BACKDROP}
          initialFocus="container"
          footer={renderFooter()}
        >
          {renderContent()}
        </Modal>
      )}

      {/* Upgrade Modal */}
      <UpgradeProModal
        isOpen={showUpgradeModal}
        onClose={() => setShowUpgradeModal(false)}
        remaining={quota?.remaining}
        resetsAt={quota?.resetsAt}
        currentPlan={currentPlan}
      />

      {/* Fullscreen Text Editor (mobile) */}
      <FullScreenTextEditor
        isOpen={showFullScreenEditor}
        onClose={() => setShowFullScreenEditor(false)}
        content={editedContent}
        onChange={setEditedContent}
        placeholder={t.ui.writeContentPlaceholder}
        title={t.publish.postContent}
        cancelLabel={t.common.cancel}
        saveLabel={t.common.confirm}
        platformLimits={activeLimits}
      />

      {/* Lightweight connect popup — overlays the modal, never blocks it. */}
      <ConnectPlatformPopup
        isOpen={connectPopupPlatform !== null}
        platform={connectPopupPlatform}
        platformName={popupPlatformInfo?.name || ""}
        platformIcon={popupPlatformInfo?.icon || null}
        platformColor={popupPlatformInfo?.color || ""}
        platformBgColor={popupPlatformInfo?.bgColor || ""}
        onClose={() => setConnectPopupPlatform(null)}
        onConnect={() => {
          if (connectPopupPlatform) {
            const target = connectPopupPlatform;
            setConnectPopupPlatform(null);
            startPlatformConnection(target);
          }
        }}
      />
    </>
  );
}
