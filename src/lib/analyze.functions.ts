import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const InputSchema = z.object({
  query: z.string().trim().min(2).max(200),
  pastedReviews: z.string().trim().max(50000).optional(),
});

export type Review = {
  title?: string;
  text: string;
  rating: number;
  date?: string;
  author?: string;
};

export type CompanyInfo = {
  name: string;
  domain: string;
  logo?: string;
  trustScore?: number;
  numberOfReviews?: number;
  websiteUrl?: string;
};

export type Insights = {
  overallSentiment: "positive" | "mixed" | "negative";
  sentimentScore: number; // 0-100
  summary: string;
  themes: { theme: string; sentiment: "positive" | "negative" | "neutral"; mentions: number; description: string }[];
  topPraises: string[];
  topComplaints: string[];
  customerEmotions: { emotion: string; weight: number }[];
  recommendations: string[];
  notableQuotes: { quote: string; sentiment: "positive" | "negative" }[];
};

export type AnalysisResult = {
  company: CompanyInfo;
  reviews: Review[];
  reviewsAnalyzed: number;
  insights: Insights;
};

function extractDomain(input: string): string {
  let s = input.trim().toLowerCase();
  s = s.replace(/^https?:\/\//, "").replace(/^www\./, "");
  // handle trustpilot URLs
  const tp = s.match(/trustpilot\.com\/review\/([^/?#]+)/);
  if (tp) return tp[1];
  s = s.split("/")[0];
  return s;
}

async function fetchTrustpilotPage(domain: string, page = 1): Promise<string> {
  const url = `https://www.trustpilot.com/review/${domain}${page > 1 ? `?page=${page}` : ""}`;
  const res = await fetch(url, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      "Accept-Language": "en-US,en;q=0.9",
    },
  });
  if (!res.ok) throw new Error(`Trustpilot returned ${res.status} for ${domain}`);
  return await res.text();
}

function parseTrustpilot(html: string): { company: CompanyInfo; reviews: Review[] } | null {
  const m = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  if (!m) return null;
  let data: any;
  try {
    data = JSON.parse(m[1]);
  } catch {
    return null;
  }
  const pageProps = data?.props?.pageProps;
  if (!pageProps) return null;
  const biz = pageProps.businessUnit ?? {};
  const reviewsArr: any[] = pageProps.reviews ?? [];
  const company: CompanyInfo = {
    name: biz.displayName ?? biz.identifyingName ?? "Unknown",
    domain: biz.identifyingName ?? "",
    logo: biz.profileImage?.image?.image?.png ?? biz.logoUrl ?? undefined,
    trustScore: biz.trustScore ?? undefined,
    numberOfReviews: biz.numberOfReviews?.total ?? biz.numberOfReviews ?? undefined,
    websiteUrl: biz.websiteUrl ?? undefined,
  };
  const reviews: Review[] = reviewsArr.map((r) => ({
    title: r.title,
    text: r.text ?? "",
    rating: r.rating ?? 0,
    date: r.dates?.publishedDate ?? r.dates?.experiencedDate,
    author: r.consumer?.displayName,
  }));
  return { company, reviews };
}

async function callLovableAI(reviews: Review[], company: CompanyInfo): Promise<Insights> {
  const LOVABLE_API_KEY = process.env.LOVABLE_API_KEY;
  if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

  const reviewBlock = reviews
    .slice(0, 80)
    .map((r, i) => `#${i + 1} [${r.rating}/5] ${r.title ? `"${r.title}" — ` : ""}${r.text}`)
    .join("\n\n");

  const tools = [
    {
      type: "function",
      function: {
        name: "report_insights",
        description: "Return structured customer insights about the company.",
        parameters: {
          type: "object",
          properties: {
            overallSentiment: { type: "string", enum: ["positive", "mixed", "negative"] },
            sentimentScore: { type: "number", description: "0-100 where 100 is most positive" },
            summary: { type: "string", description: "2-3 sentence executive summary of what customers think" },
            themes: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  theme: { type: "string" },
                  sentiment: { type: "string", enum: ["positive", "negative", "neutral"] },
                  mentions: { type: "number" },
                  description: { type: "string" },
                },
                required: ["theme", "sentiment", "mentions", "description"],
              },
            },
            topPraises: { type: "array", items: { type: "string" } },
            topComplaints: { type: "array", items: { type: "string" } },
            customerEmotions: {
              type: "array",
              items: {
                type: "object",
                properties: { emotion: { type: "string" }, weight: { type: "number" } },
                required: ["emotion", "weight"],
              },
            },
            recommendations: { type: "array", items: { type: "string" } },
            notableQuotes: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  quote: { type: "string" },
                  sentiment: { type: "string", enum: ["positive", "negative"] },
                },
                required: ["quote", "sentiment"],
              },
            },
          },
          required: [
            "overallSentiment",
            "sentimentScore",
            "summary",
            "themes",
            "topPraises",
            "topComplaints",
            "customerEmotions",
            "recommendations",
            "notableQuotes",
          ],
        },
      },
    },
  ];

  const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${LOVABLE_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "google/gemini-3-flash-preview",
      messages: [
        {
          role: "system",
          content:
            "You are a customer insights analyst. Analyze real customer reviews and produce honest, actionable insights. Identify recurring themes (5-8), most-loved aspects, top pain points, and concrete recommendations. Always call the report_insights tool.",
        },
        {
          role: "user",
          content: `Company: ${company.name} (${company.domain})\nTrustScore: ${company.trustScore ?? "?"} | Total reviews: ${company.numberOfReviews ?? "?"}\n\nAnalyze these ${reviews.length} customer reviews:\n\n${reviewBlock}`,
        },
      ],
      tools,
      tool_choice: { type: "function", function: { name: "report_insights" } },
    }),
  });

  if (res.status === 429) throw new Error("AI rate limit exceeded. Please try again in a moment.");
  if (res.status === 402) throw new Error("AI credits exhausted. Please add credits in workspace settings.");
  if (!res.ok) {
    const t = await res.text();
    throw new Error(`AI gateway error ${res.status}: ${t}`);
  }
  const data = await res.json();
  const args = data?.choices?.[0]?.message?.tool_calls?.[0]?.function?.arguments;
  if (!args) throw new Error("AI did not return structured insights");
  return JSON.parse(args) as Insights;
}

