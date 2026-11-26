/** Brand layers for MAA SaaS (India). */

export const COMPANY = {
  name: "ALN Labs",
  credit: "Developed by ALN Labs",
} as const;

export const PRODUCT = {
  short: "MAA",
  full: "My Apartment Association",
  tagline: "Run your society — visitors, requests, notices, and dues.",
} as const;

/** In-app chrome uses the tenant/society name, not MAA. */
export function societyTitle(name: string | null | undefined) {
  return name?.trim() || "Your society";
}

export function poweredByLine() {
  return `Powered by ${PRODUCT.short} · ${COMPANY.name}`;
}
