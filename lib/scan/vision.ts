import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import type { CardTexts } from "./catalog";

/**
 * Stage 2 of card recognition (Spec 4.2): ask Claude Vision to read a card photo.
 * Server-side only – needs ANTHROPIC_API_KEY. The user always confirms the match.
 */

export const DEFAULT_VISION_MODEL = "claude-haiku-5-5";

export const VisionCardSchema = z.object({
  name: z.string().describe("Card name exactly as printed, e.g. 'Glurak-ex'"),
  setCode: z
    .string()
    .nullable()
    .describe("Printed set code in the bottom-left box, e.g. 'PAF', 'SV2a'; null if none"),
  number: z.string().describe("Collector number before the slash, e.g. '110' or 'TG07'"),
  total: z.string().nullable().describe("Number after the slash, e.g. '091'; null if none"),
  language: z.enum(["de", "en", "ja", "other"]).describe("Language the card is printed in"),
  variant: z
    .enum(["normal", "holo", "reverse", "unknown"])
    .describe("normal, holo (artwork holo/full art) or reverse (reverse holo frame)"),
  confidence: z.number().min(0).max(1).describe("How sure you are about name + number"),
});

export type VisionCard = z.infer<typeof VisionCardSchema>;

/** What Claude read, in the form the catalog search expects. */
export function visionTexts(card: VisionCard): CardTexts {
  return {
    names: [card.name],
    numbers: [card.total ? `${card.number}/${card.total}` : card.number],
    code: card.setCode ?? undefined,
  };
}

const PROMPT = `You see a photo of one Pokémon trading card (most are German).
Read what is printed on the card:
- name: the card name at the top, exactly as printed (keep suffixes like "-ex", "V", "VMAX").
- setCode, number, total: from the small line at the bottom left, e.g. "G PAF DE 110/091"
  means setCode "PAF", number "110", total "091". The single letter (G, H, ...) is the
  regulation mark, not the set code. Older cards have no set code (use null) and print the
  number at the bottom right.
- language, variant, confidence as described in the schema.
Only report what you can read. If a field is unreadable, give your best guess and lower confidence.`;

export interface VisionResult {
  card: VisionCard | null;
  usage: { inputTokens: number; outputTokens: number };
  stopReason: string | null;
}

export async function readCardWithVision(
  image: { data: Buffer; mediaType: "image/jpeg" | "image/png" | "image/webp" },
  options: { model?: string; client?: Anthropic } = {},
): Promise<VisionResult> {
  const client = options.client ?? new Anthropic({ timeout: 30_000, maxRetries: 1 });
  const response = await client.messages.parse({
    model: options.model ?? process.env.VISION_MODEL ?? DEFAULT_VISION_MODEL,
    max_tokens: 2000,
    output_config: { effort: "low", format: zodOutputFormat(VisionCardSchema) },
    messages: [
      {
        role: "user",
        content: [
          {
            type: "image",
            source: {
              type: "base64",
              media_type: image.mediaType,
              data: image.data.toString("base64"),
            },
          },
          { type: "text", text: PROMPT },
        ],
      },
    ],
  });

  return {
    // null on refusal or unparsable output -> caller falls back to manual search
    card: response.stop_reason === "refusal" ? null : (response.parsed_output ?? null),
    usage: {
      inputTokens: response.usage.input_tokens,
      outputTokens: response.usage.output_tokens,
    },
    stopReason: response.stop_reason,
  };
}
