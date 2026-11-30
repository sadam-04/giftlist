function getCookie(name: string) {
  const match = document.cookie.match(new RegExp(`(^| )${name}=([^;]+)`));
  return match ? decodeURIComponent(match[2]) : null;
}

export async function apiFetch(path: string, options: RequestInit = {}) {
  const method = (options.method || "GET").toUpperCase();

  const headers = new Headers(options.headers);
  if (!headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  if (!["GET", "HEAD", "OPTIONS"].includes(method)) {
    const csrfToken = getCookie("csrftoken");
    if (csrfToken !== null) headers.set("X-CSRFToken", csrfToken);
  }

  const response = await fetch(path, {
    ...options,
    method,
    headers,
    credentials: "include",
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.detail || `Request failed: ${response.status}`);
  }

  // 204 No Content (e.g. after DELETE) has no body to parse
  if (response.status === 204) return null;

  return response.json();
}

export async function getCsrf() {
  try {
    const data = await apiFetch("/api/csrf/");
    console.log("csrf:", data);
  } catch (err) {
    console.error(err);
  }
};

export async function login(user: string, pass: string) {
  try {
    const data = await apiFetch("/api/login/", {
      method: "POST",
      body: JSON.stringify({
        username: user,
        password: pass,
      }),
    });
    console.log("login:", data);
    return true;
  } catch (err) {
    console.error(err);
    return false;
  }

};

export async function logout() {
  try {
    const data = await apiFetch("/api/logout/", { method: "POST" });
    console.log("logout:", data);
  } catch (err) {
    console.error(err);
  }
};

export async function me() {
  try {
    const data = await apiFetch("/api/me/");
    console.log("me:", data);
  } catch (err) {
    console.error(err);
  }
};