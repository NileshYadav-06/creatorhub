// All calls to our backend go through this file, so errors look the same
// everywhere in the app.

export class ApiError extends Error {
  constructor(status, code, message, fields) {
    super(message);
    this.status = status; // 0 means we never got an answer
    this.code = code;
    this.fields = fields || {}; // e.g. { username: "This username is taken" }
  }
}

async function sendRequest(method, path, body) {
  const options = { method };
  if (body instanceof FormData) {
    options.body = body; // a file. The browser sets the right header itself.
  } else if (body !== undefined) {
    options.headers = { "Content-Type": "application/json" };
    options.body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(`/api/v1${path}`, options);
  } catch {
    throw new ApiError(0, "NETWORK_ERROR", "We couldn't reach the server. Check your connection and try again.");
  }

  // 204 means "done, nothing to send back"
  if (response.status === 204) {
    return null;
  }

  // When Express is not running, Next.js answers with text instead of JSON
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    // Visitors have to log in first. Afterwards they come back to this page.
    if (data?.error?.code === "NOT_LOGGED_IN") {
      const next = window.location.pathname + window.location.search;
      window.location.assign(`/login?${new URLSearchParams({ next })}`);
    }
    throw new ApiError(
      response.status,
      data?.error?.code || "UNKNOWN_ERROR",
      data?.error?.message || "The server is not responding. Try again in a moment.",
      data?.error?.fields,
    );
  }
  return data;
}

export const api = {
  get: (path) => sendRequest("GET", path),
  post: (path, body) => sendRequest("POST", path, body),
  put: (path, body) => sendRequest("PUT", path, body),
  patch: (path, body) => sendRequest("PATCH", path, body),
  delete: (path, body) => sendRequest("DELETE", path, body),
};
