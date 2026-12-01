import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { serializeJob, COMMON_HEADERS, isPrerenderInterrupted } from "@/lib/api-serializers";
import { SAMPLE_JOBS } from "@/lib/sample-data";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const numericId = parseInt(id, 10);

  try {
    const job = await prisma.job.findFirst({
      where: !isNaN(numericId)
        ? { id: numericId }
        : { slug: id },
      include: {
        company: true,
        office: true,
        jobSources: true,
      },
    });

    if (job) {
      return NextResponse.json(serializeJob(job), { headers: COMMON_HEADERS });
    }
  } catch (error) {
    if (isPrerenderInterrupted(error)) throw error;
  }

  // Fallback to sample jobs
  const sample = SAMPLE_JOBS.find(
    (j) => (!isNaN(numericId) && j.id === numericId) || j.slug === id
  );

  if (sample) {
    return NextResponse.json(sample, { headers: COMMON_HEADERS });
  }

  return NextResponse.json(
    { detail: `Job with ID ${id} not found` },
    { status: 404, headers: COMMON_HEADERS }
  );
}
