"use client";

import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { useRouter, usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useScrollLock } from "@/hooks/ui/useScrollLock";
import { Post } from "@/types";
import toast from "@/components/ui/Toast";

interface CommandPaletteProps {
  posts?: Post[];
}

interface CommandItem {
  id: string;
  label: string;
  description?: string;
  icon: React.ReactNode;
  action: () => void;
  category: "navigation" | "action" | "conversation";
  keywords?: string[];
}

// Icons
const SearchIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
  </svg>
);

const PlusIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
  </svg>
);

const HomeIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
  </svg>
);

const HistoryIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);

const SettingsIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
  </svg>
);

const UserIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
  </svg>
);

const LogoutIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
  </svg>
);

const ChatIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
  </svg>
);

const CalendarIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
  </svg>
);

const AnalyticsIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
  </svg>
);

export default function CommandPalette({ posts = [] }: CommandPaletteProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const pathname = usePathname();
  const { user, signOut } = useAuth();
  const { t, language } = useLanguage();
  const fr = language === "fr";
  useScrollLock(isOpen);

  // Build command items
  const commands = useMemo<CommandItem[]>(() => {
    const items: CommandItem[] = [
      // Navigation
      {
        id: "new-post",
        label: t.ui.newPost,
        description: t.ui.newPostDesc,
        icon: <PlusIcon />,
        action: () => router.push(`/app?new=${Date.now()}`),
        category: "navigation",
        keywords: ["new", "create", "nouveau", "créer"],
      },
      {
        id: "home",
        label: t.ui.home,
        description: t.ui.homeDesc,
        icon: <HomeIcon />,
        action: () => router.push("/app"),
        category: "navigation",
        keywords: ["home", "accueil", "chat"],
      },
      {
        id: "history",
        label: t.ui.history,
        description: t.ui.historyDesc,
        icon: <HistoryIcon />,
        action: () => router.push("/history"),
        category: "navigation",
        keywords: ["history", "historique", "posts", "conversations"],
      },
      {
        id: "profile",
        label: t.ui.profileNav,
        description: t.ui.profileDesc,
        icon: <UserIcon />,
        action: () => router.push("/profile"),
        category: "navigation",
        keywords: ["profile", "profil", "compte", "account"],
      },
      {
        id: "schedule",
        label: t.nav.schedule,
        icon: <CalendarIcon />,
        action: () => router.push("/schedule"),
        category: "navigation",
        keywords: ["schedule", "planifier", "calendar", "calendrier", "programmer"],
      },
      {
        id: "analytics",
        label: t.nav.analytics,
        icon: <AnalyticsIcon />,
        action: () => router.push("/analytics"),
        category: "navigation",
        keywords: ["analytics", "statistiques", "stats", "données", "data"],
      },
      {
        id: "settings",
        label: t.ui.settingsNav,
        description: t.ui.settingsDesc,
        icon: <SettingsIcon />,
        action: () => router.push(`/settings?from=${encodeURIComponent(pathname)}`),
        category: "navigation",
        keywords: ["settings", "paramètres", "config", "préférences"],
      },
    ];

    // Add logout action if user is logged in
    if (user) {
      items.push({
        id: "logout",
        label: t.ui.logoutNav,
        description: t.ui.logoutDesc,
        icon: <LogoutIcon />,
        action: async () => {
          await signOut();
          toast.success(t.toasts.logoutSuccess);
          router.push("/");
        },
        category: "action",
        keywords: ["logout", "déconnexion", "sortir", "quitter"],
      });
    }

    // Add recent conversations
    posts.slice(0, 5).forEach((post) => {
      items.push({
        id: `post-${post.id}`,
        label: post.title || post.prompt.slice(0, 40) + (post.prompt.length > 40 ? "..." : ""),
        description: t.ui.openConversation,
        icon: <ChatIcon />,
        action: () => router.push(`/app/c/${post.id}`),
        category: "conversation",
        keywords: [post.prompt.toLowerCase()],
      });
    });

    return items;
  }, [posts, user, router, signOut, t]);

  // Filter commands based on query
  const filteredCommands = useMemo(() => {
    if (!query) return commands;

    const lowerQuery = query.toLowerCase();
    return commands.filter((cmd) => {
      const matchLabel = cmd.label.toLowerCase().includes(lowerQuery);
      const matchDescription = cmd.description?.toLowerCase().includes(lowerQuery);
      const matchKeywords = cmd.keywords?.some((kw) => kw.includes(lowerQuery));
      return matchLabel || matchDescription || matchKeywords;
    });
  }, [commands, query]);

  // Group filtered commands by category
  const groupedCommands = useMemo(() => {
    const groups: { [key: string]: CommandItem[] } = {
      navigation: [],
      action: [],
      conversation: [],
    };

    filteredCommands.forEach((cmd) => {
      groups[cmd.category].push(cmd);
    });

    return groups;
  }, [filteredCommands]);

  // Reset selection when query changes
  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  // Handle keyboard shortcut to open
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        // Pages with the sidebar shell (MainLayout, `.app-layout`) bind Cmd+K
        // to their own search modal; opening this palette too stacked two
        // dialogs on top of each other.
        if (document.querySelector(".app-layout")) return;
        e.preventDefault();
        setIsOpen((prev) => !prev);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQuery("");
      setSelectedIndex(0);
    }
  }, [isOpen]);

  // Handle keyboard navigation
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      switch (e.key) {
        case "ArrowDown":
          e.preventDefault();
          setSelectedIndex((prev) =>
            prev < filteredCommands.length - 1 ? prev + 1 : 0
          );
          break;
        case "ArrowUp":
          e.preventDefault();
          setSelectedIndex((prev) =>
            prev > 0 ? prev - 1 : filteredCommands.length - 1
          );
          break;
        case "Enter":
          e.preventDefault();
          if (filteredCommands[selectedIndex]) {
            filteredCommands[selectedIndex].action();
            setIsOpen(false);
          }
          break;
        case "Escape":
          e.preventDefault();
          setIsOpen(false);
          break;
      }
    },
    [filteredCommands, selectedIndex]
  );

  // Scroll selected item into view
  useEffect(() => {
    const selectedElement = listRef.current?.querySelector(
      `[data-index="${selectedIndex}"]`
    );
    selectedElement?.scrollIntoView({ block: "nearest" });
  }, [selectedIndex]);

  const categoryLabels: { [key: string]: string } = {
    navigation: "Navigation",
    action: "Actions",
    conversation: fr ? "Conversations récentes" : "Recent conversations",
  };
  const kbd = "px-1.5 py-0.5 rounded border border-gray-200 bg-gray-50 text-gray-500 dark:border-white/10 dark:bg-white/[0.06] dark:text-gray-400";

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 z-[100] bg-[rgba(17,19,24,0.45)] backdrop-blur-[6px]"
            onClick={() => setIsOpen(false)}
          />

          {/* Command Palette — centred by a flex wrapper: a translate class on
              the animated element would be overwritten by framer's transform. */}
          <div className="pointer-events-none fixed inset-x-0 top-[18%] z-[101] flex justify-center px-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -12 }}
            transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-auto w-full max-w-lg"
            role="dialog"
            aria-modal="true"
            aria-label={t.ui.searchActions}
          >
            <div className="bg-white dark:bg-[#16191F] border border-gray-200 dark:border-white/10 rounded-2xl shadow-[0_24px_60px_rgba(15,17,21,0.25)] overflow-hidden">
              {/* Search input */}
              <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-100 dark:border-white/10 text-gray-400">
                <SearchIcon />
                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={t.ui.searchActions}
                  className="flex-1 !bg-transparent !border-0 !shadow-none !p-0 text-gray-900 dark:text-white placeholder:text-gray-400 outline-none focus:outline-none focus-visible:outline-none text-sm"
                />
                <kbd className={`hidden sm:inline-flex items-center text-xs ${kbd}`}>
                  Esc
                </kbd>
              </div>

              {/* Results */}
              <div
                ref={listRef}
                className="max-h-[60vh] overflow-y-auto py-2"
              >
                {filteredCommands.length === 0 ? (
                  <div className="px-4 py-8 text-center text-text-muted">
                    <p className="text-sm">{fr ? `Aucun résultat pour « ${query} »` : `No results for "${query}"`}</p>
                  </div>
                ) : (
                  <>
                    {(["navigation", "action", "conversation"] as const).map(
                      (category) => {
                        const items = groupedCommands[category];
                        if (items.length === 0) return null;

                        return (
                          <div key={category} className="mb-2">
                            <p className="px-4 py-1.5 text-[11px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">
                              {categoryLabels[category]}
                            </p>
                            {items.map((cmd) => {
                              const globalIndex = filteredCommands.indexOf(cmd);
                              const isSelected = globalIndex === selectedIndex;

                              return (
                                <button
                                  key={cmd.id}
                                  data-index={globalIndex}
                                  onClick={() => {
                                    cmd.action();
                                    setIsOpen(false);
                                  }}
                                  onMouseEnter={() => setSelectedIndex(globalIndex)}
                                  className={`
                                    w-full flex items-center gap-3 px-4 py-2.5 text-left
                                    transition-colors duration-100
                                    ${isSelected
                                      ? "bg-primary/10 text-gray-900 dark:text-white"
                                      : "text-gray-700 dark:text-gray-300"
                                    }
                                  `}
                                >
                                  <span
                                    className={`
                                      w-8 h-8 flex items-center justify-center rounded-lg
                                      ${isSelected ? "bg-primary/15 text-primary" : "bg-gray-100 text-gray-500 dark:bg-white/[0.06] dark:text-gray-400"}
                                      transition-colors duration-100
                                    `}
                                  >
                                    {cmd.icon}
                                  </span>
                                  <div className="flex-1 min-w-0">
                                    <p className="text-sm font-medium truncate">
                                      {cmd.label}
                                    </p>
                                    {cmd.description && (
                                      <p className="text-xs text-text-muted truncate">
                                        {cmd.description}
                                      </p>
                                    )}
                                  </div>
                                  {isSelected && (
                                    <kbd className={`hidden sm:inline-flex items-center text-xs ${kbd}`}>
                                      ↵
                                    </kbd>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        );
                      }
                    )}
                  </>
                )}
              </div>

              {/* Footer hint */}
              <div className="px-4 py-2 border-t border-gray-100 dark:border-white/10 flex items-center justify-between text-xs text-gray-400">
                <div className="flex items-center gap-3">
                  <span className="flex items-center gap-1">
                    <kbd className={kbd}>↑</kbd>
                    <kbd className={kbd}>↓</kbd>
                    <span className="ml-1">{fr ? "naviguer" : "navigate"}</span>
                  </span>
                  <span className="flex items-center gap-1">
                    <kbd className={kbd}>↵</kbd>
                    <span className="ml-1">{fr ? "ouvrir" : "open"}</span>
                  </span>
                </div>
                <span className="flex items-center gap-1">
                  <kbd className={kbd}>⌘</kbd>
                  <kbd className={kbd}>K</kbd>
                  <span className="ml-1">{fr ? "afficher / masquer" : "toggle"}</span>
                </span>
              </div>
            </div>
          </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}
