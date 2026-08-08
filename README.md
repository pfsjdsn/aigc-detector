# AIGC 检测与降AI率工具

基于 Next.js 15 的 AI 生成内容检测与改写平台，支持多引擎检测和智能降AI率改写。

## 功能

- **多引擎检测**：本地规则引擎（5维特征）/ LLM大模型检测 / 多引擎综合判断
- **降AI率改写**：同义词替换 + 模板破拆 + 段落调序 + 个性化插入，支持轻度/中度/深度三种策略
- **配额管理**：基于 Cookie 的匿名客户端配额系统，免费版每日3次检测+2次改写
- **暗黑模式**：自动跟随系统 + 手动切换
- **SEO 优化**：sitemap.xml、robots.txt、Open Graph、结构化数据
- **响应式设计**：移动端/平板/桌面端自适应

## 技术栈

- Next.js 15 (App Router) + React 19 + TypeScript
- Tailwind CSS 4
- Vercel 部署（API Routes 作为后端）

## 快速开始

```bash
npm install
npm run dev
```

访问 http://localhost:3000

## 环境变量

复制 `.env.example` 为 `.env.local`：

```env
LLM_API_KEY=your-api-key          # 可选，不配置则使用本地规则引擎降级
LLM_BASE_URL=https://api.openai.com
LLM_MODEL=gpt-4o-mini
LLM_ALLOW_FALLBACK=true
```

## 部署到 Vercel

1. 推送代码到 GitHub
2. 在 Vercel 导入项目
3. 配置环境变量（可选）
4. 绑定子域名 `tools.nicklinus.com`

## 检测算法

### 本地规则引擎 - 5维特征加权评分

| 维度 | 权重 | 说明 |
|------|------|------|
| 句子均匀度 | 20% | 句长变异系数 (CV) |
| AI模式匹配 | 30% | 10种AI典型句式正则匹配 |
| 词汇多样性 | 20% | TTR + 衔接词密度 |
| 标点规律性 | 15% | 逗号/句号/冒号比例 |
| 段落结构 | 15% | 段落长度变异系数 |

### 多引擎综合

本地引擎 40% + LLM引擎 60% 加权平均

## 项目结构

```
aigc-detector/
├── app/
│   ├── api/
│   │   ├── detect/route.ts      # 检测 API
│   │   ├── rewrite/route.ts     # 改写 API
│   │   └── quota/route.ts       # 配额查询 API
│   ├── pricing/page.tsx          # 定价页
│   ├── history/page.tsx          # 历史记录页
│   ├── layout.tsx                # 根布局 + SEO
│   ├── page.tsx                  # 首页
│   ├── sitemap.ts                # 站点地图
│   └── robots.ts                 # 爬虫规则
├── components/
│   ├── Detector.tsx              # 检测主组件
│   └── Header.tsx                # 导航栏
├── lib/
│   ├── detector/
│   │   ├── local-detector.ts     # 本地规则检测引擎
│   │   ├── llm-detector.ts       # LLM检测引擎
│   │   └── multi-detector.ts     # 多引擎综合
│   ├── rewriter/
│   │   └── rule-based-rewriter.ts # 规则改写引擎
│   ├── quota/
│   │   └── quota-service.ts      # 配额管理
│   └── types.ts                  # 类型定义
└── package.json
```

## License

MIT
