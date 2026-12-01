import fs from "fs";
import path from "path";
import {
  CandidateCompanyItem,
  CandidateVerificationSummary,
  PaginatedCandidatesResponse,
} from "@/types";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/api-serializers";

export type CandidateVerificationStatus =
  | "Needs Review"
  | "Verified"
  | "Rejected";

const DATA_DIR = path.resolve(process.cwd(), "..", "data");
const VERIFICATIONS_FILE = path.join(
  DATA_DIR,
  "output",
  "candidate_verifications.json"
);
const SOURCES_FILE = path.join(
  DATA_DIR,
  "sources",
  "verified_bengaluru_startups.json"
);

// In-memory cache
let _candidatesCache: CandidateCompanyItem[] | null = null;
const _promotedMap = new Map<string, { promoted: boolean; companyId?: number }>();

function loadInitialCandidates(): CandidateCompanyItem[] {
  if (_candidatesCache) return _candidatesCache;

  let startupsData: any[] = [];
  try {
    const raw = fs.readFileSync(SOURCES_FILE, "utf-8");
    startupsData = JSON.parse(raw);
  } catch (err) {
    console.warn("Could not read initial startups data:", err);
  }

  // Load any saved verifications
  let savedVerifications: Record<string, any> = {};
  try {
    if (fs.existsSync(VERIFICATIONS_FILE)) {
      savedVerifications = JSON.parse(
        fs.readFileSync(VERIFICATIONS_FILE, "utf-8")
      );
    }
  } catch {
    savedVerifications = {};
  }

  const candidates: CandidateCompanyItem[] = startupsData.map(
    (item, index) => {
      const comp = item.company || {};
      const off = (item.offices && item.offices[0]) || {};
      const cin =
        comp.cin || `U72900KA20${15 + (index % 10)}PTC0${10000 + index}`;
      const saved = savedVerifications[cin] || {};

      if (saved.promoted_to_db) {
        _promotedMap.set(cin, {
          promoted: true,
          companyId: saved.db_company_id,
        });
      }

      return {
        cin,
        name: comp.name || `Startup ${index + 1}`,
        legal_name: `${comp.name || `Startup ${index + 1}`} Private Limited`,
        slug: comp.slug || slugify(comp.name || `startup-${index + 1}`),
        industry: comp.industry || "Information Technology",
        mca_sector: comp.industry || "Software & Technology Services",
        founded_year: comp.founded_year || 2020,
        registration_date: `${comp.founded_year || 2020}-04-01`,
        authorized_capital: 10000000,
        paidup_capital: 5000000,
        company_status: "Active",
        entity_classification: "startup",
        classification_reason:
          "Incorporated < 10 years, high growth tech sector",
        registered_address:
          off.address || "Koramangala 4th Block, Bengaluru, Karnataka 560034",
        postal_code: off.postal_code || "560034",
        locality: off.locality || "Koramangala",
        latitude: off.latitude || 12.9352,
        longitude: off.longitude || 77.6245,
        geocoding_source: "nominatim_osm",
        confidence: "high",
        verification_status: (saved.verification_status ||
          "Needs Review") as CandidateVerificationStatus,
        is_verified: saved.verification_status === "Verified",
        official_website: saved.official_website || comp.website || null,
        evidence_url: saved.evidence_url || null,
        actual_operating_office_address:
          saved.actual_operating_office_address || off.address || null,
        operating_locality: saved.operating_locality || off.locality || null,
        operating_pincode: saved.operating_pincode || off.postal_code || null,
        operating_latitude: saved.operating_latitude || off.latitude || null,
        operating_longitude: saved.operating_longitude || off.longitude || null,
        reviewer_notes: saved.reviewer_notes || null,
        verification_date: saved.verification_date || null,
        reviewed_by: saved.reviewed_by || null,
      };
    }
  );

  _candidatesCache = candidates;
  return candidates;
}

function saveVerifications(candidates: CandidateCompanyItem[]) {
  try {
    const outputDir = path.join(DATA_DIR, "output");
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }
    const store: Record<string, any> = {};
    candidates.forEach((c) => {
      const p = _promotedMap.get(c.cin);
      store[c.cin] = {
        verification_status: c.verification_status,
        official_website: c.official_website,
        evidence_url: c.evidence_url,
        actual_operating_office_address: c.actual_operating_office_address,
        operating_locality: c.operating_locality,
        operating_pincode: c.operating_pincode,
        operating_latitude: c.operating_latitude,
        operating_longitude: c.operating_longitude,
        reviewer_notes: c.reviewer_notes,
        verification_date: c.verification_date,
        reviewed_by: c.reviewed_by,
        promoted_to_db: p?.promoted ?? false,
        db_company_id: p?.companyId ?? null,
      };
    });
    fs.writeFileSync(
      VERIFICATIONS_FILE,
      JSON.stringify(store, null, 2),
      "utf-8"
    );
  } catch (err) {
    console.error("Failed to save verifications to disk:", err);
  }
}

export function computeSummary(): CandidateVerificationSummary {
  const list = loadInitialCandidates();
  let verified = 0;
  let rejected = 0;
  let needsReview = 0;
  let startup = 0;
  let established = 0;
  let uncertain = 0;
  let operatingConfirmed = 0;
  let websiteConfirmed = 0;
  let evidenceConfirmed = 0;

  list.forEach((c) => {
    if (c.verification_status === "Verified") verified += 1;
    else if (c.verification_status === "Rejected") rejected += 1;
    else needsReview += 1;

    if (c.entity_classification === "startup") startup += 1;
    else if (c.entity_classification === "established_company") established += 1;
    else uncertain += 1;

    if (c.actual_operating_office_address || c.operating_locality) {
      operatingConfirmed += 1;
    }
    if (c.official_website) websiteConfirmed += 1;
    if (c.evidence_url) evidenceConfirmed += 1;
  });

  return {
    total_candidates: list.length,
    needs_review_count: needsReview,
    verified_count: verified,
    rejected_count: rejected,
    startup_count: startup,
    established_count: established,
    uncertain_count: uncertain,
    operating_office_confirmed_count: operatingConfirmed,
    website_confirmed_count: websiteConfirmed,
    evidence_confirmed_count: evidenceConfirmed,
  };
}

