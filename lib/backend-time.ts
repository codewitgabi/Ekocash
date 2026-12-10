/** ISO 8601 from the backend → milliseconds. Shared by server and browser code. */
export const toMs = (iso: string | null | undefined): number | null => (iso ? Date.parse(iso) : null)
