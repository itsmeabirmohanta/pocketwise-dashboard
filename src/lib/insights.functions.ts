import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const TxSchema = z.object({
  type: z.enum(["income", "expense"]),
  amount: z.number(),
  category: z.string().max(40),
  date: z.string().max(10),
  description: z.string().max(200),
});

export type AiTip = { title: string; detail: string; estimatedMonthlySaving: number };

export const getAiInsights = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ transactions: z.array(TxSchema).max(500), monthlyBudget: z.number(), currency: z.string().length(3).default("USD") }).parse(d))
  .handler(async ({ data }): Promise<{ tips: AiTip[]; error?: string }> => {
    try {
      const apiKey = process.env["ANTHROPIC_API_KEY"];
      if (!apiKey) throw new Error("ANTHROPIC_API_KEY is not set");
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: "claude-haiku-5-5",
          max_tokens: 1024,
          system:
            "You are a friendly personal finance coach for students and young earners. Give 3-4 specific, actionable saving suggestions based only on the transactions provided. Reference real amounts and categories. Amounts are in the currency given by the `currency` field. Respond with ONLY JSON of the form {\"tips\":[{\"title\":string,\"detail\":string,\"estimatedMonthlySaving\":number}]} and no other text.",
          messages: [{ role: "user", content: JSON.stringify(data) }],
        }),
      });
      if (!res.ok) throw new Error(`Anthropic API ${res.status}`);
      const body = (await res.json()) as { content?: { type: string; text?: string }[] };
      const text = (body.content ?? []).map((c) => (c.type === "text" ? c.text : "")).join("");
      const json = text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1);
      const parsed = JSON.parse(json) as { tips: AiTip[] };
      return { tips: parsed.tips };
    } catch (e) {
      console.error("AI insights failed", e);
      return { tips: [], error: "AI suggestions are unavailable right now. Please try again in a moment." };
    }
  });
