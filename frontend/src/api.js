const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

export function getApiBaseUrl() {
  return API_BASE_URL;
}

function getFrontendLogger() {
  // Set by the UI in dev/testing to render request/response logs on screen.
  if (typeof window === "undefined") return null;
  return window.__CHECKMYBILL_LOGGER__ || null;
}

function logFrontend(level, message, meta) {
  const logger = getFrontendLogger();
  if (!logger) return;
  try {
    logger({
      ts: Date.now(),
      level,
      message,
      meta: meta ?? null,
    });
  } catch {
    // Never break the app due to logging.
  }
}

function summarizeApiDataForLog(data) {
  try {
    if (data == null) return data;
    if (typeof data !== "object") return String(data).slice(0, 250);

    if (data.parsed) {
      return {
        bill_id: data.bill_id ?? null,
        parsed: {
          hospital: data.parsed.hospital ?? null,
          doctor: data.parsed.doctor ?? null,
          total_amount: data.parsed.total_amount ?? null,
          date: data.parsed.date ?? null,
          items_count: Array.isArray(data.parsed.items) ? data.parsed.items.length : 0,
        },
        fraud_flags_count: Array.isArray(data.fraud_flags) ? data.fraud_flags.length : 0,
      };
    }

    if (data.results && Array.isArray(data.results)) {
      const first = data.results[0] || {};
      return {
        results_count: data.results.length,
        first_result_keys: Object.keys(first).slice(0, 8),
      };
    }

    if (data.letter) {
      return { letter_len: String(data.letter).length };
    }

    if (Array.isArray(data)) {
      return { array_len: data.length, first_type: typeof data[0] };
    }

    const keys = Object.keys(data);
    return { object_keys: keys.slice(0, 10) };
  } catch {
    return { unloggable: true };
  }
}

function summarizeRequestBodyForLog(body) {
  try {
    if (!body) return null;
    if (body instanceof FormData) {
      const f = body.get("file");
      if (!f) return { body: "FormData(without file)" };
      return {
        body: "FormData(file)",
        file_name: f.name ?? null,
        file_size: f.size ?? null,
        file_type: f.type ?? null,
      };
    }
    if (typeof body === "string") return { body: body.slice(0, 200) };
    if (typeof body === "object") return { body_keys: Object.keys(body).slice(0, 10) };
    return { body: String(body).slice(0, 200) };
  } catch {
    return { body: "unavailable" };
  }
}

export async function apiFetch(path, { token, method = "GET", body, headers = {}, profileId } = {}) {
  const startedAt = typeof performance !== "undefined" ? performance.now() : Date.now();
  const res = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(profileId ? { "X-Profile-Id": String(profileId) } : {}),
      ...headers,
    },
    body,
  });

  // Try to parse JSON, but keep a readable error if response isn't JSON.
  const text = await res.text();
  let data;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }

  const durationMs = Math.max(0, Math.round((typeof performance !== "undefined" ? performance.now() : Date.now()) - startedAt));
  const reqLogMeta = {
    path,
    method,
    token_present: !!token,
    profile_id: profileId ?? null,
    body: summarizeRequestBodyForLog(body),
    durationMs,
  };

  logFrontend("info", "api_request", {
    ...reqLogMeta,
    data: summarizeApiDataForLog(data),
  });

  if (!res.ok) {
    if (res.status === 504) {
      const err = new Error(
        "Gateway timeout: the server is taking too long. Please try again (or retry after a few moments)."
      );
      logFrontend("error", "api_error", { ...reqLogMeta, status: res.status, error: err.message });
      throw err;
    }
    if (res.status === 502) {
      const err = new Error("Bad gateway: the backend is temporarily unreachable. Please try again.");
      logFrontend("error", "api_error", { ...reqLogMeta, status: res.status, error: err.message });
      throw err;
    }

    const msg = typeof data === "string" ? data : JSON.stringify(data);
    const err = new Error(`HTTP ${res.status} ${res.statusText}: ${msg}`);
    logFrontend("error", "api_error", { ...reqLogMeta, status: res.status, error: err.message });
    throw err;
  }

  return data;
}

