/**
 * JSON-LD Structured Data Components
 * Rich snippets for search engines
 * Comprehensive Schema.org implementation for Posty
 */

import { seoConfig, structuredData } from "@/lib/seo/config";

/**
 * Type definitions for structured data
 */
interface FAQItem {
  question: string;
  answer: string;
}

interface BreadcrumbItem {
  name: string;
  url?: string;
}

interface HowToStep {
  name: string;
  text: string;
  image?: string;
}

/**
 * Organization Schema - Global brand presence
 */
export function OrganizationJsonLd() {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(structuredData.organization),
      }}
    />
  );
}

/**
 * Software Application Schema - App store presence
 */
export function SoftwareApplicationJsonLd() {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(structuredData.softwareApplication),
      }}
    />
  );
}

/**
 * Website Schema - Site-wide search box
 */
export function WebsiteJsonLd() {
  const schema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${seoConfig.siteUrl}/#website`,
    // Site name shown by Google: matches the homepage title brand ("Posty AI").
    name: seoConfig.siteName,
    // Brand-entity disambiguation — see Organization.alternateName for rationale.
    alternateName: ["Posty", "Posty IA", "PostyApp", "Posty App"],
    url: seoConfig.siteUrl,
    description:
      "Posty AI — your AI marketing agent for professionals. It learns your business, writes your content and publishes it on your professional networks.",
    publisher: {
      "@type": "Organization",
      "@id": `${seoConfig.siteUrl}/#organization`,
      name: seoConfig.brandName,
    },
    // The server-rendered site is English (language switches client-side).
    inLanguage: "en",
    // No SearchAction: the site has no search results page (and Google retired
    // the sitelinks search box in 2024).
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(schema),
      }}
    />
  );
}

/**
 * FAQ Page Schema - For pages with FAQ sections
 */
export function FaqJsonLd({
  questions,
}: {
  questions: { question: string; answer: string }[];
}) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(structuredData.faqPage(questions)),
      }}
    />
  );
}

/**
 * Product Schema - For pricing page
 */
export function ProductJsonLd({
  name,
  description,
  price,
  currency = "EUR",
}: {
  name: string;
  description: string;
  price: number;
  currency?: string;
}) {
  const schema = {
    "@context": "https://schema.org",
    "@type": "Product",
    name,
    description,
    brand: {
      "@type": "Brand",
      name: seoConfig.brandName,
    },
    offers: {
      "@type": "Offer",
      price: price.toString(),
      priceCurrency: currency,
      availability: "https://schema.org/InStock",
      seller: {
        "@type": "Organization",
        name: seoConfig.brandName,
      },
    },
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(schema),
      }}
    />
  );
}

/**
 * Breadcrumb Schema - For navigation clarity
 */
export function BreadcrumbJsonLd({
  items,
}: {
  items: { name: string; url?: string }[];
}) {
  const schema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      ...(item.url && { item: `${seoConfig.siteUrl}${item.url}` }),
    })),
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(schema),
      }}
    />
  );
}

/**
 * HowTo Schema - Step-by-step instructions for rich snippets
 * Perfect for showing process in Google search results
 */
export function HowToJsonLd({
  name,
  description,
  steps,
  totalTime,
  lang = "fr",
}: {
  name: string;
  description: string;
  steps: HowToStep[];
  totalTime?: string; // ISO 8601 duration format, e.g., "PT30S" for 30 seconds
  lang?: string;
}) {
  const langMap: Record<string, string> = { fr: "fr-FR", en: "en-US", es: "es-ES", pt: "pt-PT" };
  const schema = {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name,
    description,
    inLanguage: langMap[lang] || "en-US",
    ...(totalTime && { totalTime }),
    step: steps.map((step, index) => ({
      "@type": "HowToStep",
      position: index + 1,
      name: step.name,
      text: step.text,
      ...(step.image && { image: step.image }),
    })),
    tool: {
      "@type": "HowToTool",
      name: "Posty AI - AI marketing agent for LinkedIn",
    },
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(schema),
      }}
    />
  );
}

/**
 * Article Schema - For blog posts and guides (future content)
 */
export function ArticleJsonLd({
  headline,
  description,
  image,
  datePublished,
  dateModified,
  author,
  lang = "fr",
}: {
  headline: string;
  description: string;
  image?: string;
  datePublished: string;
  dateModified?: string;
  author: string;
  lang?: string;
}) {
  const articleLangMap: Record<string, string> = { fr: "fr-FR", en: "en-US", es: "es-ES", pt: "pt-PT" };
  const schema = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline,
    description,
    image: image || `${seoConfig.siteUrl}/og-image.png`,
    datePublished,
    dateModified: dateModified || datePublished,
    inLanguage: articleLangMap[lang || "en"] || "en-US",
    author: {
      "@type": "Person",
      name: author,
    },
    publisher: {
      "@type": "Organization",
      name: seoConfig.brandName,
      logo: {
        "@type": "ImageObject",
        url: `${seoConfig.siteUrl}/favicon-512.png`,
      },
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": seoConfig.siteUrl,
    },
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(schema),
      }}
    />
  );
}

/**
 * VideoObject Schema - For video tutorials (future content)
 */
