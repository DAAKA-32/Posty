import { Metadata } from "next";
import { defaultOgImage } from "@/lib/seo/config";
import { getAlternateLanguages } from "@/components/seo/HreflangTags";
import PageContent from "./PageContent";
import { translations } from "./translations";

const path = "/ai-linkedin-post-generator";

export async function generateMetadata(
  { searchParams }: { searchParams: Promise<{ lang?: string }> }
): Promise<Metadata> {
  const { lang } = await searchParams;
  const resolved = (lang && lang in translations ? lang : "en") as keyof typeof translations;
  const t = translations[resolved];
  const alternates = getAlternateLanguages(path);

  return {
    // Absolute: the title already carries the brand ("| Posty").
    title: { absolute: t.meta.title },
    description: t.meta.description,
    alternates,
    openGraph: {
      title: t.meta.title,
      description: t.meta.description,
      url: `https://postyapp.ai${path}`,
      siteName: "Posty AI",
      type: "website",
      images: [defaultOgImage],
    },
  };
}

export default async function AILinkedInPostGeneratorPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const { lang } = await searchParams;
  return <PageContent lang={lang && lang in translations ? lang : "en"} />;
}
