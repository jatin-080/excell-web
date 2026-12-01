import type {
  PublicTableName,
  TableInsert,
  TableRow,
  TableUpdate,
} from "./types";

export interface SupabaseQueryError {
  message: string;
  status: number;
  code?: string;
}

export interface SupabaseResponse<T> {
  data: T | null;
  error: SupabaseQueryError | null;
  configured: boolean;
}

export interface SelectQueryOptions {
  columns?: string;
  filters?: Record<string, string | number | boolean>;
  orderBy?: { column: string; ascending?: boolean };
  limit?: number;
  accessToken?: string;
}

export interface SupabaseRestClient {
  readonly isConfigured: boolean;
  select<T extends PublicTableName>(
    table: T,
    options?: SelectQueryOptions
  ): Promise<SupabaseResponse<TableRow<T>[]>>;
  insert<T extends PublicTableName>(
    table: T,
    payload: TableInsert<T>,
    accessToken?: string
  ): Promise<SupabaseResponse<TableRow<T>>>;
  updateById<T extends PublicTableName>(
    table: T,
    id: string,
    payload: TableUpdate<T>,
    accessToken?: string
  ): Promise<SupabaseResponse<TableRow<T>>>;
  getPublicStorageUrl(bucket: string, objectPath: string): string | null;
}

interface RestClientCredentials {
  url: string | null;
  apiKey: string | null;
}

function unconfiguredResponse<T>(): SupabaseResponse<T> {
  return {
    data: null,
    error: null,
    configured: false,
  };
}

function buildRestHeaders(
  apiKey: string,
  accessToken?: string,
  prefer?: string
): HeadersInit {
  const headers: Record<string, string> = {
    apikey: apiKey,
    Authorization: `Bearer ${accessToken ?? apiKey}`,
    "Content-Type": "application/json",
  };
  if (prefer) {
    headers.Prefer = prefer;
  }
  return headers;
}

async function parseErrorResponse(res: Response): Promise<SupabaseQueryError> {
  try {
    const body = (await res.json()) as { message?: string; code?: string };
    return {
      message: body.message ?? res.statusText ?? "Supabase request failed",
      status: res.status,
      code: body.code,
    };
  } catch {
    return {
      message: res.statusText || "Supabase request failed",
      status: res.status,
    };
  }
}

export function createRestClient(
  credentials: RestClientCredentials
): SupabaseRestClient {
  const { url, apiKey } = credentials;
  const isConfigured = Boolean(url && apiKey);

  return {
    isConfigured,

    async select<T extends PublicTableName>(
      table: T,
      options: SelectQueryOptions = {}
    ): Promise<SupabaseResponse<TableRow<T>[]>> {
      if (!url || !apiKey) {
        return unconfiguredResponse();
      }

      const params = new URLSearchParams();
      params.set("select", options.columns ?? "*");

      if (options.filters) {
        for (const [key, value] of Object.entries(options.filters)) {
          params.set(key, `eq.${String(value)}`);
        }
      }

      if (options.orderBy) {
        params.set(
          "order",
          `${options.orderBy.column}.${
            options.orderBy.ascending === false ? "desc" : "asc"
          }`
        );
      }

      if (typeof options.limit === "number") {
        params.set("limit", String(options.limit));
      }

      try {
        const res = await fetch(`${url}/rest/v1/${table}?${params.toString()}`, {
          method: "GET",
          headers: buildRestHeaders(apiKey, options.accessToken),
          cache: "no-store",
        });

        if (!res.ok) {
          return {
            data: null,
            error: await parseErrorResponse(res),
            configured: true,
          };
        }

        const rows = (await res.json()) as TableRow<T>[];
        return { data: rows, error: null, configured: true };
      } catch (err) {
        return {
          data: null,
          error: {
            message: err instanceof Error ? err.message : "Network error",
            status: 0,
          },
          configured: true,
        };
      }
    },

    async insert<T extends PublicTableName>(
      table: T,
      payload: TableInsert<T>,
      accessToken?: string
    ): Promise<SupabaseResponse<TableRow<T>>> {
      if (!url || !apiKey) {
        return unconfiguredResponse();
      }

      try {
        const res = await fetch(`${url}/rest/v1/${table}`, {
          method: "POST",
          headers: buildRestHeaders(
            apiKey,
            accessToken,
            "return=representation"
          ),
          body: JSON.stringify(payload),
        });

        if (!res.ok) {
          return {
            data: null,
            error: await parseErrorResponse(res),
            configured: true,
          };
        }

        const rows = (await res.json()) as TableRow<T>[];
        return { data: rows[0] ?? null, error: null, configured: true };
      } catch (err) {
        return {
          data: null,
          error: {
            message: err instanceof Error ? err.message : "Network error",
            status: 0,
          },
          configured: true,
        };
      }
    },

    async updateById<T extends PublicTableName>(
      table: T,
      id: string,
      payload: TableUpdate<T>,
      accessToken?: string
    ): Promise<SupabaseResponse<TableRow<T>>> {
      if (!url || !apiKey) {
        return unconfiguredResponse();
      }

      const params = new URLSearchParams({ id: `eq.${id}` });

      try {
        const res = await fetch(`${url}/rest/v1/${table}?${params.toString()}`, {
          method: "PATCH",
          headers: buildRestHeaders(
            apiKey,
            accessToken,
            "return=representation"
          ),
          body: JSON.stringify(payload),
        });

        if (!res.ok) {
          return {
            data: null,
            error: await parseErrorResponse(res),
            configured: true,
          };
        }

        const rows = (await res.json()) as TableRow<T>[];
        return { data: rows[0] ?? null, error: null, configured: true };
      } catch (err) {
        return {
          data: null,
          error: {
            message: err instanceof Error ? err.message : "Network error",
            status: 0,
          },
          configured: true,
        };
      }
    },

    getPublicStorageUrl(bucket: string, objectPath: string): string | null {
      if (!url) return null;
      const cleanPath = objectPath.replace(/^\/+/, "");
      return `${url}/storage/v1/object/public/${encodeURIComponent(
        bucket
      )}/${cleanPath}`;
    },
  };
}
