/** Absolute join URL with invite code (idea 6 — share link, not a code sheet). */
export function inviteJoinPath(code: string) {
  return `/join?code=${encodeURIComponent(code.trim().toUpperCase())}`;
}

export function inviteJoinUrl(code: string, origin?: string) {
  const base =
    origin ||
    (typeof window !== "undefined" ? window.location.origin : "") ||
    "";
  return `${base}${inviteJoinPath(code)}`;
}

export function inviteWhatsAppUrl(flatNumber: string, code: string, origin?: string) {
  const link = inviteJoinUrl(code, origin);
  const text = encodeURIComponent(
    `Join our society on MAA.\nFlat: ${flatNumber}\nOpen this link (sign in, then join):\n${link}`,
  );
  return `https://wa.me/?text=${text}`;
}
