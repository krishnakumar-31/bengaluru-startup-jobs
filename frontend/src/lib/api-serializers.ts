import {
  ApiCompany,
  ApiJob,
  ApiJobMap,
  ApiOffice,
  AdminProfileResponse,
} from "@/types";

export const COMMON_HEADERS = {
  "Content-Type": "application/json",
  "Cache-Control": "no-cache, no-store, must-revalidate",
  Pragma: "no-cache",
  Expires: "0",
} as const;

export function isPrerenderInterrupted(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  return (err as { digest?: string }).digest === "NEXT_PRERENDER_INTERRUPTED";
}

export function slugify(text: string): string {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^\w-]+/g, "")
    .replace(/--+/g, "-")
    .replace(/^-+/, "")
    .replace(/-+$/, "");
}

export function validateWebUrl(url?: string | null): {
  valid: boolean;
  error?: string;
} {
  if (!url || !url.trim()) {
    return { valid: false, error: "URL is empty" };
  }
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return { valid: false, error: "URL must begin with http:// or https://" };
    }
    if (!parsed.hostname || !parsed.hostname.includes(".")) {
      return { valid: false, error: "URL must contain a valid domain name" };
    }
    return { valid: true };
  } catch {
    return { valid: false, error: "Malformed URL structure" };
  }
}

export function validateBengaluruCoordinates(
  lat: number,
  lng: number
): { valid: boolean; error?: string } {
  if (typeof lat !== "number" || typeof lng !== "number" || isNaN(lat) || isNaN(lng)) {
    return { valid: false, error: "Latitude and longitude must be valid numbers" };
  }
  // Bengaluru bounding box roughly:
  // Lat: 12.0 to 13.5, Lng: 77.0 to 78.0
  if (lat < 12.0 || lat > 13.5 || lng < 77.0 || lng > 78.0) {
    return {
      valid: false,
      error: `Coordinates (${lat}, ${lng}) fall outside Greater Bengaluru metropolitan boundaries (12.0°N-13.5°N, 77.0°E-78.0°E)`,
    };
  }
  return { valid: true };
}

export function validateBengaluruPostalCode(
  code?: string | null
): { valid: boolean; error?: string } {
  if (!code || !code.trim()) {
    return { valid: false, error: "Postal code cannot be blank" };
  }
  const cleaned = code.trim();
  if (!/^56\d{4}$/.test(cleaned)) {
    return {
      valid: false,
      error: `Postal code '${cleaned}' is not a valid 6-digit Bengaluru PIN code (must start with 56)`,
    };
  }
  return { valid: true };
}

export function serializeOffice(office: any): ApiOffice {
  return {
    id: office.id,
    company_id: office.companyId,
    company_name: office.company?.name ?? null,
    name: office.name ?? null,
    address: office.address ?? null,
    locality: office.locality ?? null,
    city: office.city ?? "Bengaluru",
    state: office.state ?? "Karnataka",
    postal_code: office.postalCode ?? null,
    latitude: office.latitude ?? null,
    longitude: office.longitude ?? null,
    is_headquarters: office.isHeadquarters ?? false,
    created_at:
      office.createdAt instanceof Date
        ? office.createdAt.toISOString()
        : String(office.createdAt ?? new Date().toISOString()),
    updated_at:
      office.updatedAt instanceof Date
        ? office.updatedAt.toISOString()
        : String(office.updatedAt ?? new Date().toISOString()),
  };
}

export const serializeAdminOffice = serializeOffice;

export function serializeJob(job: any): ApiJob {
  return {
    id: job.id,
    company_id: job.companyId,
    office_id: job.officeId ?? null,
    title: job.title,
    slug: job.slug,
    description: job.description,
    employment_type: job.employmentType ?? "full-time",
    work_mode: job.workMode ?? "in-office",
    vacancies: job.vacancies ?? 1,
    experience_level: job.experienceLevel ?? null,
    experience_min: job.experienceMin ?? null,
    experience_max: job.experienceMax ?? null,
    role_type: job.employmentType ?? null,
    workplace_type: job.workMode ?? null,
    locality: job.office?.locality ?? null,
    salary_min: job.salaryMin ?? null,
    salary_max: job.salaryMax ?? null,
    currency: job.currency ?? "INR",
    salary_currency: job.currency ?? "INR",
    skills: job.skills ?? [],
    application_url: job.applicationUrl ?? null,
    job_source_url: job.jobSourceUrl ?? null,
    status: job.status ?? "active",
    is_active: job.status === "active",
    posted_at:
      job.postedAt instanceof Date
        ? job.postedAt.toISOString()
        : job.postedAt
        ? String(job.postedAt)
        : null,
    expires_at:
      job.expiresAt instanceof Date
        ? job.expiresAt.toISOString()
        : job.expiresAt
        ? String(job.expiresAt)
        : null,
    created_at:
      job.createdAt instanceof Date
        ? job.createdAt.toISOString()
        : String(job.createdAt ?? new Date().toISOString()),
    updated_at:
      job.updatedAt instanceof Date
        ? job.updatedAt.toISOString()
        : String(job.updatedAt ?? new Date().toISOString()),
    company: job.company ? serializeCompany(job.company) : null,
    office: job.office ? serializeOffice(job.office) : null,
    sources: job.jobSources
      ? job.jobSources.map((s: any) => ({
          id: s.id,
          job_id: s.jobId,
          source_name: s.sourceName,
          source_url: s.sourceUrl,
          last_verified_at:
            s.lastVerifiedAt instanceof Date
              ? s.lastVerifiedAt.toISOString()
              : s.lastVerifiedAt
              ? String(s.lastVerifiedAt)
              : null,
          created_at:
            s.createdAt instanceof Date
              ? s.createdAt.toISOString()
              : String(s.createdAt ?? new Date().toISOString()),
        }))
      : [],
  };
}

