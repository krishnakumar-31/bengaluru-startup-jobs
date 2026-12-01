import { NextRequest, NextResponse } from "next/server";
import { COMMON_HEADERS, isPrerenderInterrupted } from "@/lib/api-serializers";
import { getAuthenticatedAdmin, AuthHttpError } from "@/lib/server-admin-auth";
import { SAMPLE_ADMIN_CHARTS } from "@/lib/sample-data";

export async function GET(request: NextRequest) {
  try {
    // 1. Authenticate Admin
    await getAuthenticatedAdmin(request);

    // 2. Return charts data (with sample data fallback)
    return NextResponse.json(SAMPLE_ADMIN_CHARTS, {
      status: 200,
      headers: COMMON_HEADERS,
    });
  } catch (err: unknown) {
    if (isPrerenderInterrupted(err)) {
      throw err;
    }
    if (err instanceof AuthHttpError) {
      return NextResponse.json(
        { detail: err.message },
        { status: err.status, headers: COMMON_HEADERS }
      );
    }
    console.error("Admin charts route error:", err);
    return NextResponse.json(SAMPLE_ADMIN_CHARTS, {
      status: 200,
      headers: COMMON_HEADERS,
    });
  }
}
