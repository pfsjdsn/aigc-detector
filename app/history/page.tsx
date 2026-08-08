"use client";

import { useEffect, useState } from "react";
import Header from "@/components/Header";
import { History, Trash2, FileText } from "lucide-react";
import type { DetectionHistoryItem } from "@/lib/types";
import { getProbabilityColor, getProbabilityLabel } from "@/lib/types";

const STORAGE_KEY = "aigc_detection_history";

export default function HistoryPage() {
  const [history, setHistory] = useState<DetectionHistoryItem[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setHistory(JSON.parse(raw));
    } catch {}
  }, []);

  const clearHistory = () => {
    localStorage.removeItem(STORAGE_KEY);
    setHistory([]);
  };

  return (
    <>
      <Header />
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold flex items-center gap-2" style={{ color: "var(--text-primary)" }}>
            <History size={24} style={{ color: "#1ed760" }} />
            检测历史
          </h1>
          {history.length > 0 && (
            <button
              onClick={clearHistory}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs"
              style={{ background: "var(--bg-secondary)", color: "var(--text-secondary)", border: "1px solid var(--border-color)" }}
            >
              <Trash2 size={12} /> 清空
            </button>
          )}
        </div>

        {history.length === 0 ? (
          <div className="text-center py-20">
            <FileText size={48} className="mx-auto mb-4" style={{ color: "var(--text-tertiary)" }} />
            <p className="text-sm" style={{ color: "var(--text-secondary)" }}>暂无检测记录</p>
            <a href="/" className="inline-block mt-4 px-4 py-2 rounded-lg text-white text-sm font-medium" style={{ background: "#1ed760" }}>
              开始检测
            </a>
          </div>
        ) : (
          <div className="space-y-3">
            {history.map((item) => (
              <div
                key={item.taskId}
                className="rounded-lg p-4"
                style={{ background: "var(--bg-secondary)", border: "1px solid var(--border-color)" }}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm truncate mb-1" style={{ color: "var(--text-primary)" }}>
                      {item.originalText.slice(0, 100)}...
                    </p>
                    <div className="flex items-center gap-3 text-xs" style={{ color: "var(--text-tertiary)" }}>
                      <span>{new Date(item.createdAt).toLocaleString("zh-CN")}</span>
                      <span>引擎: {item.engine}</span>
                      {item.rewrittenText && <span style={{ color: "#1ed760" }}>已改写</span>}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-2xl font-bold" style={{ color: getProbabilityColor(item.aiProbability) }}>
                      {Math.round(item.aiProbability * 100)}%
                    </div>
                    <div className="text-xs" style={{ color: "var(--text-tertiary)" }}>
                      {getProbabilityLabel(item.aiProbability)}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
