import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { serializeOffice, COMMON_HEADERS, isPrerenderInterrupted } from "@/lib/api-serializers";
import { SAMPLE_COMPANIES, SAMPLE_OFFICES } from "@/lib/sample-data";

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
      },
    });

    if (company && company.offices) {
      return NextResponse.json(company.offices.map(serializeOffice), {
        headers: COMMON_HEADERS,
      });
    }
  } catch (error) {
    if (isPrerenderInterrupted(error)) throw error;
  }

  // Fallback to sample data
  const sampleComp = SAMPLE_COMPANIES.find(
    (c) => (!isNaN(numericId) && c.id === numericId) || c.slug === id
  );

  if (sampleComp) {
    const offices = SAMPLE_OFFICES.filter((o) => o.company_id === sampleComp.id);
    return NextResponse.json(offices, { headers: COMMON_HEADERS });
  }

  return NextResponse.json([], { headers: COMMON_HEADERS });
}
