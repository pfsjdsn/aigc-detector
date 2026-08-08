import Header from "@/components/Header";
import Detector from "@/components/Detector";

export default function Home() {
  return (
    <>
      <Header />
      <Detector />
      <footer className="max-w-6xl mx-auto px-4 py-8 text-center text-xs" style={{ color: "var(--text-tertiary)" }}>
        <p>AIGC检测工具 · 多引擎AI内容检测与降AI率改写</p>
        <p className="mt-1">
          <a href="https://nicklinus.com" target="_blank" rel="noopener noreferrer" style={{ color: "var(--text-secondary)" }}>
            NickLinus Blog
          </a>
          {" · "}
          检测结果仅供参考，不作为最终判定依据
        </p>
      </footer>
    </>
  );
}