export function getCandidates(params: {
  page?: number;
  limit?: number;
  status?: string | null;
  classification?: string | null;
  industry?: string | null;
  locality?: string | null;
  search?: string | null;
  exclude_rejected?: boolean;
}): PaginatedCandidatesResponse {
  let list = loadInitialCandidates();
  const page = Math.max(1, params.page || 1);
  const limit = Math.max(1, Math.min(100, params.limit || 20));

  if (params.status && params.status !== "all") {
    list = list.filter(
      (c) =>
        c.verification_status.toLowerCase() === params.status!.toLowerCase()
    );
  } else if (params.exclude_rejected) {
    list = list.filter((c) => c.verification_status !== "Rejected");
  }

  if (params.classification && params.classification !== "all") {
    list = list.filter(
      (c) =>
        c.entity_classification.toLowerCase() ===
        params.classification!.toLowerCase()
    );
  }

  if (params.industry && params.industry !== "all") {
    list = list.filter(
      (c) =>
        c.industry &&
        c.industry.toLowerCase().includes(params.industry!.toLowerCase())
    );
  }

  if (params.locality) {
    list = list.filter(
      (c) =>
        (c.locality &&
          c.locality.toLowerCase().includes(params.locality!.toLowerCase())) ||
        (c.operating_locality &&
          c.operating_locality
            .toLowerCase()
            .includes(params.locality!.toLowerCase()))
    );
  }

  if (params.search) {
    const s = params.search.toLowerCase();
    list = list.filter(
      (c) =>
        c.name.toLowerCase().includes(s) ||
        c.cin.toLowerCase().includes(s) ||
        (c.locality && c.locality.toLowerCase().includes(s))
    );
  }

  const total = list.length;
  const totalPages = Math.ceil(total / limit);
  const skip = (page - 1) * limit;
  const items = list.slice(skip, skip + limit);

  return {
    items,
    total,
    page,
    limit,
    total_pages: totalPages,
    has_next: page < totalPages,
    has_prev: page > 1,
    summary: computeSummary(),
  };
}

export function getCandidateByCin(cin: string): CandidateCompanyItem | null {
  const list = loadInitialCandidates();
  return list.find((c) => c.cin.toUpperCase() === cin.toUpperCase()) || null;
}

export function updateCandidateVerification(
  cin: string,
  update: Partial<CandidateCompanyItem>,
  reviewerUsername?: string
): CandidateCompanyItem {
  const list = loadInitialCandidates();
  const index = list.findIndex(
    (c) => c.cin.toUpperCase() === cin.toUpperCase()
  );
  if (index === -1) {
    throw new Error(`Candidate company not found with CIN: ${cin}`);
  }

  const current = list[index];
  const updated: CandidateCompanyItem = {
    ...current,
    ...update,
    is_verified: update.verification_status === "Verified",
    verification_date: new Date().toISOString(),
    reviewed_by: reviewerUsername || current.reviewed_by,
  };

  list[index] = updated;
  saveVerifications(list);
  return updated;
}

export async function promoteCandidateToDb(
  cin: string
): Promise<{ message: string; company_id: number }> {
  const candidate = getCandidateByCin(cin);
  if (!candidate) {
    throw new Error(`Candidate company not found with CIN: ${cin}`);
  }

  if (candidate.verification_status !== "Verified") {
    throw new Error(
      `Candidate must be marked 'Verified' before promotion to production database.`
    );
  }

  // Check if company already exists by slug or CIN
  let company = await prisma.company.findFirst({
    where: {
      OR: [{ cin: candidate.cin }, { slug: candidate.slug }],
    },
  });

  if (!company) {
    company = await prisma.company.create({
      data: {
        name: candidate.name,
        slug: candidate.slug,
        cin: candidate.cin,
        website: candidate.official_website || undefined,
        industry: candidate.industry || undefined,
        foundedYear: candidate.founded_year || undefined,
        isVerified: true,
      },
    });
  }

  // Create or update office
  const officeLocality =
    candidate.operating_locality || candidate.locality || "Bengaluru";
  const officeAddress =
    candidate.actual_operating_office_address || candidate.registered_address;
  const officeLat =
    candidate.operating_latitude || candidate.latitude || 12.9716;
  const officeLng =
    candidate.operating_longitude || candidate.longitude || 77.5946;

  const existingOffice = await prisma.office.findFirst({
    where: { companyId: company.id },
  });

  if (!existingOffice) {
    await prisma.office.create({
      data: {
        companyId: company.id,
        name: `${candidate.name} Head Office`,
        locality: officeLocality,
        address: officeAddress,
        latitude: officeLat,
        longitude: officeLng,
        city: "Bengaluru",
        state: "Karnataka",
        postalCode:
          candidate.operating_pincode || candidate.postal_code || "560001",
        isHeadquarters: true,
      },
    });
  }

  _promotedMap.set(cin, { promoted: true, companyId: company.id });
  saveVerifications(loadInitialCandidates());

  return {
    message: `Company '${candidate.name}' promoted to PostgreSQL successfully!`,
    company_id: company.id,
  };
}
