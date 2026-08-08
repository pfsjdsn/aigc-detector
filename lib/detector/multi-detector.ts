import { detect as localDetect, getFeatureScores } from "./local-detector";
import { detect as llmDetect } from "./llm-detector";
import type { FeatureScores } from "@/lib/types";

const LOCAL_WEIGHT = 0.4;
const LLM_WEIGHT = 0.6;

export async function detect(text: string): Promise<{ probability: number; features: FeatureScores }> {
  const features = getFeatureScores(text);
  const localScore = localDetect(text);

  try {
    const llmScore = await llmDetect(text);
    const probability = localScore * LOCAL_WEIGHT + llmScore * LLM_WEIGHT;
    return { probability: Math.max(0, Math.min(1, probability)), features };
  } catch {
    return { probability: localScore, features };
  }
}

export async function detectWithEngine(
  text: string,
  engine: "local" | "llm" | "multi"
): Promise<{ probability: number; features: FeatureScores }> {
  const features = getFeatureScores(text);

  switch (engine) {
    case "local":
      return { probability: localDetect(text), features };
    case "llm":
      try {
        const llmScore = await llmDetect(text);
        return { probability: llmScore, features };
      } catch {
        return { probability: localDetect(text), features };
      }
    case "multi":
    default:
      return detect(text);
  }
}
