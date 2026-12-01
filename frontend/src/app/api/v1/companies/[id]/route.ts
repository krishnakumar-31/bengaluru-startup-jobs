import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { serializeCompanyDetail, COMMON_HEADERS, isPrerenderInterrupted } from "@/lib/api-serializers";
import { SAMPLE_COMPANIES } from "@/lib/sample-data";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const numericId = parseInt(id, 10);

  try {
    const company = await prisma.company.findFirst({
      where: !isNaN(numericId)
        ? { id: numericId }
        : { slug: id },
      include: {
        offices: {
          orderBy: { id: "asc" },
        },
        jobs: {
          orderBy: [{ postedAt: "desc" }, { createdAt: "desc" }],
        },
      },
    });

    if (company) {
      return NextResponse.json(serializeCompanyDetail(company), {
        headers: COMMON_HEADERS,
      });
    }
  } catch (error) {
    if (isPrerenderInterrupted(error)) throw error;
  }

  // Fallback to sample data
  const sample = SAMPLE_COMPANIES.find(
    (c) => (!isNaN(numericId) && c.id === numericId) || c.slug === id
  );

  if (sample) {
    return NextResponse.json(serializeCompanyDetail(sample), {
      headers: COMMON_HEADERS,
    });
  }

  return NextResponse.json(
    { detail: `Company with ID ${id} not found` },
    { status: 404, headers: COMMON_HEADERS }
  );
}
