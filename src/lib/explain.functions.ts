import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { generateText } from "ai";

function extractJson(raw: string): unknown {
  let s = raw.trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "").trim();
  const start = s.search(/[\[{]/);
  const end = Math.max(s.lastIndexOf("}"), s.lastIndexOf("]"));
  if (start === -1 || end === -1) throw new Error("No JSON found in response");
  s = s.slice(start, end + 1);
  try { return JSON.parse(s); } catch {
    s = s.replace(/,\s*([}\]])/g, "$1").replace(/[\x00-\x1F\x7F]/g, "");
    return JSON.parse(s);
  }
}
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";

const InputSchema = z.object({
  topic: z.string().trim().min(2).max(200),
});

const OutputSchema = z.object({
  topic: z.string(),
  beginner: z.object({
    summary: z.string(),
    analogy: z.string(),
    example: z.string(),
  }),
  intermediate: z.object({
    summary: z.string(),
    analogy: z.string(),
    example: z.string(),
  }),
  expert: z.object({
    summary: z.string(),
    analogy: z.string(),
    example: z.string(),
  }),
  keyTerms: z.array(z.object({ term: z.string(), definition: z.string() })).max(8),
});

export type ExplainResult = z.infer<typeof OutputSchema>;

export const explainTopic = createServerFn({ method: "POST" })
  .inputValidator((data) => InputSchema.parse(data))
  .handler(async ({ data }) => {
    const apiKey = process.env.LOVABLE_API_KEY;
    if (!apiKey) throw new Error("AI is not configured. Please enable Lovable AI.");

    const gateway = createOpenAICompatible({
      name: "lovable",
      baseURL: "https://ai.gateway.lovable.dev/v1",
      headers: {
        "Lovable-API-Key": apiKey,
        "X-Lovable-AIG-SDK": "vercel-ai-sdk",
      },
    });

    try {
      const { text } = await generateText({
        model: gateway("google/gemini-3-flash-preview"),
        prompt: `Explain the topic "${data.topic}" at three levels of depth.

For each level (beginner, intermediate, expert), provide:
- summary: 2-4 sentences appropriate to that level
- analogy: a vivid, concrete analogy that fits that audience
- example: a real-world example illustrating the idea

Beginner = curious 12-year-old. No jargon.
Intermediate = an interested adult with general knowledge. Light technical terms allowed.
Expert = a domain practitioner. Use precise technical language and edge cases.

Also include up to 6 keyTerms (term + short definition) relevant to the topic.

Set the "topic" field to: "${data.topic}".

Respond with ONLY a single valid JSON object (no markdown fences, no prose) matching this exact shape:
{"topic":string,"beginner":{"summary":string,"analogy":string,"example":string},"intermediate":{"summary":string,"analogy":string,"example":string},"expert":{"summary":string,"analogy":string,"example":string},"keyTerms":[{"term":string,"definition":string}]}`,
      });
      const parsed = extractJson(text);
      return OutputSchema.parse(parsed);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Unknown error";
      if (/429/.test(msg)) throw new Error("Rate limit reached. Please try again in a moment.");
      if (/402/.test(msg)) throw new Error("AI credits exhausted. Add credits in workspace settings.");
      throw new Error(`Couldn't generate explanation: ${msg}`);
    }
  });
