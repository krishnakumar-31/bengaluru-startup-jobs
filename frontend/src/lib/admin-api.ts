import {
  AdminChartsResponse,
  AdminStatsOverview,
  AdminVerificationResponse,
  ApiJob,
  CandidateCompanyItem,
  CompanyResponse,
  ImportConfirmResponse,
  ImportPreviewResponse,
  OfficeResponse,
  PaginatedCandidatesResponse,
  PaginatedCompaniesResponse,
  PaginatedJobsResponse,
} from "@/types";

function getCsrfToken(): string | undefined {
  if (typeof document === "undefined") return undefined;
  return document.cookie
    .split("; ")
    .find((row) => row.startsWith("admin_csrf="))
    ?.split("=")[1];
}

async function requestJson<T>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
  const csrf = getCsrfToken();
  const headers = new Headers(options.headers || {});

  if (!headers.has("Content-Type") && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  if (csrf) {
    headers.set("x-csrf-token", csrf);
  }

  const res = await fetch(url, {
    ...options,
    headers,
    cache: "no-store",
  });

  const contentType = res.headers.get("content-type") || "";
  let data: any = null;
  if (contentType.includes("application/json")) {
    data = await res.json().catch(() => null);
  } else {
    data = await res.text().catch(() => null);
  }

  if (!res.ok) {
    const errorMsg =
      (typeof data === "object" && data?.detail) ||
      (typeof data === "string" && data) ||
      `Request failed with status ${res.status}`;
    throw new Error(errorMsg);
  }

  return data as T;
}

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

// --- Dashboard & Analytics ---
export async function adminGetStats(): Promise<AdminStatsOverview> {
  return requestJson<AdminStatsOverview>("/api/v1/admin/stats");
}

export async function adminGetCharts(): Promise<AdminChartsResponse> {
  return requestJson<AdminChartsResponse>("/api/v1/admin/charts");
}

// --- Companies ---
export async function adminGetCompanies(
  params: Record<string, any> = {}
): Promise<PaginatedCompaniesResponse> {
  return requestJson<PaginatedCompaniesResponse>(
    `/api/v1/admin/companies${toQueryString(params)}`
  );
}

export async function adminGetCompany(
  id: number | string
): Promise<CompanyResponse> {
  return requestJson<CompanyResponse>(`/api/v1/admin/companies/${id}`);
}

