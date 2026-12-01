import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  COMMON_HEADERS,
  serializeCompany,
  serializeJob,
  isPrerenderInterrupted,
} from "@/lib/api-serializers";
import { getAuthenticatedAdmin, AuthHttpError } from "@/lib/server-admin-auth";
import { SAMPLE_ADMIN_STATS } from "@/lib/sample-data";

export async function GET(request: NextRequest) {
  try {
    // 1. Authenticate Admin
    await getAuthenticatedAdmin(request);

    // 2. Attempt PostgreSQL queries
    try {
      const [
        totalCompanies,
        verifiedCompanies,
        totalOffices,
        totalJobs,
        activeJobs,
        expiredJobs,
        recentCompaniesRaw,
        recentJobsRaw,
      ] = await Promise.all([
        prisma.company.count(),
        prisma.company.count({ where: { isVerified: true } }),
        prisma.office.count(),
        prisma.job.count(),
        prisma.job.count({ where: { status: "active" } }),
        prisma.job.count({ where: { status: "expired" } }),
        prisma.company.findMany({
          orderBy: { createdAt: "desc" },
          take: 5,
          include: { offices: { orderBy: { id: "asc" } } },
        }),
        prisma.job.findMany({
          orderBy: { createdAt: "desc" },
          take: 5,
          include: { company: true, office: true },
        }),
      ]);

      if (totalCompanies > 0 || totalJobs > 0) {
        return NextResponse.json(
          {
            total_companies: totalCompanies,
            verified_companies: verifiedCompanies,
            unverified_companies: Math.max(0, totalCompanies - verifiedCompanies),
            total_offices: totalOffices,
            total_jobs: totalJobs,
            active_jobs: activeJobs,
            expired_jobs: expiredJobs,
            unverified_jobs: 0,
            recent_companies: recentCompaniesRaw.map((c) =>
              serializeCompany(c, c.offices[0] || null)
            ),
            recent_jobs: recentJobsRaw.map((j) => serializeJob(j)),
          },
          { status: 200, headers: COMMON_HEADERS }
        );
      }
    } catch {
      // Database unavailable, fall through to sample data
    }

    return NextResponse.json(SAMPLE_ADMIN_STATS, {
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
    console.error("Admin stats route error:", err);
    return NextResponse.json(SAMPLE_ADMIN_STATS, {
      status: 200,
      headers: COMMON_HEADERS,
    });
  }
}
