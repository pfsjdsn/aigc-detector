import type { FeatureScores } from "@/lib/types";

const AI_PATTERNS: RegExp[] = [
  /首先.*其次.*再次.*最后/s,
  /第一.*第二.*第三/s,
  /一方面.*另一方面/s,
  /不仅.*而且.*更/s,
  /综上所述/,
  /总的来看/,
  /值得注意的是/,
  /不容忽视/,
  /显而易见/,
  /众所周知/,
];

const AI_CONNECTORS = [
  "此外", "然而", "因此", "从而", "进而",
  "与此同时", "换言之", "也就是说", "相比之下", "尽管如此",
];

function splitSentences(text: string): string[] {
  return text
    .split(/[。！？!?\n]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

function splitParagraphs(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);
}

function coefficientOfVariation(values: number[]): number {
  if (values.length === 0) return 1;
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  if (mean === 0) return 1;
  const variance =
    values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / values.length;
  return Math.sqrt(variance) / mean;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function scoreSentenceUniformity(text: string): number {
  const sentences = splitSentences(text);
  if (sentences.length < 2) return 0.5;
  const lengths = sentences.map((s) => s.length);
  const cv = coefficientOfVariation(lengths);
  if (cv < 0.2) return 0.9;
  if (cv < 0.4) return 0.6;
  if (cv < 0.6) return 0.3;
  return 0.1;
}

function scoreAiPatternMatch(text: string): number {
  let matchCount = 0;
  for (const pattern of AI_PATTERNS) {
    if (pattern.test(text)) matchCount++;
  }
  if (matchCount >= 4) return 0.95;
  if (matchCount >= 2) return 0.7;
  if (matchCount >= 1) return 0.45;
  return 0.1;
}

function scoreVocabularyDiversity(text: string): number {
  const chars = text.replace(/[\s\p{P}]/gu, "").split("");
  if (chars.length === 0) return 0.5;
  const uniqueChars = new Set(chars);
  const ttr = uniqueChars.size / chars.length;

  let ttrScore: number;
  if (ttr < 0.4) ttrScore = 0.9;
  else if (ttr < 0.6) ttrScore = 0.5;
  else ttrScore = 0.2;

  let connectorCount = 0;
  for (const connector of AI_CONNECTORS) {
    const regex = new RegExp(connector, "g");
    const matches = text.match(regex);
    if (matches) connectorCount += matches.length;
  }
  const connectorDensity = chars.length > 0 ? connectorCount / chars.length : 0;
  const connectorScore = connectorDensity > 0.05 ? 0.8 : 0.3;

  return ttrScore * 0.6 + connectorScore * 0.4;
}

function scorePunctuation(text: string): number {
  const len = text.length;
  if (len === 0) return 0.5;

  const commaCount = (text.match(/[，,]/g) || []).length;
  const periodCount = (text.match(/[。.]/g) || []).length;
  const colonCount = (text.match(/[：:]/g) || []).length;

  const commaRatio = commaCount / len;
  const periodRatio = periodCount / len;
  const colonRatio = colonCount / len;

  let score = 0;
  if (commaRatio >= 0.03 && commaRatio <= 0.08) score += 0.3;
  if (periodRatio >= 0.008 && periodRatio <= 0.025) score += 0.3;
  if (colonRatio > 0.003) score += 0.2;

  return score;
}

function scoreParagraphStructure(text: string): number {
  const paragraphs = splitParagraphs(text);
  if (paragraphs.length < 2) return 0.5;
  const lengths = paragraphs.map((p) => p.length);
  const cv = coefficientOfVariation(lengths);
  if (cv < 0.3) return 0.85;
  if (cv < 0.6) return 0.5;
  return 0.2;
}

export function getFeatureScores(text: string): FeatureScores {
  return {
    sentenceUniformity: scoreSentenceUniformity(text),
    aiPatternMatch: scoreAiPatternMatch(text),
    vocabularyDiversity: scoreVocabularyDiversity(text),
    punctuation: scorePunctuation(text),
    paragraphStructure: scoreParagraphStructure(text),
  };
}

export function detect(text: string): number {
  const features = getFeatureScores(text);
  const score =
    0.5 +
    features.sentenceUniformity * 0.2 +
    features.aiPatternMatch * 0.3 +
    features.vocabularyDiversity * 0.2 +
    features.punctuation * 0.15 +
    features.paragraphStructure * 0.15;
  return clamp(score, 0, 1);
}
