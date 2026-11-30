import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { GatewayError, generateResponse } from "@lovable.dev/ai-gateway";

const TxSchema = z.object({
  type: z.enum(["income", "expense"]),
  amount: z.number(),
  category: z.string().max(40),
  date: z.string().max(10),
  description: z.string().max(200),
});

export type AiTip = { title: string; detail: string; estimatedMonthlySaving: number };

export const getAiInsights = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ transactions: z.array(TxSchema).max(500), monthlyBudget: z.number() }).parse(d))
  .handler(async ({ data }): Promise<{ tips: AiTip[]; error?: string }> => {
    try {
      const res = await generateResponse({
        model: "openai/gpt-6-astra",
        instructions:
          "You are a friendly personal finance coach for students and young earners. Give 3-4 specific, actionable saving suggestions based only on the transactions provided. Reference real amounts and categories. Amounts are USD.",
        input: JSON.stringify(data),
        text: {
          format: {
            type: "json_schema",
            name: "insights",
            strict: true,
            schema: {
              type: "object",
              additionalProperties: false,
              required: ["tips"],
              properties: {
                tips: {
                  type: "array",
                  items: {
                    type: "object",
                    additionalProperties: false,
                    required: ["title", "detail", "estimatedMonthlySaving"],
                    properties: {
                      title: { type: "string" },
                      detail: { type: "string" },
                      estimatedMonthlySaving: { type: "number" },
                    },
                  },
                },
              },
            },
          },
        },
      });
      let text = "";
      for (const item of res.output ?? []) {
        if (item.type === "message") {
          for (const c of item.content) if (c.type === "output_text") text += c.text;
        }
      }
      const parsed = JSON.parse(text) as { tips: AiTip[] };
      return { tips: parsed.tips };
    } catch (e) {
      console.error("AI insights failed", e instanceof GatewayError ? { code: e.code, ids: e.ids } : e);
      return { tips: [], error: "AI suggestions are unavailable right now. Please try again in a moment." };
    }
  });
