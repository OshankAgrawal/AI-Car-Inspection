// =========================================================
// SERVER CONNECTION — every call to the backend (server/main.py) goes through api().
// The login session (token, business, user) is kept in localStorage.
// =========================================================
const KEY = "robotronix-session";

export const getSession = () => {
  try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; }
};
export const setSession = (s) => {
  try { s ? localStorage.setItem(KEY, JSON.stringify(s)) : localStorage.removeItem(KEY); } catch { /* blocked */ }
};

export async function api(path, { method = "GET", body } = {}) {
  const session = getSession();
  const headers = session?.token ? { Authorization: "Bearer " + session.token } : {};
  if (body && !(body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(body);
  }
  const res = await fetch(path, { method, headers, body });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && session) { setSession(null); window.location.href = window.location.pathname.startsWith("/m") ? "/m" : "/explore"; }
  if (!res.ok) throw new Error(data.detail || "Server error — is the backend running?");
  return data;
}

// Uploaded videos / photos / AI frames
export const mediaUrl = (name) => `/api/media/${name}?token=${getSession()?.token}`;
