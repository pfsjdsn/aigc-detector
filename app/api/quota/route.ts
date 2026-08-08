import { NextRequest, NextResponse } from "next/server";
import { getQuotaInfo } from "@/lib/quota/quota-service";
import { type QuotaInfo, type ApiResponse } from "@/lib/types";

export async function GET(req: NextRequest) {
  const quota = getQuotaInfo(req);
  return NextResponse.json<ApiResponse<QuotaInfo>>(
    { code: 200, message: "success", data: quota, timestamp: Date.now() },
    { status: 200 }
  );
}
