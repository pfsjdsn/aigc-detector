"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import {
  ScanText, Sparkles, Loader2, AlertCircle, Copy, Check,
  Wand2, TrendingDown, ChevronRight, Zap, Brain, Layers,
} from "lucide-react";
import type {
  DetectResult, RewriteResult, QuotaInfo, DetectEngine, RewriteStrategy,
  DetectionHistoryItem,
} from "@/lib/types";
import {
  getProbabilityLabel, getProbabilityColor,
} from "@/lib/types";

const ENGINES: { value: DetectEngine; label: string; icon: typeof Zap; desc: string }[] = [
  { value: "local", label: "本地规则引擎", icon: Zap, desc: "5维特征分析，即时出结果" },
  { value: "llm", label: "大模型检测", icon: Brain, desc: "调用AI大模型，准确率更高" },
  { value: "multi", label: "多引擎综合", icon: Layers, desc: "本地40%+大模型60%加权" },
];

const STRATEGIES: { value: RewriteStrategy; label: string; desc: string }[] = [
  { value: "light", label: "轻度", desc: "约20%文本变化" },
  { value: "medium", label: "中度", desc: "约40%文本变化" },
  { value: "smart", label: "深度", desc: "约60%文本变化，三轮改写" },
];

const FEATURE_LABELS: Record<string, string> = {
  sentenceUniformity: "句子均匀度",
  aiPatternMatch: "AI模式匹配",
  vocabularyDiversity: "词汇多样性",
  punctuation: "标点规律性",
  paragraphStructure: "段落结构",
};

function RadarChart({ features }: { features: DetectResult["features"] }) {
  const keys = Object.keys(features) as (keyof typeof features)[];
  const values = keys.map((k) => features[k]);
  const size = 180;
  const center = size / 2;
  const radius = 65;
  const angleStep = (Math.PI * 2) / keys.length;

  const points = values.map((v, i) => {
    const angle = i * angleStep - Math.PI / 2;
    const r = radius * v;
    return [center + r * Math.cos(angle), center + r * Math.sin(angle)];
  });

  const gridLevels = [0.25, 0.5, 0.75, 1.0];
  const labelPoints = keys.map((k, i) => {
    const angle = i * angleStep - Math.PI / 2;
    const r = radius + 18;
    return { x: center + r * Math.cos(angle), y: center + r * Math.sin(angle), label: FEATURE_LABELS[k] || k };
  });

  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="w-full max-w-[200px]">
      {gridLevels.map((level) => (
        <polygon
          key={level}
          points={keys.map((_, i) => {
            const angle = i * angleStep - Math.PI / 2;
            const r = radius * level;
            return `${center + r * Math.cos(angle)},${center + r * Math.sin(angle)}`;
          }).join(" ")}
          fill="none"
          stroke="var(--border-color)"
          strokeWidth="0.5"
        />
      ))}
      {keys.map((_, i) => {
        const angle = i * angleStep - Math.PI / 2;
        return (
          <line key={i} x1={center} y1={center} x2={center + radius * Math.cos(angle)} y2={center + radius * Math.sin(angle)} stroke="var(--border-color)" strokeWidth="0.5" />
        );
      })}
      <polygon
        className="radar-chart"
        points={points.map((p) => p.join(",")).join(" ")}
        fill="rgba(30, 215, 96, 0.15)"
        stroke="#1ed760"
        strokeWidth="1.5"
      />
      {points.map((p, i) => (
        <circle key={i} cx={p[0]} cy={p[1]} r="2.5" fill="#1ed760" />
      ))}
      {labelPoints.map((lp, i) => (
        <text key={i} x={lp.x} y={lp.y} textAnchor="middle" dominantBaseline="central" fontSize="9" fill="var(--text-secondary)">
          {lp.label}
        </text>
      ))}
    </svg>
  );
}

