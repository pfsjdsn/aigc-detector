import { detect as localDetect } from "./local-detector";

const LLM_PROMPT = `你是一个 AI 文本检测专家。请分析以下文本，仅回复一个 JSON 对象，格式为 {"probability": 0.X}，其中 probability 是 0~1 之间的小数，表示该文本由 AI 生成的可能性。`;

interface LlmConfig {
  apiKey?: string;
  baseUrl?: string;
  model?: string;
  allowFallback?: boolean;
}

function getLlmConfig(): LlmConfig {
  return {
    apiKey: process.env.LLM_API_KEY || "",
    baseUrl: process.env.LLM_BASE_URL || "https://api.openai.com",
    model: process.env.LLM_MODEL || "gpt-4o-mini",
    allowFallback: process.env.LLM_ALLOW_FALLBACK !== "false",
  };
}

function fallbackDetect(text: string): number {
  let score = 0.5;
  if (/综上所述/.test(text)) score += 0.15;
  if (/首先/.test(text) && /其次/.test(text)) score += 0.12;
  if (/一方面/.test(text) && /另一方面/.test(text)) score += 0.1;
  if (/值得注意的是/.test(text)) score += 0.08;
  if (/总而言之/.test(text)) score += 0.1;
  return Math.min(score, 1);
}

function parseProbability(content: string): number | null {
  try {
    const jsonMatch = content.match(/\{[^}]+\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      if (typeof parsed.probability === "number") {
        return Math.max(0, Math.min(1, parsed.probability));
      }
    }
    const numMatch = content.match(/0\.\d+/);
    if (numMatch) {
      return Math.max(0, Math.min(1, parseFloat(numMatch[0])));
    }
  } catch {
    // parse failed
  }
  return null;
}

export async function detect(text: string): Promise<number> {
  const config = getLlmConfig();

  if (!config.apiKey) {
    if (config.allowFallback) {
      return fallbackDetect(text);
    }
    throw new Error("LLM API Key 未配置");
  }

  try {
    const response = await fetch(`${config.baseUrl}/v1/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: config.model,
        messages: [
          { role: "system", content: LLM_PROMPT },
          { role: "user", content: text },
        ],
        temperature: 0.1,
        max_tokens: 50,
      }),
      signal: AbortSignal.timeout(30000),
    });

    if (!response.ok) {
      throw new Error(`LLM API error: ${response.status}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || "";
    const probability = parseProbability(content);

    if (probability !== null) {
      return probability;
    }

    if (config.allowFallback) {
      return fallbackDetect(text);
    }
    return localDetect(text);
  } catch (error) {
    if (config.allowFallback) {
      return fallbackDetect(text);
    }
    throw error;
  }
}
