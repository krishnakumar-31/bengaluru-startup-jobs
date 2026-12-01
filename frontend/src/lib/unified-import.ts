import {
  ImportConfirmResponse,
  ImportPreviewItem,
  ImportPreviewResponse,
} from "@/types";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/api-serializers";

export const EXPECTED_CSV_HEADERS = [
  "companyName",
  "companySlug",
  "companyCIN",
  "companyWebsite",
  "companyEmail",
  "companyPhone",
  "industry",
  "companyDescription",
  "companyLogoUrl",
  "officeName",
  "officeAddress",
  "locality",
  "city",
  "state",
  "pincode",
  "latitude",
  "longitude",
  "isHeadquarters",
  "jobTitle",
  "jobSlug",
  "jobDescription",
  "skills",
  "experienceMinYears",
  "experienceMaxYears",
  "employmentType",
  "workMode",
  "vacancies",
  "salaryMin",
  "salaryMax",
  "salaryCurrency",
  "applicationUrl",
  "jobSourceUrl",
  "jobPostedAt",
  "jobExpiresAt",
  "jobStatus",
];

export function getTemplateCsv(): string {
  const headerLine = EXPECTED_CSV_HEADERS.join(",");
  const sampleRow = [
    "NextGen AI Labs",
    "nextgen-ai-labs",
    "U72900KA2023PTC178945",
    "https://nextgenai.in",
    "careers@nextgenai.in",
    "+91 80 4123 4567",
    "Artificial Intelligence",
    "NextGen AI Labs builds sovereign enterprise foundation models and agentic workflows.",
    "https://nextgenai.in/logo.png",
    "HSR AI Center",
    "Sector 4, 17th Cross Road, HSR Layout",
    "HSR Layout",
    "Bengaluru",
    "Karnataka",
    "560102",
    "12.9121",
    "77.6446",
    "true",
    "Senior LLM Platform Engineer",
    "senior-llm-platform-engineer",
    "Lead architecture for training cluster inference orchestration, KV cache optimization, and vLLM deployments.",
    "Python,PyTorch,CUDA,vLLM,FastAPI,PostgreSQL",
    "3",
    "7",
    "full-time",
    "in-office",
    "2",
    "2400000",
    "3800000",
    "INR",
    "https://nextgenai.in/jobs/senior-llm-engineer",
    "https://nextgenai.in/careers",
    "2026-11-10T00:00:00Z",
    "2027-02-10T00:00:00Z",
    "active",
  ].join(",");

  return `${headerLine}\n${sampleRow}\n`;
}

function parseCsv(content: string): { headers: string[]; rows: string[][] } {
  const lines = content
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return { headers: [], rows: [] };
  }

  const parseLine = (line: string): string[] => {
    const result: string[] = [];
    let cur = "";
    let insideQuote = false;

    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        if (insideQuote && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          insideQuote = !insideQuote;
        }
      } else if (char === "," && !insideQuote) {
        result.push(cur.trim());
        cur = "";
      } else {
        cur += char;
      }
    }
    result.push(cur.trim());
    return result;
  };

  const headers = parseLine(lines[0]);
  const rows = lines.slice(1).map(parseLine);
  return { headers, rows };
}

export async function validateAndPreviewCsv(
  csvContent: string
): Promise<ImportPreviewResponse> {
  const { headers, rows } = parseCsv(csvContent);

  if (rows.length === 0) {
    return {
      total_records: 0,
      accepted_count: 0,
      rejected_count: 0,
      items: [],
      raw_accepted_json: JSON.stringify([]),
    };
  }

  const items: ImportPreviewItem[] = [];
  let accepted = 0;
  let rejected = 0;

  for (let idx = 0; idx < rows.length; idx++) {
    const row = rows[idx];
    const record: Record<string, string> = {};
    headers.forEach((h, i) => {
      record[h] = row[i] || "";
    });

    const companyName = record.companyName || "";
    const companySlug = record.companySlug || slugify(companyName);
    const officeName = record.officeName || `${companyName} Office`;
    const locality = record.locality || "Bengaluru";
    const jobTitle = record.jobTitle || "";
    const jobSlug = record.jobSlug || (jobTitle ? slugify(jobTitle) : "");
    const issues: string[] = [];

    if (!companyName) issues.push("Missing companyName");
    if (!jobTitle) issues.push("Missing jobTitle");

    const valid = issues.length === 0;
    if (valid) accepted++;
    else rejected++;

    items.push({
      row_number: idx + 2,
      company_name: companyName,
      company_slug: companySlug,
      company_cin: record.companyCIN || null,
      office_name: officeName,
      locality,
      job_title: jobTitle || null,
      job_slug: jobSlug || null,
      vacancies: record.vacancies ? parseInt(record.vacancies, 10) : 1,
      valid,
      issues,
      warnings: [],
    });
  }

  return {
    total_records: rows.length,
    accepted_count: accepted,
    rejected_count: rejected,
    items,
    raw_accepted_json: JSON.stringify(
      items.filter((i) => i.valid)
    ),
  };
}

export async function executeUnifiedImport(
  payload: any
): Promise<ImportConfirmResponse> {
  const items: ImportPreviewItem[] = Array.isArray(payload)
    ? payload
    : Array.isArray(payload?.items)
    ? payload.items
    : [];

  let companiesCreated = 0;
  let officesCreated = 0;
  let jobsCreated = 0;

  for (const item of items) {
    if (!item.valid) continue;

    // 1. Company
    let company = await prisma.company.findFirst({
      where: {
        OR: [
          ...(item.company_cin ? [{ cin: item.company_cin }] : []),
          { slug: item.company_slug },
        ],
      },
    });

    if (!company) {
      company = await prisma.company.create({
        data: {
          name: item.company_name,
          slug: item.company_slug,
          cin: item.company_cin,
          isVerified: true,
        },
      });
      companiesCreated++;
    }

    // 2. Office
    let office = await prisma.office.findFirst({
      where: { companyId: company.id },
    });

    if (!office) {
      office = await prisma.office.create({
        data: {
          companyId: company.id,
          name: item.office_name || `${item.company_name} HQ`,
          locality: item.locality || "Bengaluru",
          city: "Bengaluru",
          state: "Karnataka",
          isHeadquarters: true,
        },
      });
      officesCreated++;
    }

    // 3. Job
    if (item.job_title && item.job_slug) {
      const existingJob = await prisma.job.findFirst({
        where: {
          companyId: company.id,
          slug: item.job_slug,
        },
      });

      if (!existingJob) {
        await prisma.job.create({
          data: {
            companyId: company.id,
            officeId: office.id,
            title: item.job_title,
            slug: item.job_slug,
            description: `Exciting opportunity at ${item.company_name}`,
            employmentType: "full-time",
            vacancies: item.vacancies || 1,
            status: "active",
          },
        });
        jobsCreated++;
      }
    }
  }

  return {
    companies_created: companiesCreated,
    companies_updated: 0,
    offices_created: officesCreated,
    offices_updated: 0,
    jobs_created: jobsCreated,
    jobs_updated: 0,
    message: `Import completed successfully: ${companiesCreated} companies, ${officesCreated} offices, ${jobsCreated} jobs created.`,
  };
}

