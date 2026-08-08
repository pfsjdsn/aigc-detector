"use client";

import { useEffect, useState } from "react";
import { Moon, Sun, History, Home, Crown } from "lucide-react";

export default function Header() {
  const [dark, setDark] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setDark(document.documentElement.classList.contains("dark"));
  }, []);

  const toggleDark = () => {
    const newDark = !dark;
    setDark(newDark);
    if (newDark) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("aigc-detector-theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("aigc-detector-theme", "light");
    }
  };

  return (
    <header
      className="sticky top-0 z-50 backdrop-blur-md"
      style={{
        background: "color-mix(in srgb, var(--bg-primary) 85%, transparent)",
        borderBottom: "1px solid var(--border-color)",
      }}
    >
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
        <a href="/" className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg flex items-center justify-center text-white text-xs font-bold" style={{ background: "#1ed760" }}>
            AI
          </div>
          <span className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>
            AIGC检测
          </span>
        </a>

        <nav className="flex items-center gap-1">
          <a
            href="/"
            className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs transition-colors hover:bg-opacity-50"
            style={{ color: "var(--text-secondary)" }}
          >
            <Home size={14} /> 检测
          </a>
          <a
            href="/history"
            className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs transition-colors"
            style={{ color: "var(--text-secondary)" }}
          >
            <History size={14} /> 历史
          </a>
          <a
            href="/pricing"
            className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium"
            style={{ color: "#1ed760" }}
          >
            <Crown size={14} /> 会员
          </a>
          {mounted && (
            <button
              onClick={toggleDark}
              className="p-1.5 rounded-lg transition-colors"
              style={{ color: "var(--text-secondary)" }}
            >
              {dark ? <Sun size={16} /> : <Moon size={16} />}
            </button>
          )}
        </nav>
      </div>
    </header>
  );
}
