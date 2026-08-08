import { NextRequest, NextResponse } from "next/server";
import { rewriteWithStats } from "@/lib/rewriter/rule-based-rewriter";
import { consumeRewrite, releaseRewrite, type QuotaCookieUpdate } from "@/lib/quota/quota-service";
import {
  DETECTION_LIMITS,
  type RewriteStrategy,
  type RewriteResult,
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
    const strategy: RewriteStrategy = body.strategy || "medium";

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

    const quotaResult = consumeRewrite(req);
    if (!quotaResult.success) {
      const res = NextResponse.json<ApiResponse<null>>(
        { code: 429, message: "今日改写次数已用完，升级会员可获更多次数", data: null, timestamp: Date.now() },
        { status: 429 }
      );
      applyCookies(res, quotaResult.cookies);
      return res;
    }

    try {
      const stats = rewriteWithStats(text, strategy);
      const data: RewriteResult = {
        taskId: crypto.randomUUID(),
        originalText: stats.originalText,
        rewrittenText: stats.rewrittenText,
        originalProbability: Math.round(stats.originalProbability * 100) / 100,
        newProbability: Math.round(stats.newProbability * 100) / 100,
        probabilityReduction: Math.round(stats.probabilityReduction * 100) / 100,
        strategy,
        rewrittenAt: new Date().toISOString(),
      };

      const response = NextResponse.json<ApiResponse<RewriteResult>>(
        { code: 200, message: "success", data, timestamp: Date.now() },
        { status: 200 }
      );
      applyCookies(response, quotaResult.cookies);
      return response;
    } catch {
      const releaseCookie = releaseRewrite(req);
      const response = NextResponse.json<ApiResponse<null>>(
        { code: 500, message: "改写失败，请重试", data: null, timestamp: Date.now() },
        { status: 500 }
      );
      if (releaseCookie) applyCookies(response, [releaseCookie, ...quotaResult.cookies]);
      else applyCookies(response, quotaResult.cookies);
      return response;
    }
  } catch {
    return NextResponse.json<ApiResponse<null>>(
      { code: 500, message: "服务器内部错误", data: null, timestamp: Date.now() },
      { status: 500 }
    );
  }
}
