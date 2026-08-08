import type { RewriteStrategy } from "@/lib/types";
import { detect as localDetect } from "@/lib/detector/local-detector";

const SYNONYMS: Array<{ from: string; to: string[] }> = [
  { from: "因此", to: ["所以", "因而", "于是"] },
  { from: "然而", to: ["但是", "不过", "可是"] },
  { from: "此外", to: ["另外", "还有", "除此之外"] },
  { from: "从而", to: ["进而", "由此", "以此"] },
  { from: "换言之", to: ["换句话说", "也就是说", "简单来说"] },
  { from: "综上所述", to: ["总的来看", "综合以上", "概括而言"] },
  { from: "显而易见", to: ["不难看出", "很明显", "可以观察到"] },
  { from: "值得注意的是", to: ["需要关注的是", "值得留意的是", "需要指出"] },
  { from: "与此同时", to: ["同时", "在此期间", "在这过程中"] },
  { from: "相比之下", to: ["相对而言", "比较来看", "与之相比"] },
  { from: "众所周知", to: ["大家知道", "普遍认为", "常识告诉我们"] },
  { from: "不容忽视", to: ["不可忽略", "需要重视", "应当关注"] },
];

const TEMPLATES: Array<{
  pattern: RegExp;
  replacements: string[];
}> = [
  {
    pattern: /首先(.+?)其次(.+?)(?:再次(.+?))?最后(.+?)([。！？])/s,
    replacements: ["$1。接着$2。$3。最后$5", "$1。然后$2。$3。$5"],
  },
  {
    pattern: /第一(.+?)第二(.+?)第三(.+?)([。！？])/s,
    replacements: ["$1。$2。还有$3$4", "$1。另外$2。$3也同样重要$4"],
  },
  {
    pattern: /一方面(.+?)另一方面(.+?)([。！？])/s,
    replacements: ["$1。同时，$2$3", "$1。换个角度，$2$3"],
  },
];

const PERSONAL_TOUCHES = [
  "个人觉得，",
  "总的来说，我认为",
  "从我的角度来看，",
  "不得不说，",
  "有趣的是，",
  "可以这样理解：",
];

function shuffleArray<T>(arr: T[]): T[] {
  const result = [...arr];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function replaceSynonyms(text: string, rate: number): string {
  let result = text;
  let replacedCount = 0;

  for (const { from, to } of SYNONYMS) {
    const regex = new RegExp(from, "g");
    const matches = result.match(regex);
    if (matches && Math.random() < rate) {
      const replacement = to[Math.floor(Math.random() * to.length)];
      result = result.replace(regex, replacement);
      replacedCount++;
    }
  }

  if (replacedCount === 0 && rate > 0) {
    for (const { from, to } of SYNONYMS) {
      if (result.includes(from)) {
        const replacement = to[Math.floor(Math.random() * to.length)];
        result = result.replace(from, replacement);
        break;
      }
    }
  }

  return result;
}

function breakTemplates(text: string, rate: number): string {
  let result = text;
  for (const { pattern, replacements } of TEMPLATES) {
    if (pattern.test(result) && Math.random() < rate * 1.5) {
      const replacement = replacements[Math.floor(Math.random() * replacements.length)];
      result = result.replace(pattern, replacement);
    }
  }
  return result;
}

function shuffleParagraphs(text: string, rate: number): string {
  if (Math.random() > rate * 0.8) return text;

  const paragraphs = text.split(/\n\s*\n/).map((p) => p.trim()).filter((p) => p.length > 0);
  if (paragraphs.length < 3) return text;

  const first = paragraphs[0];
  const last = paragraphs[paragraphs.length - 1];
  const middle = paragraphs.slice(1, -1);

  const shuffledMiddle = shuffleArray(middle);
  return [first, ...shuffledMiddle, last].join("\n\n");
}

function insertPersonalTouch(text: string, rate: number): string {
  if (Math.random() > rate * 0.6) return text;

  const touch = PERSONAL_TOUCHES[Math.floor(Math.random() * PERSONAL_TOUCHES.length)];
  if (Math.random() < 0.5) {
    return touch + text;
  }
  const lastPunct = Math.max(text.lastIndexOf("。"), text.lastIndexOf("！"), text.lastIndexOf("？"));
  if (lastPunct > 0 && lastPunct < text.length - 1) {
    return text.slice(0, lastPunct + 1) + touch + text.slice(lastPunct + 1);
  }
  return text + touch;
}

function applyRewrite(text: string, rate: number): string {
  let result = text;
  result = replaceSynonyms(result, rate);
  result = breakTemplates(result, rate);
  result = shuffleParagraphs(result, rate);
  result = insertPersonalTouch(result, rate);
  return result;
}

export function rewrite(text: string, strategy: RewriteStrategy): string {
  switch (strategy) {
    case "light":
      return applyRewrite(text, 0.2);
    case "smart": {
      const step1 = applyRewrite(text, 0.2);
      const step2 = applyRewrite(step1, 0.3);
      return applyRewrite(step2, 0.1);
    }
    case "medium":
    default:
      return applyRewrite(text, 0.4);
  }
}

export function rewriteWithStats(text: string, strategy: RewriteStrategy) {
  const originalProbability = localDetect(text);
  const rewrittenText = rewrite(text, strategy);
  const newProbability = localDetect(rewrittenText);

  return {
    originalText: text,
    rewrittenText,
    originalProbability,
    newProbability,
    probabilityReduction: Math.max(0, originalProbability - newProbability),
    strategy,
  };
}
