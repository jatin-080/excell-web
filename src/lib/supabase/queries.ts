import { getR2ConfigStatus } from "./config";
import { createServerPublicClient } from "./server";
import type {
  InstitutionRow,
  PyqPaperRow,
  StreamRow,
  StudyNoteRow,
  SubjectRow,
} from "./types";

export interface TaxonomyQueryResult<T> {
  configured: boolean;
  data: T[];
  errorMessage: string | null;
}

export async function fetchActiveInstitutions(): Promise<
  TaxonomyQueryResult<InstitutionRow>
> {
  const client = createServerPublicClient();
  if (!client.isConfigured) {
    return { configured: false, data: [], errorMessage: null };
  }

  const res = await client.select("institutions", {
    filters: { is_active: true },
    orderBy: { column: "name", ascending: true },
  });

  return {
    configured: res.configured,
    data: res.data ?? [],
    errorMessage: res.error?.message ?? null,
  };
}

export async function fetchApprovedStreams(): Promise<
  TaxonomyQueryResult<StreamRow>
> {
  const client = createServerPublicClient();
  if (!client.isConfigured) {
    return { configured: false, data: [], errorMessage: null };
  }

  const res = await client.select("streams", {
    filters: { is_active: true },
    orderBy: { column: "sort_order", ascending: true },
  });

  return {
    configured: res.configured,
    data: res.data ?? [],
    errorMessage: res.error?.message ?? null,
  };
}

export async function fetchApprovedSubjectsByStream(
  streamId: string
): Promise<TaxonomyQueryResult<SubjectRow>> {
  const client = createServerPublicClient();
  if (!client.isConfigured) {
    return { configured: false, data: [], errorMessage: null };
  }

  const res = await client.select("subjects", {
    filters: { stream_id: streamId, is_active: true },
    orderBy: { column: "semester", ascending: true },
  });

  return {
    configured: res.configured,
    data: res.data ?? [],
    errorMessage: res.error?.message ?? null,
  };
}

export async function fetchApprovedPyqsForSubject(
  subjectId: string
): Promise<TaxonomyQueryResult<PyqPaperRow>> {
  const client = createServerPublicClient();
  if (!client.isConfigured) {
    return { configured: false, data: [], errorMessage: null };
  }

  const res = await client.select("pyq_papers", {
    filters: {
      subject_id: subjectId,
      approval_status: "approved",
      is_published: true,
    },
    orderBy: { column: "academic_year", ascending: false },
  });

  return {
    configured: res.configured,
    data: res.data ?? [],
    errorMessage: res.error?.message ?? null,
  };
}

export async function fetchApprovedNotesForSubject(
  subjectId: string
): Promise<TaxonomyQueryResult<StudyNoteRow>> {
  const client = createServerPublicClient();
  if (!client.isConfigured) {
    return { configured: false, data: [], errorMessage: null };
  }

  const res = await client.select("study_notes", {
    filters: {
      subject_id: subjectId,
      approval_status: "approved",
      is_published: true,
    },
    orderBy: { column: "unit_label", ascending: true },
  });

  return {
    configured: res.configured,
    data: res.data ?? [],
    errorMessage: res.error?.message ?? null,
  };
}

/**
 * Resolves a public download URL across either Supabase Storage or Cloudflare R2
 * depending on the resource's `storage_provider`. Returns null if unconfigured.
 */
export function resolveResourcePublicUrl(resource: {
  storage_provider: "supabase" | "r2" | "inline_preview";
  storage_bucket: string | null;
  storage_key: string | null;
}): string | null {
  if (!resource.storage_key) return null;

  if (resource.storage_provider === "r2") {
    const r2 = getR2ConfigStatus();
    if (!r2.publicUrl) return null;
    const cleanKey = resource.storage_key.replace(/^\/+/, "");
    return `${r2.publicUrl}/${cleanKey}`;
  }

  if (resource.storage_provider === "supabase" && resource.storage_bucket) {
    const client = createServerPublicClient();
    return client.getPublicStorageUrl(
      resource.storage_bucket,
      resource.storage_key
    );
  }

  return null;
}
