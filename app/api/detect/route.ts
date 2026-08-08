import { NextRequest, NextResponse } from "next/server";
import { detectWithEngine } from "@/lib/detector/multi-detector";
import { getFeatureScores } from "@/lib/detector/local-detector";
import { consumeDetection, releaseDetection, type QuotaCookieUpdate } from "@/lib/quota/quota-service";
import {
  DETECTION_LIMITS,
  getSummary,
  type DetectEngine,
  type DetectResult,
  type FeatureScores,
  type ApiResponse,
} from "@/lib/types";

function applyCookies(res: NextResponse, cookies: QuotaCookieUpdate[]) {
  for (const c of cookies) {
    res.cookies.set(c.name, c.value, c.options);
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const text: string = body.text || "";
    const engine: DetectEngine = body.engine || "local";

    if (!text || text.trim().length < DETECTION_LIMITS.MIN_TEXT_LENGTH) {
      return NextResponse.json<ApiResponse<null>>(
        { code: 400, message: `文本长度不能少于 ${DETECTION_LIMITS.MIN_TEXT_LENGTH} 个字符`, data: null, timestamp: Date.now() },
        { status: 400 }
      );
    }

    if (text.length > DETECTION_LIMITS.MAX_TEXT_LENGTH) {
      return NextResponse.json<ApiResponse<null>>(
        { code: 400, message: `文本长度不能超过 ${DETECTION_LIMITS.MAX_TEXT_LENGTH} 个字符`, data: null, timestamp: Date.now() },
        { status: 400 }
      );
    }

    const quotaResult = consumeDetection(req);
    if (!quotaResult.success) {
      const res = NextResponse.json<ApiResponse<null>>(
        { code: 429, message: "今日检测次数已用完，升级会员可获更多次数", data: null, timestamp: Date.now() },
        { status: 429 }
      );
      applyCookies(res, quotaResult.cookies);
      return res;
    }

    let probability: number;
    let features: FeatureScores;

    try {
      const result = await detectWithEngine(text, engine);
      probability = result.probability;
      features = result.features;
    } catch {
      const releaseCookie = releaseDetection(req);
      const features2 = getFeatureScores(text);
      const prob = 0.5 + features2.sentenceUniformity * 0.2 + features2.aiPatternMatch * 0.3 + features2.vocabularyDiversity * 0.2 + features2.punctuation * 0.15 + features2.paragraphStructure * 0.15;
      probability = Math.max(0, Math.min(1, prob));
      features = features2;
      if (releaseCookie) quotaResult.cookies.push(releaseCookie);
    }

    const data: DetectResult = {
      taskId: crypto.randomUUID(),
      aiProbability: Math.round(probability * 100) / 100,
      engine,
      features,
      summary: getSummary(probability),
      textLength: text.length,
      detectedAt: new Date().toISOString(),
    };

    const response = NextResponse.json<ApiResponse<DetectResult>>(
      { code: 200, message: "success", data, timestamp: Date.now() },
      { status: 200 }
    );
    applyCookies(response, quotaResult.cookies);
    return response;
  } catch {
    return NextResponse.json<ApiResponse<null>>(
      { code: 500, message: "服务器内部错误", data: null, timestamp: Date.now() },
      { status: 500 }
    );
  }
}
