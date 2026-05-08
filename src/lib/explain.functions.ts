import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { generateObject } from "ai";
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
      const { object } = await generateObject({
        model: gateway("google/gemini-3-flash-preview"),
        schema: OutputSchema,
        mode: "json",
        prompt: `Explain the topic "${data.topic}" at three levels of depth.

For each level (beginner, intermediate, expert), provide:
- summary: 2-4 sentences appropriate to that level
- analogy: a vivid, concrete analogy that fits that audience
- example: a real-world example illustrating the idea

Beginner = curious 12-year-old. No jargon.
Intermediate = an interested adult with general knowledge. Light technical terms allowed.
Expert = a domain practitioner. Use precise technical language and edge cases.

Also include up to 6 keyTerms (term + short definition) relevant to the topic.

Set the "topic" field to: "${data.topic}". Respond ONLY with the structured object.`,
      });
      return object;
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Unknown error";
      if (/429/.test(msg)) throw new Error("Rate limit reached. Please try again in a moment.");
      if (/402/.test(msg)) throw new Error("AI credits exhausted. Add credits in workspace settings.");
      throw new Error(`Couldn't generate explanation: ${msg}`);
    }
  });
