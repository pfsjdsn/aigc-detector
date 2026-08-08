import Header from "@/components/Header";
import { Check, Crown, Zap } from "lucide-react";

const PLANS = [
  {
    name: "免费版",
    price: "0",
    period: "永久免费",
    icon: Zap,
    color: "#888780",
    features: [
      "每日 3 次AI检测",
      "每日 2 次降AI率改写",
      "本地规则引擎",
      "基础检测报告",
    ],
    cta: "当前使用",
    current: true,
  },
  {
    name: "标准会员",
    price: "19",
    period: "/月",
    icon: Crown,
    color: "#1ed760",
    popular: true,
    features: [
      "每日 100 次AI检测",
      "每日 50 次降AI率改写",
      "全部3种检测引擎",
      "多引擎综合检测",
      "深度改写策略",
      "检测历史记录",
      "无广告体验",
    ],
    cta: "立即开通",
  },
  {
    name: "专业版",
    price: "99",
    period: "/月",
    icon: Crown,
    color: "#BA7517",
    features: [
      "每日不限次检测",
      "每日不限次改写",
      "全部检测引擎",
      "API 接口调用",
      "批量文本检测",
      "优先客服支持",
      "自定义检测规则",
    ],
    cta: "联系我们",
  },
];

export default function PricingPage() {
  return (
    <>
      <Header />
      <div className="max-w-5xl mx-auto px-4 py-12">
        <div className="text-center mb-10">
          <h1 className="text-3xl font-bold mb-3" style={{ color: "var(--text-primary)" }}>
            选择适合你的方案
          </h1>
          <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
            从免费开始，随时升级。学生论文、内容创作、学术检测的理想工具。
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {PLANS.map((plan) => {
            const Icon = plan.icon;
            return (
              <div
                key={plan.name}
                className="rounded-xl p-6 relative"
                style={{
                  background: "var(--bg-secondary)",
                  border: plan.popular ? "2px solid #1ed760" : "1px solid var(--border-color)",
                }}
              >
                {plan.popular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full text-white text-xs font-medium" style={{ background: "#1ed760" }}>
                    推荐
                  </div>
                )}
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: `${plan.color}15` }}>
                    <Icon size={16} style={{ color: plan.color }} />
                  </div>
                  <h3 className="text-lg font-semibold" style={{ color: "var(--text-primary)" }}>{plan.name}</h3>
                </div>

                <div className="mb-6">
                  <span className="text-4xl font-bold" style={{ color: "var(--text-primary)" }}>¥{plan.price}</span>
                  <span className="text-sm ml-1" style={{ color: "var(--text-secondary)" }}>{plan.period}</span>
                </div>

                <ul className="space-y-3 mb-6">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-center gap-2 text-sm" style={{ color: "var(--text-secondary)" }}>
                      <Check size={14} style={{ color: "#1ed760" }} />
                      {f}
                    </li>
                  ))}
                </ul>

                <button
                  disabled={plan.current}
                  className="w-full py-2.5 rounded-lg font-medium text-sm transition-all disabled:opacity-60"
                  style={{
                    background: plan.popular ? "#1ed760" : "var(--bg-primary)",
                    color: plan.popular ? "#fff" : plan.color,
                    border: plan.popular ? "none" : `1px solid ${plan.color}`,
                  }}
                >
                  {plan.cta}
                </button>
              </div>
            );
          })}
        </div>

        <div className="mt-12 text-center text-xs space-y-2" style={{ color: "var(--text-tertiary)" }}>
          <p>支付方式：微信支付 / 支付宝</p>
          <p>会员有效期内享受对应权益，到期后自动恢复免费版</p>
          <p>如有疑问请访问 <a href="https://nicklinus.com" target="_blank" rel="noopener noreferrer" style={{ color: "var(--text-secondary)" }}>NickLinus Blog</a> 联系我们</p>
        </div>
      </div>
    </>
  );
}
