import {
  ApiCompany,
  ApiJob,
  ApiJobMap,
  ApiOffice,
  CompanyFilterParams,
  JobFilterParams,
  MapFilterParams,
  OfficeLocationMapResponse,
  PaginatedCompaniesResponse,
  PaginatedJobsResponse,
  PublicStatsResponse,
} from "@/types";
import {
  SAMPLE_COMPANIES,
  SAMPLE_JOBS,
  SAMPLE_MAP_LOCATIONS,
  SAMPLE_OFFICES,
  SAMPLE_PUBLIC_STATS,
} from "@/lib/sample-data";

function toQueryString(params: Record<string, any>): string {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      query.set(key, String(value));
    }
  });
  const str = query.toString();
  return str ? `?${str}` : "";
}

export async function fetchJobs(
  params: JobFilterParams = {}
): Promise<PaginatedJobsResponse> {
  try {
    const res = await fetch(`/api/v1/jobs${toQueryString(params)}`, {
      cache: "no-store",
    });
    if (res.ok) {
      return await res.json();
    }
  } catch (err) {
    console.warn("fetchJobs fallback to sample:", err);
  }

  let items = [...SAMPLE_JOBS];
  if (params.search) {
    const s = params.search.toLowerCase();
    items = items.filter(
      (j) =>
        j.title.toLowerCase().includes(s) ||
        j.company?.name.toLowerCase().includes(s)
    );
  }
  if (params.locality) {
    const loc = params.locality.toLowerCase();
    items = items.filter((j) => j.locality?.toLowerCase().includes(loc));
  }
  if (params.company_id) {
    items = items.filter((j) => j.company_id === params.company_id);
  }

  const limit = params.limit || 6;
  const page = params.page || 1;
  const skip = params.skip !== undefined ? params.skip : (page - 1) * limit;
  const total = items.length;
  const totalPages = Math.ceil(total / limit) || 1;

  return {
    items: items.slice(skip, skip + limit),
    total,
    page,
    limit,
    total_pages: totalPages,
    has_next: page < totalPages,
    has_prev: page > 1,
  };
}

export async function fetchJobById(id: number | string): Promise<ApiJob> {
  try {
    const res = await fetch(`/api/v1/jobs/${id}`, { cache: "no-store" });
    if (res.ok) {
      return await res.json();
    }
  } catch (err) {
    console.warn("fetchJobById fallback to sample:", err);
  }

  const numId = Number(id);
  const found = SAMPLE_JOBS.find(
    (j) => (!isNaN(numId) && j.id === numId) || j.slug === String(id)
  );
  if (found) return found;

  return SAMPLE_JOBS[0];
}

export async function fetchCompanies(
  params: CompanyFilterParams = {}
): Promise<PaginatedCompaniesResponse> {
  try {
    const res = await fetch(`/api/v1/companies${toQueryString(params)}`, {
      cache: "no-store",
    });
    if (res.ok) {
      return await res.json();
    }
  } catch (err) {
    console.warn("fetchCompanies fallback to sample:", err);
  }

  let items = [...SAMPLE_COMPANIES];
  if (params.search) {
    const s = params.search.toLowerCase();
    items = items.filter((c) => c.name.toLowerCase().includes(s));
  }
  if (params.industry && params.industry !== "all") {
    items = items.filter(
      (c) => c.industry?.toLowerCase() === params.industry!.toLowerCase()
    );
  }

  const limit = params.limit || 12;
  const page = params.page || 1;
  const skip = (page - 1) * limit;
  const total = items.length;
  const totalPages = Math.ceil(total / limit) || 1;

  return {
    items: items.slice(skip, skip + limit),
    total,
    page,
    limit,
    total_pages: totalPages,
    has_next: page < totalPages,
    has_prev: page > 1,
  };
}

export async function fetchCompanyById(
  id: number | string
): Promise<ApiCompany> {
  try {
    const res = await fetch(`/api/v1/companies/${id}`, { cache: "no-store" });
    if (res.ok) {
      return await res.json();
    }
  } catch (err) {
    console.warn("fetchCompanyById fallback to sample:", err);
  }

  const numId = Number(id);
  const found = SAMPLE_COMPANIES.find(
    (c) => (!isNaN(numId) && c.id === numId) || c.slug === String(id)
  );
  if (found) return found;

  return SAMPLE_COMPANIES[0];
}

export async function fetchCompanyOffices(
  companyId: number | string
): Promise<ApiOffice[]> {
  try {
    const res = await fetch(`/api/v1/companies/${companyId}/offices`, {
      cache: "no-store",
    });
    if (res.ok) {
      return await res.json();
    }
  } catch (err) {
    console.warn("fetchCompanyOffices fallback to sample:", err);
  }

  const numId = Number(companyId);
  return SAMPLE_OFFICES.filter((o) => o.company_id === numId);
}

export async function fetchPublicStats(): Promise<PublicStatsResponse> {
  try {
    const res = await fetch("/api/v1/stats/public", { cache: "no-store" });
    if (res.ok) {
      return await res.json();
    }
  } catch (err) {
    console.warn("fetchPublicStats fallback to sample:", err);
  }

  return SAMPLE_PUBLIC_STATS;
}

export async function fetchMapLocations(
  params: MapFilterParams = {}
): Promise<OfficeLocationMapResponse[]> {
  try {
    const res = await fetch(`/api/v1/map/locations${toQueryString(params)}`, {
      cache: "no-store",
    });
    if (res.ok) {
      return await res.json();
    }
  } catch (err) {
    console.warn("fetchMapLocations fallback to sample:", err);
  }

  let items = [...SAMPLE_MAP_LOCATIONS];
  if (params.locality) {
    const loc = params.locality.toLowerCase();
    items = items.filter((o) => o.locality?.toLowerCase().includes(loc));
  }
  return items;
}

export async function fetchMapJobs(
  params: MapFilterParams = {}
): Promise<ApiJobMap[]> {
  try {
    const res = await fetch(`/api/v1/jobs/map${toQueryString(params)}`, {
      cache: "no-store",
    });
    if (res.ok) {
      return await res.json();
    }
  } catch (err) {
    console.warn("fetchMapJobs fallback to sample:", err);
  }

  return [];
}
