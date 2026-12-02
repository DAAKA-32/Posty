/**
 * Platforms temporarily hidden from the connected app's front-end.
 *
 * Everything stays wired in the code (contexts, API routes, scheduler,
 * plan config); these networks are simply not rendered in the UI. To bring
 * one back, remove it from this list.
 *
 * Only LinkedIn, Mastodon, Bluesky and Discord are shown for now.
 */
export const HIDDEN_PLATFORMS: readonly string[] = [
  "threads",
  "threadsz",
  "facebook",
  "instagram",
  "reddit",
  "x",
  "twitter",
];

export function isPlatformHidden(platform: string): boolean {
  return HIDDEN_PLATFORMS.includes(platform);
}

export function isPlatformVisible(platform: string): boolean {
  return !isPlatformHidden(platform);
}
