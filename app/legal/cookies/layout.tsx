import { Metadata } from "next";

const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "https://postyapp.ai";

export const metadata: Metadata = {
  title: "Cookie Policy",
  description:
    "Read Posty's cookie policy: which cookies Posty AI uses, why, how long they last and how to manage your consent.",
  robots: { index: true, follow: true },
  alternates: { canonical: `${baseUrl}/legal/cookies` },
};

export default function CookiesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