export function serializeCompany(
  company: any,
  officeOrOffices?: any | any[] | null
): ApiCompany {
  let primaryOffice: any = null;
  let companyOffices: any[] | undefined = undefined;

  if (Array.isArray(officeOrOffices)) {
    companyOffices = officeOrOffices;
    primaryOffice = companyOffices.length > 0 ? companyOffices[0] : null;
  } else if (officeOrOffices) {
    primaryOffice = officeOrOffices;
    companyOffices = [officeOrOffices];
  } else if (company.offices) {
    companyOffices = company.offices;
    primaryOffice =
      companyOffices && companyOffices.length > 0 ? companyOffices[0] : null;
  }

  return {
    id: company.id,
    name: company.name,
    slug: company.slug,
    cin: company.cin ?? null,
    description: company.description ?? null,
    website: company.website ?? null,
    website_url: company.website ?? null,
    email: company.email ?? null,
    phone: company.phone ?? null,
    logo_url: company.logoUrl ?? null,
    industry: company.industry ?? null,
    company_size: company.companySize ?? null,
    founded_year: company.foundedYear ?? null,
    is_verified: company.isVerified ?? false,
    locality: primaryOffice?.locality ?? null,
    address: primaryOffice?.address ?? null,
    latitude: primaryOffice?.latitude ?? null,
    longitude: primaryOffice?.longitude ?? null,
    offices: companyOffices ? companyOffices.map(serializeOffice) : undefined,
    jobs: company.jobs ? company.jobs.map(serializeJob) : undefined,
    created_at:
      company.createdAt instanceof Date
        ? company.createdAt.toISOString()
        : String(company.createdAt ?? new Date().toISOString()),
    updated_at:
      company.updatedAt instanceof Date
        ? company.updatedAt.toISOString()
        : String(company.updatedAt ?? new Date().toISOString()),
  };
}

export function serializeCompanyDetail(company: any) {
  return {
    ...serializeCompany(company),
    offices: (company.offices || []).map(serializeOffice),
    jobs: (company.jobs || []).map(serializeJob),
  };
}

export function serializeJobMap(job: any): ApiJobMap {
  return {
    id: job.id,
    title: job.title,
    slug: job.slug,
    employment_type: job.employmentType,
    experience_level: job.experienceLevel ?? null,
    salary_min: job.salaryMin ?? null,
    salary_max: job.salaryMax ?? null,
    currency: job.currency ?? "INR",
    skills: job.skills ?? [],
    status: job.status,
    company_id: job.companyId,
    office_id: job.officeId,
    company_name: job.company?.name ?? "",
    locality: job.office?.locality ?? null,
    address: job.office?.address ?? null,
    city: job.office?.city ?? "Bengaluru",
    latitude: job.office?.latitude ?? 0,
    longitude: job.office?.longitude ?? 0,
    company: job.company ? serializeCompany(job.company) : null,
    office: job.office ? serializeOffice(job.office) : null,
  };
}

export function serializeAdminProfile(admin: any): AdminProfileResponse {
  return {
    id: admin.id,
    username: admin.username,
    is_active: admin.isActive,
    last_login_at:
      admin.lastLoginAt instanceof Date
        ? admin.lastLoginAt.toISOString()
        : admin.lastLoginAt
        ? String(admin.lastLoginAt)
        : null,
    created_at:
      admin.createdAt instanceof Date
        ? admin.createdAt.toISOString()
        : String(admin.createdAt ?? new Date().toISOString()),
    updated_at:
      admin.updatedAt instanceof Date
        ? admin.updatedAt.toISOString()
        : String(admin.updatedAt ?? new Date().toISOString()),
  };
}
