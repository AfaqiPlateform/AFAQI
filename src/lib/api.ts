import { latestThresholds } from "./orientation";
// ─── Backend API client for AFAQI ──────────────────────────────────────────
// Fetches schools, programs and thresholds from the FastAPI backend.
// No static fallback — the database is the single source of truth.

import axios, { AxiosError } from "axios";
import type { School } from "../types/school";
import { supabase } from "./supabase";

// ─── Config ──────────────────────────────────────────────────────────────────

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10_000,
  headers: { "Content-Type": "application/json" },
});

// ─── Request interceptor — attach Supabase JWT ───────────────────────────────

api.interceptors.request.use(async (config) => {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (session?.access_token) {
    config.headers.Authorization = `Bearer ${session.access_token}`;
  }
  return config;
});

// ─── Response interceptor — centralised error handling ───────────────────────

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (!error.response) {
      // Network / timeout — backend unreachable
      console.error("[API] Network error — backend unreachable");
      return Promise.reject(
        new Error("Le serveur est inaccessible. Vérifiez votre connexion."),
      );
    }

    const { status } = error.response;

    if (status === 401) {
      console.warn("[API] 401 — session expirée ou token invalide");
      return Promise.reject(new Error("Session expirée. Reconnectez-vous."));
    }

    if (status >= 500) {
      console.error("[API] Erreur serveur (%d)", status);
      return Promise.reject(
        new Error("Erreur serveur. Réessayez dans quelques instants."),
      );
    }

    // 4xx autres (400, 404, 422…) — on laisse remonter tel quel
    // pour que les appelants gèrent leur cas spécifique
    return Promise.reject(error);
  },
);

// ─── Backend response types (match FastAPI schemas) ──────────────────────────

export interface BackendSchool {
  id: number;
  name: string | null;
  city: string | null;
  type: string | null;
  domaine: string | null;
  is_public: string | null;
  access: string | null;
  admission_mode: string | null;
  website: string | null;
  email: string | null;
  phone: string | null;
  founded: number | null;
  latitude: number | null;
  longitude: number | null;
  description: string | null;
  logo_url: string | null;
}

export interface BackendProgram {
  id: number;
  school_id: number | null;
  school_name: string | null;
  program_name: string | null;
  diploma: string | null;
  duration_years: number | null;
}

export interface BackendThreshold {
  id: number;
  school_id: number | null;
  school_name: string | null;
  bac_type: string | null;
  year: number | null;
  threshold: number | null;
  admission_mode: string | null;
}

export interface BackendSchoolDetail extends BackendSchool {
  programs: BackendProgram[];
  thresholds: BackendThreshold[];
}

// ─── Mapper: Backend → Frontend School shape ─────────────────────────────────

