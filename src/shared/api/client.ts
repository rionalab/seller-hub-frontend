export async function apiRequest<T>(
  path: string,
  method = "GET",
  body?: unknown,
  signal?: AbortSignal,
): Promise<T> {
  const response = await fetch("/api/v1/" + path, {
    method,
    signal,
    headers: { "Content-Type": "application/json", "X-Seller-Request": "1" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok) {
    if (response.status === 401 && !path.startsWith("invitations/"))
      window.dispatchEvent(new Event("seller-session-expired"));
    throw new Error(result.message || "Permintaan gagal.");
  }
  return result.data;
}
