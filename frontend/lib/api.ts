/**
 * Safe JSON parser for API responses.
 * Prevents "Unexpected token 'I', 'Internal S'... is not valid JSON" errors
 * by reading response text first and gracefully extracting error messages from
 * non-JSON 500, 502, 504, or network timeout responses.
 */
export async function safeFetchJson<T = any>(response: Response): Promise<T> {
  const text = await response.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }

  if (!response.ok) {
    const errorMsg =
      data?.detail ||
      data?.message ||
      (response.status === 500
        ? "Server encountered an internal error. Please try again or check the server status."
        : response.status === 504 || response.status === 502
        ? "Server is currently loading or unreachable. Please wait a moment and try again."
        : text && text.length < 160 && !text.includes("<html")
        ? text
        : `Request failed with status code ${response.status}`);
    throw new Error(errorMsg);
  }

  return (data !== null ? data : {}) as T;
}
