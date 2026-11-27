/**
 * HreflangTags - International SEO Component
 * Tells search engines which language versions exist for each page
 */

import { seoConfig } from "@/lib/seo/config";

interface HreflangTagsProps {
  currentPath?: string;
}

/**
 * Supported locales with their hreflang codes
 * - fr: French (France)
 * - en-us: English (United States)
 * - x-default: Fallback for unmatched languages
 */
const LOCALES = [
  { code: "en", hreflang: "en-us", name: "English (US)" },
  { code: "fr", hreflang: "fr", name: "Français" },
  { code: "es", hreflang: "es", name: "Español" },
  { code: "pt", hreflang: "pt", name: "Português" },
] as const;

/**
 * Generate hreflang URLs for a given path
 * Uses query parameter approach: ?lang=fr or ?lang=en
 * This works with POSTY's client-side i18n system
 */
export function getHreflangUrls(path: string = "/") {
  const baseUrl = seoConfig.siteUrl;
  const cleanPath = path.startsWith("/") ? path : `/${path}`;

  return LOCALES.map((locale) => ({
    hreflang: locale.hreflang,
    href: `${baseUrl}${cleanPath}${cleanPath.includes("?") ? "&" : "?"}lang=${locale.code}`,
  }));
}

/**
 * HreflangTags Component
 * Renders link rel="alternate" tags for international SEO
 */
export default function HreflangTags({ currentPath = "/" }: HreflangTagsProps) {
  const baseUrl = seoConfig.siteUrl;
  const cleanPath = currentPath.startsWith("/") ? currentPath : `/${currentPath}`;

  // Remove any existing lang parameter from path
  const pathWithoutLang = cleanPath.split("?")[0];

  return (
    <>
      {LOCALES.map((locale) => (
        <link
          key={locale.code}
          rel="alternate"
          hrefLang={locale.hreflang}
          href={`${baseUrl}${pathWithoutLang}?lang=${locale.code}`}
        />
      ))}

      {/* x-default: fallback for users whose language isn't specified */}
      <link
        rel="alternate"
        hrefLang="x-default"
        href={`${baseUrl}${pathWithoutLang}`}
      />
    </>
  );
}

/**
 * Metadata `alternates` for a page: the canonical URL only.
 *
 * No hreflang `languages` on purpose (2026-10-22): the language is switched
 * client-side, so `?lang=xx` serves the same English HTML and is not a
 * localized page. Declaring it as one sent contradictory signals. Re-add
 * languages only once real server-rendered localized URLs exist (e.g. /fr/...).
 */
export function getAlternateLanguages(path: string = "/") {
  const baseUrl = seoConfig.siteUrl;
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  const pathWithoutLang = cleanPath.split("?")[0];

  return {
    canonical: `${baseUrl}${pathWithoutLang}`,
  };
}

export { LOCALES };
