export const API_BASE_URL = "http:" + String.fromCharCode(47, 47) + "localhost:8000";

export async function apiFetch(url, options = {}) {
  const token =
    localStorage.getItem("cloudpilot-token") ||
    sessionStorage.getItem("cloudpilot-token");

  const headers = new Headers(options.headers || {});

  if (token) {
    headers.set("Authorization", "Bearer " + token);
  }

  const response = await fetch(url, {
    ...options,
    headers: headers,
  });

  if (response.status === 401) {
    localStorage.removeItem("cloudpilot-token");
    sessionStorage.removeItem("cloudpilot-token");

    if (window.location.pathname !== "/login") {
      window.location.assign("/login");
    }
  }

  return response;
}
