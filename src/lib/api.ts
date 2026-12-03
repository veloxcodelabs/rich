export type ApiResponse<T> = {
  ok: boolean;
  status: number;
  data: T | null;
};

export async function postJson<T>(url: string, body: unknown): Promise<ApiResponse<T>> {
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const text = await response.text();
    if (!text) return { ok: response.ok, status: response.status, data: null };
    try {
      return { ok: response.ok, status: response.status, data: JSON.parse(text) as T };
    } catch (error) {
      console.error(`Response from ${url} was not JSON`, error);
      return { ok: false, status: response.status, data: null };
    }
  } catch (error) {
    console.error(`Request to ${url} failed`, error);
    return { ok: false, status: 0, data: null };
  }
}
