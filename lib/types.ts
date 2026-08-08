export type DetectEngine = "local" | "llm" | "multi";
export type RewriteStrategy = "light" | "medium" | "smart";

export interface DetectRequest {
  text: string;
  engine?: DetectEngine;
}

export interface RewriteRequest {
  text: string;
  strategy?: RewriteStrategy;
}

export interface FeatureScores {
  sentenceUniformity: number;
  aiPatternMatch: number;
  vocabularyDiversity: number;
  punctuation: number;
  paragraphStructure: number;
}

export interface DetectResult {
  taskId: string;
  aiProbability: number;
  engine: DetectEngine;
  features: FeatureScores;
  summary: string;
  textLength: number;
  detectedAt: string;
}

export interface RewriteResult {
  taskId: string;
  originalText: string;
  rewrittenText: string;
  originalProbability: number;
  newProbability: number;
  probabilityReduction: number;
  strategy: RewriteStrategy;
  rewrittenAt: string;
}

export interface QuotaInfo {
  dailyMaxDetections: number;
  todayUsedDetections: number;
  dailyMaxRewrites: number;
  todayUsedRewrites: number;
  remainingDetections: number;
  remainingRewrites: number;
  isPremium: boolean;
}

export interface ApiResponse<T> {
  code: number;
  message: string;
  data: T;
  timestamp: number;
}

export interface DetectionHistoryItem {
  taskId: string;
  originalText: string;
  engine: DetectEngine;
  aiProbability: number;
  summary: string;
  rewrittenText?: string;
  newAiProbability?: number;
  createdAt: string;
}

export const DETECTION_LIMITS = {
  MIN_TEXT_LENGTH: 10,
  MAX_TEXT_LENGTH: 10000,
} as const;

export const QUOTA_DEFAULTS = {
  FREE_DAILY_DETECTIONS: 3,
  FREE_DAILY_REWRITES: 2,
  PREMIUM_DAILY_DETECTIONS: 100,
  PREMIUM_DAILY_REWRITES: 50,
} as const;

export function getSummary(probability: number): string {
  if (probability >= 0.8) return "该文本极有可能由 AI 生成";
  if (probability >= 0.6) return "该文本有较明显 AI 生成特征";
  if (probability >= 0.4) return "该文本可能部分由 AI 辅助生成";
  if (probability >= 0.2) return "该文本 AI 生成可能性较低";
  return "该文本大概率由人工撰写";
}

export function getProbabilityLabel(probability: number): string {
  if (probability >= 0.8) return "极高风险";
  if (probability >= 0.6) return "较高风险";
  if (probability >= 0.4) return "中等风险";
  if (probability >= 0.2) return "较低风险";
  return "极低风险";
}

export function getProbabilityColor(probability: number): string {
  if (probability >= 0.8) return "#E24B4A";
  if (probability >= 0.6) return "#BA7517";
  if (probability >= 0.4) return "#854F0B";
  if (probability >= 0.2) return "#3B6D11";
  return "#1D9E75";
}