function ProbabilityGauge({ probability }: { probability: number }) {
  const percentage = Math.round(probability * 100);
  const color = getProbabilityColor(probability);
  const label = getProbabilityLabel(probability);
  const circumference = 2 * Math.PI * 52;
  const offset = circumference * (1 - probability);

  return (
    <div className="flex flex-col items-center gap-2">
      <svg viewBox="0 0 120 120" className="w-32 h-32">
        <circle cx="60" cy="60" r="52" fill="none" stroke="var(--border-color)" strokeWidth="8" />
        <circle
          cx="60" cy="60" r="52" fill="none" stroke={color} strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform="rotate(-90 60 60)"
          className="probability-bar"
        />
        <text x="60" y="55" textAnchor="middle" fontSize="28" fontWeight="600" fill="var(--text-primary)">
          {percentage}
          <tspan fontSize="14" fill="var(--text-secondary)">%</tspan>
        </text>
        <text x="60" y="75" textAnchor="middle" fontSize="10" fill="var(--text-secondary)">AI生成概率</text>
      </svg>
      <span className="text-sm font-medium" style={{ color }}>{label}</span>
    </div>
  );
}

export default function Detector() {
  const [text, setText] = useState("");
  const [engine, setEngine] = useState<DetectEngine>("local");
  const [detecting, setDetecting] = useState(false);
  const [detectResult, setDetectResult] = useState<DetectResult | null>(null);
  const [detectError, setDetectError] = useState("");

  const [rewriteStrategy, setRewriteStrategy] = useState<RewriteStrategy>("medium");
  const [rewriting, setRewriting] = useState(false);
  const [rewriteResult, setRewriteResult] = useState<RewriteResult | null>(null);
  const [rewriteError, setRewriteError] = useState("");

  const [quota, setQuota] = useState<QuotaInfo | null>(null);
  const [copied, setCopied] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const fetchQuota = useCallback(async () => {
    try {
      const res = await fetch("/api/quota");
      const json = await res.json();
      if (json.code === 200) setQuota(json.data);
    } catch {}
  }, []);

  useEffect(() => { fetchQuota(); }, [fetchQuota]);

  const saveToHistory = (result: DetectResult, inputText: string) => {
    try {
      const raw = localStorage.getItem("aigc_detection_history");
      const history: DetectionHistoryItem[] = raw ? JSON.parse(raw) : [];
      history.unshift({
        taskId: result.taskId,
        originalText: inputText,
        engine: result.engine,
        aiProbability: result.aiProbability,
        summary: result.summary,
        createdAt: result.detectedAt,
      });
      localStorage.setItem("aigc_detection_history", JSON.stringify(history.slice(0, 50)));
    } catch {}
  };

  const handleDetect = async () => {
    if (!text.trim()) {
      setDetectError("请输入要检测的文本");
      return;
    }
    if (text.trim().length < 10) {
      setDetectError("文本长度不能少于10个字符");
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setDetecting(true);
    setDetectError("");
    setDetectResult(null);
    setRewriteResult(null);

    try {
      const res = await fetch("/api/detect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, engine }),
        signal: controller.signal,
      });
      const json = await res.json();

      if (json.code === 200) {
        setDetectResult(json.data);
        saveToHistory(json.data, text);
      } else if (json.code === 429) {
        setDetectError(json.message);
      } else {
        setDetectError(json.message || "检测失败");
      }
      fetchQuota();
    } catch (err: any) {
      if (err.name !== "AbortError") {
        setDetectError("网络错误，请重试");
      }
    } finally {
      setDetecting(false);
    }
  };

  const handleRewrite = async () => {
    if (!detectResult) return;

    setRewriting(true);
    setRewriteError("");
    setRewriteResult(null);

    try {
      const res = await fetch("/api/rewrite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, strategy: rewriteStrategy }),
      });
      const json = await res.json();

      if (json.code === 200) {
        setRewriteResult(json.data);
      } else if (json.code === 429) {
        setRewriteError(json.message);
      } else {
        setRewriteError(json.message || "改写失败");
      }
      fetchQuota();
    } catch {
      setRewriteError("网络错误，请重试");
    } finally {
      setRewriting(false);
    }
  };

  const handleCopy = () => {
    if (rewriteResult) {
      navigator.clipboard.writeText(rewriteResult.rewrittenText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const textLength = text.length;

  return (
    <div className="max-w-6xl mx-auto px-4 py-6">
      {/* Hero */}
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold mb-3" style={{ color: "var(--text-primary)" }}>
          AIGC 检测与降AI率工具
        </h1>
        <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
          多引擎 AI 生成内容检测 + 智能改写降AI率 · 论文/文章/报告AI检测
        </p>
      </div>

      {/* Quota Bar */}
      {quota && (
        <div className="flex items-center justify-center gap-6 mb-6 text-xs" style={{ color: "var(--text-secondary)" }}>
          <span className="flex items-center gap-1.5">
            <ScanText size={14} />
            今日检测: <strong style={{ color: "var(--text-primary)" }}>{quota.remainingDetections}</strong>/{quota.dailyMaxDetections}
          </span>
          <span className="flex items-center gap-1.5">
            <Wand2 size={14} />
            今日改写: <strong style={{ color: "var(--text-primary)" }}>{quota.remainingRewrites}</strong>/{quota.dailyMaxRewrites}
          </span>
          {!quota.isPremium && (
            <a href="/pricing" className="flex items-center gap-1 px-3 py-1 rounded-full text-white text-xs font-medium" style={{ background: "#1ed760" }}>
              升级会员 <ChevronRight size={12} />
            </a>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Detection + Results */}
        <div className="lg:col-span-2 space-y-6">
          {/* Detection Form */}
          <div className="rounded-xl p-6" style={{ background: "var(--bg-secondary)", border: "1px solid var(--border-color)" }}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold flex items-center gap-2" style={{ color: "var(--text-primary)" }}>
                <ScanText size={20} className="" />
                文本检测
              </h2>
              <span className="text-xs" style={{ color: "var(--text-tertiary)" }}>{textLength} / 10000 字</span>
            </div>

            {/* Engine Selector */}
            <div className="grid grid-cols-3 gap-2 mb-4">
              {ENGINES.map((eng) => {
                const Icon = eng.icon;
                const active = engine === eng.value;
                return (
                  <button
                    key={eng.value}
                    onClick={() => setEngine(eng.value)}
                    className="rounded-lg p-3 text-left transition-all"
                    style={{
                      background: active ? "rgba(30, 215, 96, 0.08)" : "var(--bg-tertiary)",
                      border: active ? "1px solid #1ed760" : "1px solid transparent",
                    }}
                  >
                    <Icon size={16} style={{ color: active ? "#1ed760" : "var(--text-secondary)" }} />
                    <div className="text-xs font-medium mt-1" style={{ color: "var(--text-primary)" }}>{eng.label}</div>
                    <div className="text-[10px] mt-0.5" style={{ color: "var(--text-tertiary)" }}>{eng.desc}</div>
                  </button>
                );
              })}
            </div>

            <textarea
              value={text}
              onChange={(e) => setText(e.target.value.slice(0, 10000))}
              placeholder="粘贴或输入要检测的文本（至少10个字符）..."
              className="w-full h-48 rounded-lg p-4 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
              style={{
                background: "var(--bg-primary)",
                border: "1px solid var(--border-color)",
                color: "var(--text-primary)",
              }}
            />

            {detectError && (
              <div className="flex items-center gap-2 mt-3 text-sm text-red-500">
                <AlertCircle size={14} /> {detectError}
              </div>
            )}

            <button
              onClick={handleDetect}
              disabled={detecting || !text.trim()}
              className="w-full mt-4 flex items-center justify-center gap-2 py-3 rounded-lg text-white font-medium transition-all disabled:opacity-50"
              style={{ background: detecting ? "#1aa84d" : "#1ed760" }}
            >
              {detecting ? (
                <><Loader2 size={18} className="animate-spin" /> 检测中...</>
              ) : (
                <><Sparkles size={18} /> 开始检测</>
              )}
            </button>
          </div>

          {/* Detection Result */}
          {detectResult && (
            <div className="rounded-xl p-6" style={{ background: "var(--bg-secondary)", border: "1px solid var(--border-color)" }}>
              <h2 className="text-lg font-semibold mb-4 flex items-center gap-2" style={{ color: "var(--text-primary)" }}>
                <TrendingDown size={20} className="" />
                检测结果
              </h2>

              <div className="flex flex-col md:flex-row items-center gap-6">
                <ProbabilityGauge probability={detectResult.aiProbability} />
                <div className="flex-1 w-full">
                  <p className="text-sm mb-3" style={{ color: "var(--text-primary)" }}>{detectResult.summary}</p>
                  <div className="space-y-2">
                    {Object.entries(detectResult.features).map(([key, val]) => (
                      <div key={key} className="flex items-center gap-3">
                        <span className="text-xs w-24" style={{ color: "var(--text-secondary)" }}>
                          {FEATURE_LABELS[key] || key}
                        </span>
                        <div className="flex-1 h-2 rounded-full" style={{ background: "var(--bg-tertiary)" }}>
                          <div
                            className="h-full rounded-full probability-bar"
                            style={{ width: `${val * 100}%`, background: getProbabilityColor(val) }}
                          />
                        </div>
                        <span className="text-xs w-8 text-right" style={{ color: "var(--text-tertiary)" }}>
                          {Math.round(val * 100)}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-3 mt-3 text-xs" style={{ color: "var(--text-tertiary)" }}>
                    <span>引擎: {ENGINES.find((e) => e.value === detectResult.engine)?.label}</span>
                    <span>字数: {detectResult.textLength}</span>
                  </div>
                </div>
                <RadarChart features={detectResult.features} />
              </div>
            </div>
          )}

          {/* Rewrite Panel */}
          {detectResult && (
            <div className="rounded-xl p-6" style={{ background: "var(--bg-secondary)", border: "1px solid var(--border-color)" }}>
              <h2 className="text-lg font-semibold mb-4 flex items-center gap-2" style={{ color: "var(--text-primary)" }}>
                <Wand2 size={20} className="" />
                降AI率改写
              </h2>

              <div className="grid grid-cols-3 gap-2 mb-4">
                {STRATEGIES.map((s) => {
                  const active = rewriteStrategy === s.value;
                  return (
                    <button
                      key={s.value}
                      onClick={() => setRewriteStrategy(s.value)}
                      className="rounded-lg p-2.5 text-left transition-all"
                      style={{
                        background: active ? "rgba(30, 215, 96, 0.08)" : "var(--bg-tertiary)",
                        border: active ? "1px solid #1ed760" : "1px solid transparent",
                      }}
                    >
                      <div className="text-xs font-medium" style={{ color: "var(--text-primary)" }}>{s.label}</div>
                      <div className="text-[10px]" style={{ color: "var(--text-tertiary)" }}>{s.desc}</div>
                    </button>
                  );
                })}
              </div>

              <button
                onClick={handleRewrite}
                disabled={rewriting}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg font-medium transition-all disabled:opacity-50"
                style={{
                  background: rewriting ? "var(--bg-tertiary)" : "var(--bg-primary)",
                  border: "1px solid #1ed760",
                  color: "#1ed760",
                }}
              >
                {rewriting ? (
                  <><Loader2 size={16} className="animate-spin" /> 改写中...</>
                ) : (
                  <><Wand2 size={16} /> 一键降AI率</>
                )}
              </button>

              {rewriteError && (
                <div className="flex items-center gap-2 mt-3 text-sm text-red-500">
                  <AlertCircle size={14} /> {rewriteError}
                </div>
              )}

              {rewriteResult && (
                <div className="mt-4 space-y-4">
                  {/* Comparison */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-lg p-3" style={{ background: "var(--bg-tertiary)" }}>
                      <div className="text-xs mb-1" style={{ color: "var(--text-secondary)" }}>改写前 AI率</div>
                      <div className="text-2xl font-bold" style={{ color: getProbabilityColor(rewriteResult.originalProbability) }}>
                        {Math.round(rewriteResult.originalProbability * 100)}%
                      </div>
                    </div>
                    <div className="rounded-lg p-3" style={{ background: "var(--bg-tertiary)" }}>
                      <div className="text-xs mb-1" style={{ color: "var(--text-secondary)" }}>改写后 AI率</div>
                      <div className="text-2xl font-bold" style={{ color: getProbabilityColor(rewriteResult.newProbability) }}>
                        {Math.round(rewriteResult.newProbability * 100)}%
                      </div>
                    </div>
                  </div>

                  {rewriteResult.probabilityReduction > 0 && (
                    <div className="flex items-center gap-2 text-sm" style={{ color: "#1ed760" }}>
                      <TrendingDown size={14} />
                      AI率下降了 {Math.round(rewriteResult.probabilityReduction * 100)}%
                    </div>
                  )}

                  {/* Rewritten Text */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-medium" style={{ color: "var(--text-secondary)" }}>改写结果</span>
                      <button
                        onClick={handleCopy}
                        className="flex items-center gap-1 text-xs px-2 py-1 rounded"
                        style={{ background: "var(--bg-tertiary)", color: "var(--text-secondary)" }}
                      >
                        {copied ? <><Check size={12} /> 已复制</> : <><Copy size={12} /> 复制</>}
                      </button>
                    </div>
                    <div
                      className="rounded-lg p-4 text-sm whitespace-pre-wrap max-h-64 overflow-y-auto"
                      style={{ background: "var(--bg-primary)", border: "1px solid var(--border-color)", color: "var(--text-primary)" }}
                    >
                      {rewriteResult.rewrittenText}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right: Help & Info */}
        <div className="space-y-4">
          <div className="rounded-xl p-5 sticky top-4" style={{ background: "var(--bg-secondary)", border: "1px solid var(--border-color)" }}>
            <h3 className="text-sm font-semibold mb-3" style={{ color: "var(--text-primary)" }}>使用说明</h3>
            <div className="space-y-3 text-xs" style={{ color: "var(--text-secondary)" }}>
              <div>
                <p className="font-medium mb-1" style={{ color: "var(--text-primary)" }}>1. 粘贴文本</p>
                <p>将需要检测的文本粘贴到输入框，支持论文、文章、报告等。</p>
              </div>
              <div>
                <p className="font-medium mb-1" style={{ color: "var(--text-primary)" }}>2. 选择引擎</p>
                <p>本地引擎即时出结果；大模型引擎更准确但稍慢；多引擎综合最全面。</p>
              </div>
              <div>
                <p className="font-medium mb-1" style={{ color: "var(--text-primary)" }}>3. 降AI率改写</p>
                <p>检测后可一键改写，通过同义词替换、句式变换降低AI特征。</p>
              </div>
            </div>
          </div>

          <div className="rounded-xl p-5" style={{ background: "var(--bg-secondary)", border: "1px solid var(--border-color)" }}>
            <h3 className="text-sm font-semibold mb-3" style={{ color: "var(--text-primary)" }}>5维检测特征</h3>
            <div className="space-y-2 text-xs" style={{ color: "var(--text-secondary)" }}>
              <p><strong style={{ color: "var(--text-primary)" }}>句子均匀度</strong> — AI文本句长变异系数低</p>
              <p><strong style={{ color: "var(--text-primary)" }}>AI模式匹配</strong> — 检测"首先...其次..."等模式</p>
              <p><strong style={{ color: "var(--text-primary)" }}>词汇多样性</strong> — TTR + 衔接词密度</p>
              <p><strong style={{ color: "var(--text-primary)" }}>标点规律性</strong> — 逗号/句号/冒号比例</p>
              <p><strong style={{ color: "var(--text-primary)" }}>段落结构</strong> — 段落长度变异系数</p>
            </div>
          </div>

          <div className="rounded-xl p-5 text-center" style={{ background: "rgba(30, 215, 96, 0.05)", border: "1px solid rgba(30, 215, 96, 0.2)" }}>
            <p className="text-sm font-medium mb-2" style={{ color: "var(--text-primary)" }}>需要更多检测次数？</p>
            <p className="text-xs mb-3" style={{ color: "var(--text-secondary)" }}>会员每日100次检测+50次改写</p>
            <a
              href="/pricing"
              className="inline-flex items-center gap-1 px-4 py-2 rounded-lg text-white text-xs font-medium"
              style={{ background: "#1ed760" }}
            >
              查看会员方案 <ChevronRight size={12} />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
