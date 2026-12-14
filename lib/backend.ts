import "server-only";

import { headers } from "next/headers";

/**
 * Calls the backend API (see auth.md, "Calling the API"). Server only: the
 * frontend key and tokens never reach the browser. Unwraps the response
 * envelope so callers get `data` or the error code; the backend's `message`
 * is never shown to people.
 */

export type BackendError = {
  ok: false;
  status: number;
  error: string;
} & Record<string, unknown>;
export type BackendResult<T> =
  | { ok: true; status: number; data: T }
  | BackendError;

type Options = {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  token?: string;
  /** Extra request headers, e.g. Idempotency-Key. */
  headers?: Record<string, string>;
  /** How long to wait for an answer. Calls that send email take longer (EMAIL_TIMEOUT_MS). */
  timeoutMs?: number;
  /**
   * Leave out the visitor's IP, user agent and request id. Required inside
   * "use cache" (no request there) and right for shared, public data.
   */
  anonymous?: boolean;
};

const TIMEOUT_MS = 10_000;
/** For calls the backend answers only after sending an email (login codes, order links, support, invites). */
export const EMAIL_TIMEOUT_MS = 30_000;

function baseUrl(): string {
  const url = process.env.BACKEND_API_URL;
  if (!url)
    throw new Error(
      "BACKEND_API_URL is not set, so the app can't reach the backend.",
    );
  return `${url.replace(/\/+$/, "")}/api/v1`;
}

/** The visitor's details, forwarded so the backend can rate-limit, audit and trace per person. */
async function forwarded(): Promise<Record<string, string>> {
  try {
    const incoming = await headers();
    return {
      "x-forwarded-for":
        incoming.get("x-forwarded-for")?.split(",")[0]?.trim() ??
        incoming.get("x-real-ip") ??
        "",
      "user-agent": incoming.get("user-agent") ?? "",
      // The backend generates one when it's missing (auth.md), so none is made up here.
      ...(incoming.get("x-request-id") ? { "x-request-id": incoming.get("x-request-id")! } : {}),
    };
  } catch {
    // Outside a request (shouldn't happen for auth calls).
    return {};
  }
}

export async function backend<T>(
  path: string,
  { method = "GET", body, token, headers: extra, anonymous = false, timeoutMs = TIMEOUT_MS }: Options = {},
): Promise<BackendResult<T>> {
  let res: Response;
  try {
    res = await fetch(`${baseUrl()}${path}`, {
      method,
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
      headers: {
        ...(body === undefined ? {} : { "content-type": "application/json" }),
        "x-frontend-key": process.env.BACKEND_API_KEY ?? "",
        ...(anonymous ? {} : await forwarded()),
        ...(token ? { authorization: `Bearer ${token}` } : {}),
        ...extra,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (error) {
    const timedOut =
      error instanceof Error &&
      (error.name === "TimeoutError" || error.name === "AbortError");
    console.error(`[backend] ${method} ${path} failed`, error);
    return {
      ok: false,
      status: 503,
      error: timedOut ? "timeout" : "service_unavailable",
    };
  }

  if (res.status === 204)
    return { ok: true, status: 204, data: undefined as T };
  const json = (await res.json().catch(() => null)) as
    | ({ data?: unknown; error?: string } & Record<string, unknown>)
    | null;
  if (res.ok) return { ok: true, status: res.status, data: json?.data as T };

  if (res.status === 403 && json?.error === "forbidden_client") {
    // A setup problem, not something the visitor can fix.
    console.error(
      "[backend] the backend refused the frontend key (BACKEND_API_KEY).",
    );
  }
  return {
    ...(json ?? {}),
    ok: false,
    status: res.status,
    error:
      json?.error ?? (res.status >= 500 ? "internal_error" : "unknown_error"),
  };
}

/** Infrastructure trouble: show "try again in a minute", never blame the visitor. */
export function isOutage(result: BackendError): boolean {
  return (
    result.status >= 500 ||
    [
      "service_unavailable",
      "internal_error",
      "timeout",
      "forbidden_client",
    ].includes(result.error)
  );
}

export { toMs } from "@/lib/backend-time";

/**
 * A raw call for files and downloads (multipart uploads, images, CSV):
 * the same headers as backend(), but the body goes as given and the
 * Response comes back untouched. null when the backend can't be reached.
 */
export async function backendRaw(
  path: string,
  { method = "GET", body, token }: { method?: "GET" | "POST"; body?: BodyInit; token?: string } = {},
): Promise<Response | null> {
  try {
    return await fetch(`${baseUrl()}${path}`, {
      method,
      cache: "no-store",
      signal: AbortSignal.timeout(30_000),
      headers: {
        "x-frontend-key": process.env.BACKEND_API_KEY ?? "",
        ...(await forwarded()),
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      },
      body,
    });
  } catch (error) {
    console.error(`[backend] ${method} ${path} failed`, error);
    return null;
  }
}

/**
 * A long-lived GET (server-sent events). Like backendRaw, but with no
 * timeout: it ends when the backend closes it or `signal` aborts (the
 * visitor left). null when the backend can't be reached.
 */
export async function backendStream(
  path: string,
  { token, signal, headers: extra }: { token: string; signal: AbortSignal; headers?: Record<string, string> },
): Promise<Response | null> {
  try {
    return await fetch(`${baseUrl()}${path}`, {
      cache: "no-store",
      signal,
      headers: {
        accept: "text/event-stream",
        "x-frontend-key": process.env.BACKEND_API_KEY ?? "",
        ...(await forwarded()),
        authorization: `Bearer ${token}`,
        ...extra,
      },
    });
  } catch (error) {
    if (!signal.aborted) console.error(`[backend] GET ${path} failed`, error);
    return null;
  }
}
