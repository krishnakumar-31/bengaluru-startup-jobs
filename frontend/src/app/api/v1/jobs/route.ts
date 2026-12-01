import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  serializeJob,
  COMMON_HEADERS,
  isPrerenderInterrupted,
} from "@/lib/api-serializers";
import { SAMPLE_JOBS } from "@/lib/sample-data";
import type { Prisma } from "@prisma/client";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    const rawPage = parseInt(searchParams.get("page") || "1", 10);
    const rawLimit = parseInt(searchParams.get("limit") || "20", 10);
    const rawSkip = searchParams.has("skip")
      ? parseInt(searchParams.get("skip")!, 10)
      : null;

    const page = isNaN(rawPage) || rawPage < 1 ? 1 : rawPage;
    const limit = isNaN(rawLimit) || rawLimit < 1 ? 20 : Math.min(rawLimit, 100);
    const skip = rawSkip !== null && !isNaN(rawSkip) && rawSkip >= 0 ? rawSkip : null;

    const actualSkip = skip !== null ? skip : (page - 1) * limit;
    const actualPage = skip !== null ? Math.floor(skip / limit) + 1 : page;

    const search = searchParams.get("search")?.trim() || null;
    const skillsParam = searchParams.get("skills")?.trim() || null;
    const locality = searchParams.get("locality")?.trim() || null;
    const employmentType = searchParams.get("employment_type")?.trim() || null;
    const experienceLevel = searchParams.get("experience_level")?.trim() || null;
    const company = searchParams.get("company")?.trim() || null;
    const rawCompanyId = searchParams.get("company_id");
    const companyId = rawCompanyId ? parseInt(rawCompanyId, 10) : null;
    const statusParam = searchParams.get("status")?.trim().toLowerCase() || "active";
    const includeExpired = searchParams.get("include_expired") === "true";

    const skillList = skillsParam
      ? skillsParam
          .split(",")
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean)
      : null;

    const now = new Date();

    const where: Prisma.JobWhereInput = {
      ...(statusParam !== "all" ? { status: statusParam } : {}),
      ...(!includeExpired
        ? {
            OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
          }
        : {}),
      ...(companyId && !isNaN(companyId) ? { companyId } : {}),
      ...(employmentType
        ? { employmentType: { equals: employmentType, mode: "insensitive" } }
        : {}),
      ...(experienceLevel
        ? { experienceLevel: { equals: experienceLevel, mode: "insensitive" } }
        : {}),
      ...(locality
        ? {
            office: {
              locality: { contains: locality, mode: "insensitive" },
            },
          }
        : {}),
      ...(company
        ? {
            company: {
              OR: [
                { slug: company.toLowerCase() },
                { name: { contains: company, mode: "insensitive" } },
              ],
            },
          }
        : {}),
      ...(search
        ? {
            OR: [
              { title: { contains: search, mode: "insensitive" } },
              { description: { contains: search, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    // If skills filter is present, PostgreSQL array check
    if (skillList && skillList.length > 0) {
      // In PostgreSQL with Prisma, skills is String[]
      // We check if skills array contains any of the requested skills
      where.skills = {
        hasSome: skillList,
      };
    }

    const [total, items] = await Promise.all([
      prisma.job.count({ where }),
      prisma.job.findMany({
        where,
        include: {
          company: true,
          office: true,
          jobSources: true,
        },
        orderBy: [{ postedAt: "desc" }, { createdAt: "desc" }],
        skip: actualSkip,
        take: limit,
      }),
    ]);

    if (total > 0) {
      const totalPages = Math.ceil(total / limit);
      return NextResponse.json(
        {
          items: items.map(serializeJob),
          total,
          page: actualPage,
          limit,
          total_pages: totalPages,
          has_next: actualPage < totalPages,
          has_prev: actualPage > 1,
        },
        { headers: COMMON_HEADERS }
      );
    }

    // Fall back to sample jobs if DB is empty
    let sampleFiltered = [...SAMPLE_JOBS];
    if (search) {
      const s = search.toLowerCase();
      sampleFiltered = sampleFiltered.filter(
        (j) =>
          j.title.toLowerCase().includes(s) ||
          j.company?.name.toLowerCase().includes(s) ||
          j.description?.toLowerCase().includes(s)
      );
    }
    if (locality) {
      sampleFiltered = sampleFiltered.filter((j) =>
        j.locality?.toLowerCase().includes(locality.toLowerCase())
      );
    }
    if (employmentType && employmentType !== "all") {
      sampleFiltered = sampleFiltered.filter(
        (j) => j.employment_type?.toLowerCase() === employmentType.toLowerCase()
      );
    }
    if (experienceLevel && experienceLevel !== "all") {
      sampleFiltered = sampleFiltered.filter(
        (j) => j.experience_level?.toLowerCase() === experienceLevel.toLowerCase()
      );
    }
    if (companyId) {
      sampleFiltered = sampleFiltered.filter((j) => j.company_id === companyId);
    }

    const sampleTotal = sampleFiltered.length;
    const sampleTotalPages = Math.ceil(sampleTotal / limit) || 1;
    const sampleItems = sampleFiltered.slice(actualSkip, actualSkip + limit);

    return NextResponse.json(
      {
        items: sampleItems,
        total: sampleTotal,
        page: actualPage,
        limit,
        total_pages: sampleTotalPages,
        has_next: actualPage < sampleTotalPages,
        has_prev: actualPage > 1,
      },
      { headers: COMMON_HEADERS }
    );
  } catch (error) {
    if (isPrerenderInterrupted(error)) throw error;
    // Fall back to sample jobs on DB connection failure
    const sampleItems = SAMPLE_JOBS.slice(0, 6);
    return NextResponse.json(
      {
        items: sampleItems,
        total: SAMPLE_JOBS.length,
        page: 1,
        limit: 6,
        total_pages: Math.ceil(SAMPLE_JOBS.length / 6),
        has_next: false,
        has_prev: false,
      },
      { headers: COMMON_HEADERS }
    );
  }
}
