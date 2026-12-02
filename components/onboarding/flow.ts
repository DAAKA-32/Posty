import {
  Laptop,
  Building2,
  Rocket,
  Briefcase,
  Cpu,
  Megaphone,
  Landmark,
  HeartPulse,
  GraduationCap,
  ShoppingBag,
  Factory,
  Lightbulb,
  Users,
  UserPlus,
  TrendingUp,
  Eye,
  Target,
  Crown,
  ClipboardList,
  Code2,
  BarChart3,
  UserSearch,
  Globe,
  MessageCircle,
  Sparkles,
  Zap,
  BookOpen,
  Heart,
  CalendarDays,
  CalendarRange,
  Flame,
  Sprout,
  Pencil,
  User,
  Mic,
  Calendar,
  type LucideIcon,
} from "lucide-react";
import type { OnboardingData } from "@/types";

// =============================================================================
// STEP CONFIGURATION (translation keys mapped to step IDs)
// =============================================================================
export type StepId =
  | "profileType"
  | "sector"
  | "role"
  | "objective"
  | "targetAudience"
  | "communicationTone"
  | "publishingFrequency";

export type StepConfig = {
  id: StepId;
  titleKey: string;
  subtitleKey: string;
  optionsKey: string;
  /** Translation key of the short label shown in the side panel */
  recapLabelKey: string;
  icon: LucideIcon;
  hasOther: boolean;
  type: "select" | "multi-select" | "input";
};

export const STEP_CONFIGS: StepConfig[] = [
  {
    id: "profileType",
    titleKey: "profileTypeTitle",
    subtitleKey: "profileTypeSubtitle",
    optionsKey: "profileTypeOptions",
    recapLabelKey: "recapFieldProfile",
    icon: Briefcase,
    hasOther: false,
    type: "select",
  },
  {
    id: "sector",
    titleKey: "sectorStepTitle",
    subtitleKey: "sectorStepSubtitle",
    optionsKey: "sectorOptions",
    recapLabelKey: "recapFieldSector",
    icon: Building2,
    hasOther: true,
    type: "multi-select",
  },
  {
    id: "role",
    titleKey: "roleStepTitle",
    subtitleKey: "roleStepSubtitle",
    optionsKey: "",
    recapLabelKey: "recapFieldRole",
    icon: User,
    hasOther: false,
    type: "input",
  },
  {
    id: "objective",
    titleKey: "objectiveStepTitle",
    subtitleKey: "objectiveStepSubtitle",
    optionsKey: "objectiveOptions",
    recapLabelKey: "recapFieldObjective",
    icon: Target,
    hasOther: true,
    type: "multi-select",
  },
  {
    id: "targetAudience",
    titleKey: "targetAudienceStepTitle",
    subtitleKey: "targetAudienceStepSubtitle",
    optionsKey: "targetAudienceOptions",
    recapLabelKey: "recapFieldAudience",
    icon: Users,
    hasOther: true,
    type: "multi-select",
  },
  {
    id: "communicationTone",
    titleKey: "communicationToneStepTitle",
    subtitleKey: "communicationToneStepSubtitle",
    optionsKey: "communicationToneOptions",
    recapLabelKey: "recapFieldTone",
    icon: Mic,
    hasOther: true,
    type: "multi-select",
  },
  {
    id: "publishingFrequency",
    titleKey: "publishingFrequencyStepTitle",
    subtitleKey: "publishingFrequencyStepSubtitle",
    optionsKey: "publishingFrequencyOptions",
    recapLabelKey: "recapFieldFrequency",
    icon: Calendar,
    hasOther: false,
    type: "select",
  },
];

// =============================================================================
// OPTION ICONS — keyed by the translation key of each option, so they survive
// any language change (the stored value is the translated label itself).
// =============================================================================
export const OPTION_ICONS: Record<string, LucideIcon> = {
  // profileType
  freelance: Laptop,
  agency: Building2,
  entrepreneur: Rocket,
  employee: Briefcase,
  // sector
  tech: Cpu,
  marketing: Megaphone,
  finance: Landmark,
  health: HeartPulse,
  education: GraduationCap,
  sales: ShoppingBag,
  industry: Factory,
  consulting: Lightbulb,
  hr: UserSearch,
  // objective
  clients: UserPlus,
  revenue: TrendingUp,
  visibility: Eye,
  leads: Target,
  audience: Users,
  // targetAudience
  entrepreneurs: Rocket,
  executives: Crown,
  managers: ClipboardList,
  freelancers: Laptop,
  developers: Code2,
  marketers: BarChart3,
  students: GraduationCap,
  general: Globe,
  // communicationTone
  professional: Briefcase,
  conversational: MessageCircle,
  inspiring: Sparkles,
  direct: Zap,
  educational: BookOpen,
  authentic: Heart,
  // publishingFrequency
  weekly12: CalendarDays,
  weekly34: CalendarRange,
  daily: Flame,
  never: Sprout,
};

export const OTHER_ICON: LucideIcon = Pencil;

export type StepOption = { key: string; label: string; isOther: boolean };

/** Build the translated options of a step from the onboarding translation keys. */
export function getStepOptions(
  stepConfig: StepConfig,
  onboarding: Record<string, unknown>,
): StepOption[] {
  if (!stepConfig.optionsKey) return [];
  const optionsObj = onboarding[stepConfig.optionsKey] as Record<string, string> | undefined;
  if (!optionsObj) return [];
  const opts: StepOption[] = Object.entries(optionsObj).map(([key, label]) => ({
    key,
    label,
    isOther: false,
  }));
  if (stepConfig.hasOther) {
    opts.push({
      key: "__other",
      label: (onboarding as Record<string, string>).otherOption || "Other",
      isOther: true,
    });
  }
  return opts;
}

// =============================================================================
// PROGRESS PERSISTENCE
// =============================================================================
const ONBOARDING_PROGRESS_KEY = "posty_onboarding_progress";

export interface OnboardingProgress {
  currentStep: number;
  data: OnboardingData;
}

export function emptyOnboardingData(): OnboardingData {
  return {
    profileType: "",
    sector: [],
    role: "",
    objective: [],
    targetAudience: [],
    communicationTone: [],
    publishingFrequency: "",
  };
}

export function saveOnboardingProgress(step: number, data: OnboardingData): void {
  try {
    localStorage.setItem(ONBOARDING_PROGRESS_KEY, JSON.stringify({ currentStep: step, data }));
  } catch {
    /* localStorage full or unavailable — ignore */
  }
}

export function loadOnboardingProgress(): OnboardingProgress | null {
  try {
    const raw = localStorage.getItem(ONBOARDING_PROGRESS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as OnboardingProgress;
    if (typeof parsed.currentStep !== "number" || !parsed.data) return null;
    // Clamp step to valid range
    parsed.currentStep = Math.max(0, Math.min(parsed.currentStep, STEP_CONFIGS.length - 1));
    return parsed;
  } catch {
    return null;
  }
}

export function clearOnboardingProgress(): void {
  try {
    localStorage.removeItem(ONBOARDING_PROGRESS_KEY);
  } catch {
    /* ignore */
  }
}

/** Value of a step as a display string ("A · B"), "" when empty. */
export function stepDisplayValue(
  data: OnboardingData,
  id: StepId,
  otherLabel: string,
  otherTexts: Record<string, string>,
): string {
  const raw = data[id];
  if (Array.isArray(raw)) {
    return raw
      .map((v) => (v === otherLabel ? otherTexts[id]?.trim() || "" : v))
      .filter(Boolean)
      .join(" · ");
  }
  return (raw || "").trim();
}
