"use client";

/**
 * One quiet line on the studio's empty state: shown only while the core
 * business fields (name, offer, ideal customer) are missing, and gone for good
 * once they are filled. Opens the same modal as the dashboard.
 */

import { useMemo, useState } from "react";
import { Building2, ChevronRight } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { businessCompleteness, normalizeBusinessProfile } from "@/lib/business/profile";
import BusinessProfileModal from "./BusinessProfileModal";

const LABEL = {
  fr: "Ajoutez le contexte de votre entreprise : vos posts seront plus précis",
  en: "Add your business context so your posts are more precise",
};

export default function BusinessContextNudge() {
  const { userProfile } = useAuth();
  const { language } = useLanguage();
  const [open, setOpen] = useState(false);
  const done = useMemo(() => {
    const c = businessCompleteness(normalizeBusinessProfile(userProfile?.profile?.business));
    return c.filledCore === c.totalCore;
  }, [userProfile]);

  // Wait for the profile so the line never flashes for users who already filled it.
  if (!userProfile || done) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="group mb-4 inline-flex max-w-full items-center gap-2 min-h-[44px] rounded-full border border-gray-200/80 dark:border-white/10 bg-white/70 dark:bg-white/[0.04] backdrop-blur-[10px] pl-3 pr-2.5 py-2 text-left text-sm text-text-secondary hover:text-text-primary hover:bg-white dark:hover:bg-white/[0.07] shadow-sm transition-colors"
      >
        <Building2 aria-hidden className="w-4 h-4 shrink-0 text-primary" />
        <span className="min-w-0">{language === "fr" ? LABEL.fr : LABEL.en}</span>
        <ChevronRight aria-hidden className="w-4 h-4 shrink-0 text-text-muted transition-transform group-hover:translate-x-0.5" />
      </button>
      <BusinessProfileModal isOpen={open} onClose={() => setOpen(false)} />
    </>
  );
}
