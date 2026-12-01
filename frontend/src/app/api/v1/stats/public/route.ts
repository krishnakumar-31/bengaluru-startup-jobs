import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { COMMON_HEADERS, isPrerenderInterrupted } from "@/lib/api-serializers";
import { SAMPLE_PUBLIC_STATS } from "@/lib/sample-data";

export async function GET() {
  try {
    const [approvedCompanies, officeLocations, activeJobs, totalVacanciesAgg] =
      await Promise.all([
        prisma.company.count({
          where: { isVerified: true },
        }),
        prisma.office.count({
          where: {
            company: { isVerified: true },
            latitude: { not: null },
            longitude: { not: null },
          },
        }),
        prisma.job.count({
          where: {
            company: { isVerified: true },
            status: "active",
          },
        }),
        prisma.job.aggregate({
          where: {
            company: { isVerified: true },
            status: "active",
          },
          _sum: { vacancies: true },
        }),
      ]);

    const rawVacancies = totalVacanciesAgg._sum.vacancies ?? 0;
    const totalVacancies =
      activeJobs > 0 && rawVacancies < activeJobs ? activeJobs : rawVacancies;

    // If database is connected and has records, return them
    if (approvedCompanies > 0 || officeLocations > 0 || activeJobs > 0) {
      return NextResponse.json(
        {
          total_approved_companies: approvedCompanies,
          total_office_locations: officeLocations,
          active_job_openings: activeJobs,
          total_vacancies: totalVacancies,
        },
        { headers: COMMON_HEADERS }
      );
    }

    // Default to sample stats if database is empty
    return NextResponse.json(SAMPLE_PUBLIC_STATS, { headers: COMMON_HEADERS });
  } catch (error) {
    if (isPrerenderInterrupted(error)) throw error;
    // When PostgreSQL is not connected or initialized, fall back to sample stats
    return NextResponse.json(SAMPLE_PUBLIC_STATS, { headers: COMMON_HEADERS });
  }
}
