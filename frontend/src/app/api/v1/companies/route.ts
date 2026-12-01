import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  serializeCompany,
  COMMON_HEADERS,
  isPrerenderInterrupted,
} from "@/lib/api-serializers";
import { SAMPLE_COMPANIES } from "@/lib/sample-data";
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
    const skip =
      rawSkip !== null && !isNaN(rawSkip) && rawSkip >= 0 ? rawSkip : null;

    const actualSkip = skip !== null ? skip : (page - 1) * limit;
    const actualPage = skip !== null ? Math.floor(skip / limit) + 1 : page;

    const search = searchParams.get("search")?.trim() || null;
    const name = searchParams.get("name")?.trim() || null;
    const industry = searchParams.get("industry")?.trim() || null;
    const locality = searchParams.get("locality")?.trim() || null;
    const isVerifiedParam = searchParams.get("is_verified");
    const isVerified =
      isVerifiedParam === "true"
        ? true
        : isVerifiedParam === "false"
        ? false
        : null;

    const where: Prisma.CompanyWhereInput = {
      ...(isVerified !== null ? { isVerified } : {}),
      ...(industry
        ? { industry: { equals: industry, mode: "insensitive" } }
        : {}),
      ...(name ? { name: { contains: name, mode: "insensitive" } } : {}),
      ...(locality
        ? {
            offices: {
              some: {
                locality: { contains: locality, mode: "insensitive" },
              },
            },
          }
        : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: "insensitive" } },
              { description: { contains: search, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const [total, items] = await Promise.all([
      prisma.company.count({ where }),
      prisma.company.findMany({
        where,
        include: {
          offices: {
            orderBy: { isHeadquarters: "desc" },
            take: 1,
          },
        },
        orderBy: [{ name: "asc" }],
        skip: actualSkip,
        take: limit,
      }),
    ]);

    if (total > 0) {
      const totalPages = Math.ceil(total / limit);
      return NextResponse.json(
        {
          items: items.map((c) => serializeCompany(c, c.offices[0] || null)),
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

    // Fall back to sample companies if DB is empty
    let sampleFiltered = [...SAMPLE_COMPANIES];
    if (industry && industry !== "all") {
      sampleFiltered = sampleFiltered.filter(
        (c) => c.industry?.toLowerCase() === industry.toLowerCase()
      );
    }
    if (search) {
      const s = search.toLowerCase();
      sampleFiltered = sampleFiltered.filter(
        (c) =>
          c.name.toLowerCase().includes(s) ||
          c.description?.toLowerCase().includes(s)
      );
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
    // Fall back to sample companies on DB connection failure
    const sampleItems = SAMPLE_COMPANIES.slice(0, 12);
    return NextResponse.json(
      {
        items: sampleItems,
        total: SAMPLE_COMPANIES.length,
        page: 1,
        limit: 12,
        total_pages: 1,
        has_next: false,
        has_prev: false,
      },
      { headers: COMMON_HEADERS }
    );
  }
}
