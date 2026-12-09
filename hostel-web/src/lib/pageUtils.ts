/** Generate compact pagination numbers with ellipses for long page lists. */
export const getPageNumbers = (current: number, total: number): (number | "...")[] => {
  const SIBLINGS = 1;
  const totalNumbers = SIBLINGS * 2 + 5;

  if (total <= totalNumbers) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }

  const leftIndex = Math.max(current - SIBLINGS, 1);
  const rightIndex = Math.min(current + SIBLINGS, total);
  const showLeftEllipsis = leftIndex > 2;
  const showRightEllipsis = rightIndex < total - 1;
  const pages: (number | "...")[] = [1];

  if (showLeftEllipsis) pages.push("...");
  for (let p = Math.max(leftIndex, 2); p <= Math.min(rightIndex, total - 1); p++) {
    pages.push(p);
  }
  if (showRightEllipsis) pages.push("...");
  if (total > 1) pages.push(total);

  return pages;
};

/** Unwrap entity returned directly or inside `{ data }` / `{ data: { data } }` envelopes. */
export const unwrapEntity = <T extends { id?: unknown }>(res: any): T | undefined => {
  if (res && res.id != null) return res as T;
  if (res?.data && res.data.id != null) return res.data as T;
  if (res?.data?.data && res.data.data.id != null) return res.data.data as T;
  return undefined;
};

/** Extract human-readable error message from Spring Boot / Axios error responses. */
export const extractApiError = (e: any, fallback: string): string => {
  const data = e?.response?.data;
  if (!data) return fallback;
  if (typeof data.message === "string" && data.message.trim()) return data.message;
  if (Array.isArray(data.errors) && data.errors.length) {
    return data.errors
      .map((x: any) => (typeof x === "string" ? x : x.defaultMessage || x.message))
      .filter(Boolean)
      .join(", ");
  }
  if (typeof data.error === "string" && data.error.trim()) return data.error;
  return fallback;
};