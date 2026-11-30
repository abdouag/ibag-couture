/**
 * Appels API authentifies pour l'administration (cote navigateur).
 */
export const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

export class AdminApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function adminFetch<T = unknown>(path: string, options: RequestInit = {}): Promise<T> {
  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });
  let json: { success?: boolean; message?: string; errors?: { msg: string }[]; data?: T } & Record<string, unknown> = {};
  try {
    json = await res.json();
  } catch {
    // reponse vide
  }
  if (!res.ok || json.success === false) {
    const message = json.message || json.errors?.[0]?.msg || `Erreur ${res.status}`;
    throw new AdminApiError(message, res.status);
  }
  return json as T;
}

export const adminGet = <T>(path: string) => adminFetch<T>(path);
export const adminPost = <T>(path: string, body: unknown) => adminFetch<T>(path, { method: "POST", body: JSON.stringify(body) });
export const adminPut = <T>(path: string, body: unknown) => adminFetch<T>(path, { method: "PUT", body: JSON.stringify(body) });
export const adminPatch = <T>(path: string, body: unknown) => adminFetch<T>(path, { method: "PATCH", body: JSON.stringify(body) });
export const adminDelete = <T>(path: string) => adminFetch<T>(path, { method: "DELETE" });

export const formatFcfa = (value: number | null | undefined) =>
  value == null ? "—" : `${Math.round(value).toLocaleString("fr-FR")} FCFA`;
