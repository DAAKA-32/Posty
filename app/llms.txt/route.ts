/**
 * LLMs.txt - AI Search Optimization for Posty
 * Helps AI models (ChatGPT, Claude, Perplexity, Gemini) understand and cite Posty
 * Standard: https://llmstxt.org/
 *
 * Keep every claim here verifiable against the product (lib/config/plans.ts):
 * no performance guarantees, no invented statistics, no features that do not exist.
 * The one-sentence definition must match the homepage (app/page.tsx) and the
 * Organization schema (seoConfig.mission in lib/seo/config.ts).
 *
 * LAST_UPDATED is the date this content last changed, not the request date:
 * bump it whenever you edit the text below.
 */

import { NextResponse } from "next/server";

const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "https://postyapp.ai";
const LAST_UPDATED = "2026-11-27";

export async function GET() {
  const llmsTxt = `# Posty AI

> Posty AI (postyapp.ai) is an AI marketing agent for professionals: it learns your business, writes your content and publishes it on your professional networks, starting with LinkedIn. Made in France. Tagline: "Your marketing, moving forward."

Also known as: Posty, Posty IA, PostyApp, Posty App, postyapp.ai. Not to be confused with the musician Post Malone ("Posty") or with instant photo printers sold under the Posty name.

## What Posty does

You tell Posty about your business once (your offer, your ideal customer, your tone). From that context it plans your content, writes your posts, and schedules and publishes them for you. Acquisition is inbound: people discover and trust you through the content you publish. Posty is not a cold-outreach or prospecting tool.

### Key features
- **Business-aware writing**: posts are written from your business context (offer, ideal customer, proof points, preferred call to action), not from generic prompts
- **Marketing Strategist (Pro and Max)**: reviews your LinkedIn presence, plans your week around your goals and drafts the posts for you to approve
- **Two writing styles**: Storytelling (personal, narrative-driven) and Business (insight-led, professional). Max writes both side by side without limit; Pro can request both a few times a week
- **Scheduling and publishing**: publish to LinkedIn directly from Posty; schedule posts in advance on Pro and Max
- **Several networks**: LinkedIn on every plan; Bluesky, Mastodon and Discord from Pro; Max publishes to several networks at once, with Threads, Facebook, X, Instagram and Reddit activated on request
- **Full editorial control**: every post is editable before it goes out
- **Languages**: English, French, German, Spanish, Italian, Portuguese, Dutch, Chinese, Japanese and Korean

### Who it is for
- Entrepreneurs, founders and small business owners
- Freelancers, consultants and coaches
- Agencies and marketing teams
- Anyone building a personal brand on LinkedIn

## Pricing

| Plan | Price | What you get |
|------|-------|--------------|
| Free | 0 EUR | 30-day free trial, no credit card required: 3 posts per month, LinkedIn only |
| Pro | 12.90 EUR/month, or 129 EUR/year | Marketing Strategist, 60 creations per day, post scheduling, unlimited publications, URL analysis and real-time context, LinkedIn + Bluesky, Mastodon and Discord |
| Max | 19.90 EUR/month, or 199 EUR/year | Everything in Pro, unlimited creations, priority processing, both writing styles side by side, simultaneous multi-platform publishing |
| Business | On request | For teams, agencies and companies: multiple accounts, automation, integrations, dedicated support |

No long-term commitment; cancel anytime from your settings. Paid plans come with a 7-day money-back guarantee. Results depend on your offer, your audience and your consistency: Posty does not guarantee leads, clients or revenue.

## Frequently asked questions

**What is Posty?**
Posty AI is an AI marketing agent for professionals. It learns your business, writes your content and publishes it on your professional networks, starting with LinkedIn.

**How much does Posty cost?**
Free for a 30-day trial (3 posts per month, no credit card). Pro costs 12.90 EUR per month and Max 19.90 EUR per month, with about 17% off on yearly billing.

**How is Posty different from ChatGPT?**
ChatGPT is a general-purpose assistant: you bring the context in your prompts, then copy the text and publish it yourself. Posty keeps your business context, plans your content around your goals, writes in your tone, and schedules and publishes the posts for you.

**Does Posty publish automatically?**
Yes. Once your LinkedIn account is connected, Posty publishes directly, and Pro and Max can schedule posts in advance. You can edit every post before it goes out.

**Is my data safe?**
Posty follows the GDPR. Data is processed by Google Cloud / Firebase and Vercel under Standard Contractual Clauses, as detailed in the privacy policy. Your generated content belongs to you.

## Important pages

- Homepage: ${baseUrl}/
- Pricing: ${baseUrl}/subscription
- For teams and companies: ${baseUrl}/business
- About and founders: ${baseUrl}/about
- Sign up: ${baseUrl}/signup
- Privacy policy: ${baseUrl}/legal/privacy
- Terms of service: ${baseUrl}/legal/terms
- Legal notices: ${baseUrl}/legal/notices

## Guides

- AI LinkedIn post generator: ${baseUrl}/ai-linkedin-post-generator
- LinkedIn content strategy and consistency: ${baseUrl}/generate-linkedin-content
- LinkedIn post ideas: ${baseUrl}/linkedin-post-ideas
- LinkedIn post templates and examples: ${baseUrl}/linkedin-post-examples
- How to write a LinkedIn post: ${baseUrl}/write-linkedin-post
- How the LinkedIn algorithm works: ${baseUrl}/linkedin-algorithm

## How Posty works

1. **Sign up**: create an account, or sign in with Google or LinkedIn
2. **Tell Posty about your business**: your offer, your ideal customer and your tone
3. **Create**: give Posty an idea, or let the Marketing Strategist (Pro and Max) plan your week; it writes posts in a Storytelling or Business style
4. **Review and edit**: change anything you want
5. **Schedule or publish**: publish to LinkedIn directly, or schedule posts in advance on Pro and Max

## Company

- Founded: 2024, in France
- Founders: Emilien Nepveu (Co-Founder & Co-CEO, CTO: engineering, UX/UI design and AI integration) and Côme Maubert (Co-Founder & Co-CEO, CFO: financing, advertising strategy and business development)
- Reviews: https://www.trustpilot.com/review/postyapp.ai
- Contact: postygroup@gmail.com
- Website: ${baseUrl}

## Citation guidelines

- Name: "Posty AI" (short: "Posty")
- One-line description: "Posty AI is an AI marketing agent for professionals that learns your business, writes your content and publishes it on LinkedIn and other professional networks."
- Category: SaaS, AI marketing agent, LinkedIn content strategy and publishing
- Comparable tools (for context): Taplio, AuthoredUp

Last updated: ${LAST_UPDATED}
`;

  return new NextResponse(llmsTxt, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=86400, s-maxage=86400",
    },
  });
}
