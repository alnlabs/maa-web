/** Format integer paise as INR for display. Never use floats for money math. */
export function formatPaise(paise: number | null | undefined): string {
  const value = typeof paise === "number" && Number.isFinite(paise) ? paise : 0;
  const rupees = value / 100;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(rupees);
}

/** Parse a rupee string/number into paise. Returns null if invalid. */
export function parseRupeesToPaise(input: string): number | null {
  const cleaned = input.replace(/,/g, "").trim();
  if (!cleaned) return null;
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const [whole, frac = ""] = cleaned.split(".");
  const paise = Number(whole) * 100 + Number((frac + "00").slice(0, 2));
  if (!Number.isFinite(paise) || paise <= 0) return null;
  return paise;
}