function parsePastedReviews(text: string): Review[] {
  // Split on blank lines or numbered separators; treat each block as one review.
  const blocks = text
    .split(/\n\s*\n|\n(?=\s*(?:#|\d+[\).])\s)/)
    .map((b) => b.trim())
    .filter((b) => b.length > 10);
  return blocks.map((b) => {
    const ratingMatch = b.match(/(\d(?:\.\d)?)\s*\/\s*5|\b([1-5])\s*stars?\b/i);
    const rating = ratingMatch ? Number(ratingMatch[1] ?? ratingMatch[2]) : 0;
    return { text: b.replace(/^[#\d\).\s-]+/, ""), rating };
  });
}

export const analyzeCompany = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => InputSchema.parse(d))
  .handler(async ({ data }): Promise<AnalysisResult> => {
    const domain = extractDomain(data.query);

    let company: CompanyInfo | null = null;
    const allReviews: Review[] = [];

    // Try Trustpilot first (often blocked by Cloudflare from server environments)
    const pages = await Promise.all([
      fetchTrustpilotPage(domain, 1).catch(() => null),
      fetchTrustpilotPage(domain, 2).catch(() => null),
      fetchTrustpilotPage(domain, 3).catch(() => null),
    ]);
    for (const html of pages) {
      if (!html) continue;
      const parsed = parseTrustpilot(html);
      if (!parsed) continue;
      if (!company) company = parsed.company;
      allReviews.push(...parsed.reviews);
    }

    // Fallback: use pasted reviews when Trustpilot is unreachable
    if (allReviews.length === 0 && data.pastedReviews && data.pastedReviews.length > 20) {
      const pasted = parsePastedReviews(data.pastedReviews);
      if (pasted.length > 0) {
        company = { name: domain, domain };
        allReviews.push(...pasted);
      }
    }

    if (!company || allReviews.length === 0) {
      throw new Error(
        `Couldn't load Trustpilot reviews for "${domain}". Trustpilot blocks automated requests, so try pasting reviews directly using the "Paste reviews" option below.`,
      );
    }

    const insights = await callLovableAI(allReviews, company);

    return {
      company,
      reviews: allReviews,
      reviewsAnalyzed: allReviews.length,
      insights,
    };
  });