export async function adminCreateCompany(
  data: Record<string, any>
): Promise<CompanyResponse> {
  return requestJson<CompanyResponse>("/api/v1/admin/companies", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function adminUpdateCompany(
  id: number | string,
  data: Record<string, any>
): Promise<CompanyResponse> {
  return requestJson<CompanyResponse>(`/api/v1/admin/companies/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function adminDeleteCompany(
  id: number | string,
  force: boolean = false
): Promise<{ message: string }> {
  return requestJson<{ message: string }>(
    `/api/v1/admin/companies/${id}${toQueryString({ force })}`,
    {
      method: "DELETE",
    }
  );
}

export async function adminToggleCompanyVerify(
  id: number | string,
  isVerified?: boolean
): Promise<CompanyResponse> {
  return requestJson<CompanyResponse>(`/api/v1/admin/companies/${id}/verify`, {
    method: "POST",
    body: JSON.stringify({ is_verified: isVerified }),
  });
}

export async function adminVerifyCompany(
  id: number | string,
  isVerified?: boolean
): Promise<CompanyResponse> {
  return adminToggleCompanyVerify(id, isVerified);
}

// --- Jobs ---
export async function adminGetJobs(
  params: Record<string, any> = {}
): Promise<PaginatedJobsResponse> {
  return requestJson<PaginatedJobsResponse>(
    `/api/v1/admin/jobs${toQueryString(params)}`
  );
}

export async function adminGetJob(id: number | string): Promise<ApiJob> {
  return requestJson<ApiJob>(`/api/v1/admin/jobs/${id}`);
}

export async function adminCreateJob(
  data: Record<string, any>
): Promise<ApiJob> {
  return requestJson<ApiJob>("/api/v1/admin/jobs", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function adminUpdateJob(
  id: number | string,
  data: Record<string, any>
): Promise<ApiJob> {
  return requestJson<ApiJob>(`/api/v1/admin/jobs/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function adminDeleteJob(
  id: number | string
): Promise<{ message: string }> {
  return requestJson<{ message: string }>(`/api/v1/admin/jobs/${id}`, {
    method: "DELETE",
  });
}

export async function adminSetJobStatus(
  id: number | string,
  status: string
): Promise<ApiJob> {
  return requestJson<ApiJob>(`/api/v1/admin/jobs/${id}/status`, {
    method: "PUT",
    body: JSON.stringify({ status }),
  });
}

// --- Offices ---
export async function adminGetOffices(
  params: Record<string, any> = {}
): Promise<{ items: (OfficeResponse & { company_name?: string })[]; total: number }> {
  return requestJson<{ items: (OfficeResponse & { company_name?: string })[]; total: number }>(
    `/api/v1/admin/offices${toQueryString(params)}`
  );
}

export async function adminGetOffice(
  id: number | string
): Promise<OfficeResponse> {
  return requestJson<OfficeResponse>(`/api/v1/admin/offices/${id}`);
}

export async function adminCreateOffice(
  data: Record<string, any>
): Promise<OfficeResponse> {
  return requestJson<OfficeResponse>("/api/v1/admin/offices", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function adminUpdateOffice(
  id: number | string,
  data: Record<string, any>
): Promise<OfficeResponse> {
  return requestJson<OfficeResponse>(`/api/v1/admin/offices/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function adminDeleteOffice(
  id: number | string,
  force: boolean = false
): Promise<{ message: string }> {
  return requestJson<{ message: string }>(
    `/api/v1/admin/offices/${id}${toQueryString({ force })}`,
    {
      method: "DELETE",
    }
  );
}

// --- Auth & Account ---
export async function adminChangePassword(
  currentPasswordOrData:
    | string
    | { current_password: string; new_password: string },
  newPassword?: string
): Promise<{ message: string }> {
  const payload =
    typeof currentPasswordOrData === "object"
      ? currentPasswordOrData
      : { current_password: currentPasswordOrData, new_password: newPassword };

  return requestJson<{ message: string }>("/api/v1/admin/auth/password", {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

// --- Verification & Candidates ---
export async function adminGetVerificationHub(): Promise<AdminVerificationResponse> {
  return requestJson<AdminVerificationResponse>("/api/v1/admin/verification");
}

export async function adminGetCandidates(
  params: Record<string, any> = {}
): Promise<PaginatedCandidatesResponse> {
  return requestJson<PaginatedCandidatesResponse>(
    `/api/v1/admin/candidates${toQueryString(params)}`
  );
}

export async function adminUpdateCandidateVerification(
  cin: string,
  data: Record<string, any>
): Promise<CandidateCompanyItem> {
  return requestJson<CandidateCompanyItem>(`/api/v1/admin/candidates/${cin}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function adminPromoteCandidate(
  cin: string
): Promise<{ message: string; company_id: number }> {
  return requestJson<{ message: string; company_id: number }>(
    `/api/v1/admin/candidates/${cin}/promote`,
    {
      method: "POST",
    }
  );
}

// --- Imports ---
export async function adminPreviewImport(
  fileOrFormData: File | FormData
): Promise<ImportPreviewResponse> {
  const csrf = getCsrfToken();
  const headers = new Headers();
  if (csrf) headers.set("x-csrf-token", csrf);

  let body: FormData;
  if (fileOrFormData instanceof FormData) {
    body = fileOrFormData;
  } else {
    body = new FormData();
    body.append("file", fileOrFormData);
  }

  const res = await fetch("/api/v1/admin/imports/preview", {
    method: "POST",
    headers,
    body,
  });

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(data?.detail || "Import preview failed");
  }
  return data as ImportPreviewResponse;
}

export async function adminConfirmImport(
  data: string | Record<string, any>
): Promise<ImportConfirmResponse> {
  const payload =
    typeof data === "string" ? { raw_accepted_json: data } : data;

  return requestJson<ImportConfirmResponse>("/api/v1/admin/imports/confirm", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function adminDownloadImportTemplate(): Promise<Blob> {
  const res = await fetch("/api/v1/admin/imports/template");
  if (!res.ok) {
    throw new Error("Failed to download template");
  }
  return res.blob();
}