function mapBackendToFrontend(school: BackendSchoolDetail): School {
  // Build seuilEntree from thresholds
  let seuilEntree: number | "NA" | { [bacType: string]: number } = "NA";
  if (school.thresholds && school.thresholds.length > 0) {
    const byBac: Record<string, number> = {};
    const rows = latestThresholds(school.thresholds);
    for (const row of rows) {
      if (
        row.bac_type &&
        row.threshold != null &&
        rows.filter((t) => t.bac_type === row.bac_type).length === 1
      )
        byBac[row.bac_type] = row.threshold;
    }
    if (Object.keys(byBac).length) seuilEntree = byBac;
  }

  // Build bacTypes from thresholds
  const bacTypes = school.thresholds
    ? [
        ...new Set(
          school.thresholds.map((t) => t.bac_type).filter(Boolean) as string[],
        ),
      ]
    : [];

  // Build programs list
  const programs = school.programs
    ? school.programs.map((p) => p.program_name || "").filter(Boolean)
    : [];

  // Build specialties from domaine or programs
  const specialties = programs.slice(0, 5);

  // Determine admissionType
  let admissionType: School["admissionType"] = "Direct";
  if (school.admission_mode) {
    const mode = school.admission_mode.toLowerCase();
    if (mode.includes("selection") && mode.includes("concours")) {
      admissionType = "Combined";
    } else if (mode.includes("concours")) {
      admissionType = "Concours";
    } else if (
      mode.includes("preselection") ||
      mode.includes("présélection") ||
      mode.includes("selection")
    ) {
      admissionType = "Preselection";
    }
  }

  return {
    id: school.id,
    name: school.name || "Unknown",
    type: school.type || "Autre",
    city: school.city || "Inconnu",
    coordinates: school.latitude != null && school.longitude != null ? [school.latitude,school.longitude] : null,
    students: 0, // Not available from backend yet
    phone: school.phone || "",
    email: school.email || "",
    website: school.website || "",
    founded: school.founded ?? 0,
    specialties,
    filiere: school.domaine || "Autre",
    bacTypes,
    seuilEntree,
    description: school.description || "",
    programs,
    facilities: [],
    image: school.logo_url || "",
    successRate: "NA",
    averageSalary: "NA",
    partnerships: [],
    researchAreas: [],
    isPublic:
      school.is_public != null &&
      ["oui", "public", "yes", "true", "1"].includes(
        school.is_public.toLowerCase(),
      ),
    requiresConcours:
      admissionType === "Concours" || admissionType === "Combined",
    admissionType,
  };
}

// ─── API functions ───────────────────────────────────────────────────────────

export interface SchoolFilters {
  city?: string;
  domaine?: string;
  type?: string;
  access?: string;
  is_public?: string;
  admission_mode?: string;
  bac_type?: string;
  min_threshold?: number;
  year?: number;
}

/**
 * Fetch all schools from the backend, with optional filters.
 * Throws on failure — callers must handle the error.
 */
export async function fetchSchools(filters?: SchoolFilters): Promise<School[]> {
  const params = new URLSearchParams();
  if (filters) {
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        params.append(key, String(value));
      }
    });
  }

  const { data: schools } = await api.get<BackendSchool[]>("/schools", {
    params,
  });

  // Fetch details (programs + thresholds) for each school in parallel
  const detailPromises = schools.map((s: BackendSchool) =>
    api
      .get<BackendSchoolDetail>(`/schools/${s.id}`)
      .then((r: { data: BackendSchoolDetail }) => r.data),
  );
  const details = await Promise.all(detailPromises);

  return details.map(mapBackendToFrontend);
}

/**
 * Fetch a single school by ID from the backend.
 * Returns null for 404, throws on other errors.
 */
export async function fetchSchoolById(
  schoolId: number,
): Promise<School | null> {
  try {
    const { data } = await api.get<BackendSchoolDetail>(`/schools/${schoolId}`);
    return mapBackendToFrontend(data);
  } catch (error: any) {
    if (error?.response?.status === 404) return null;
    throw error;
  }
}

/**
 * Health check — returns true if the backend is reachable.
 */
export async function checkBackendHealth(): Promise<boolean> {
  try {
    const { data } = await api.get<{ status: string }>("/health");
    return data.status === "ok";
  } catch {
    return false;
  }
}

// ─── Export the API base URL for debugging ───────────────────────────────────
export { API_BASE_URL };

export const catalogEnabled =
  Boolean(import.meta.env.VITE_API_BASE_URL) || import.meta.env.DEV;
export async function summaries(signal: AbortSignal) {
  const { data } = await axios.get<BackendSchool[]>(API_BASE_URL + "/schools", {
    signal,
    timeout: 10000,
  });
  if (!Array.isArray(data)) throw new Error("Catalogue illisible");
  return data;
}
export async function schoolDetails(id: number, signal: AbortSignal) {
  const { data } = await axios.get<BackendSchoolDetail>(
    API_BASE_URL + "/schools/" + id,
    { signal, timeout: 10000 },
  );
  if (
    data.id !== id ||
    !Array.isArray(data.programs) ||
    !Array.isArray(data.thresholds)
  )
    throw new Error("Fiche illisible");
  return data;
}