export function VideoJsonLd({
  name,
  description,
  thumbnailUrl,
  uploadDate,
  duration,
  contentUrl,
}: {
  name: string;
  description: string;
  thumbnailUrl: string;
  uploadDate: string;
  duration: string; // ISO 8601 format
  contentUrl?: string;
}) {
  const schema = {
    "@context": "https://schema.org",
    "@type": "VideoObject",
    name,
    description,
    thumbnailUrl,
    uploadDate,
    duration,
    ...(contentUrl && { contentUrl }),
    publisher: {
      "@type": "Organization",
      name: seoConfig.brandName,
      logo: {
        "@type": "ImageObject",
        url: `${seoConfig.siteUrl}/favicon-512.png`,
      },
    },
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(schema),
      }}
    />
  );
}

/**
 * Combined Schema for Homepage - All relevant schemas
 */
export function HomepageJsonLd() {
  return (
    <>
      <OrganizationJsonLd />
      <WebsiteJsonLd />
      <SoftwareApplicationJsonLd />
    </>
  );
}

/**
 * Person Schema - For founder/team member E-E-A-T signals
 */
export function PersonJsonLd({
  name,
  jobTitle,
  url,
  sameAs = [],
  worksFor,
  description,
}: {
  name: string;
  jobTitle: string;
  url?: string;
  sameAs?: string[];
  worksFor?: string;
  description?: string;
}) {
  const schema = {
    "@context": "https://schema.org",
    "@type": "Person",
    name,
    jobTitle,
    ...(url && { url }),
    ...(description && { description }),
    ...(sameAs.length > 0 && { sameAs }),
    ...(worksFor && {
      worksFor: {
        "@type": "Organization",
        name: worksFor,
        url: seoConfig.siteUrl,
      },
    }),
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(schema),
      }}
    />
  );
}

/**
 * About Page Schema - Complete E-E-A-T structured data
 */
export function AboutPageJsonLd() {
  const foundersSchema = [
    {
      "@context": "https://schema.org",
      "@type": "Person",
      "@id": `${seoConfig.siteUrl}/#founder-emilien`,
      name: "Emilien Nepveu",
      jobTitle: "Co-Founder & Co-CEO, CTO",
      description: "Co-founder of Posty AI, in charge of engineering, UX/UI design and AI integration.",
      url: `${seoConfig.siteUrl}/about`,
      sameAs: ["https://www.linkedin.com/in/emilien-nepveu-58a38127a/"],
      worksFor: {
        "@type": "Organization",
        "@id": `${seoConfig.siteUrl}/#organization`,
        name: "Posty AI",
      },
      knowsAbout: [
        "Artificial Intelligence",
        "Growth Marketing",
        "Product Development",
        "Personal Branding",
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "Person",
      "@id": `${seoConfig.siteUrl}/#founder-come`,
      name: "Côme Maubert",
      jobTitle: "Co-Founder & Co-CEO, CFO",
      description: "Co-founder of Posty AI, in charge of financing, advertising strategy and business development.",
      url: `${seoConfig.siteUrl}/about`,
      sameAs: ["https://www.linkedin.com/in/c%C3%B4me-maubert-delamoriniere-a884693b3/"],
      worksFor: {
        "@type": "Organization",
        "@id": `${seoConfig.siteUrl}/#organization`,
        name: "Posty AI",
      },
      knowsAbout: [
        "Startup Financing",
        "Business Development",
        "Advertising & Acquisition",
      ],
    },
  ];

  const organizationSchema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${seoConfig.siteUrl}/#organization`,
    name: "Posty AI",
    alternateName: ["Posty", "PostyApp", "Posty App", "postyapp.ai"],
    url: seoConfig.siteUrl,
    logo: `${seoConfig.siteUrl}/favicon-512.png`,
    description: seoConfig.mission,
    foundingDate: "2024",
    founder: [
      { "@id": `${seoConfig.siteUrl}/#founder-emilien` },
      { "@id": `${seoConfig.siteUrl}/#founder-come` },
    ],
    slogan: "Your marketing, moving forward",
    numberOfEmployees: {
      "@type": "QuantitativeValue",
      minValue: 1,
      maxValue: 10,
    },
    areaServed: {
      "@type": "Place",
      name: "Worldwide",
    },
    contactPoint: {
      "@type": "ContactPoint",
      email: seoConfig.supportEmail,
      contactType: "customer support",
    },
  };

  const webPageSchema = {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    "@id": `${seoConfig.siteUrl}/about`,
    // English: the server-rendered /about page is English.
    name: "About Posty AI",
    description: "Meet Posty AI, the AI marketing agent for professionals: our mission, our vision and our team.",
    url: `${seoConfig.siteUrl}/about`,
    isPartOf: {
      "@type": "WebSite",
      "@id": `${seoConfig.siteUrl}/#website`,
      name: "Posty AI",
    },
    about: {
      "@id": `${seoConfig.siteUrl}/#organization`,
    },
    mainEntity: {
      "@id": `${seoConfig.siteUrl}/#organization`,
    },
    inLanguage: "en",
  };

  return (
    <>
      {foundersSchema.map((schema, i) => (
        <script
          key={`founder-${i}`}
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(schema),
          }}
        />
      ))}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(organizationSchema),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(webPageSchema),
        }}
      />
    </>
  );
}
