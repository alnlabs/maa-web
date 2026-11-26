export type InviteStatus = "none" | "pending" | "used" | "expired";

export type FlatStatusRow = {
  id: string;
  number: string;
  floor: number | null;
  block: string | null;
  invite_status?: InviteStatus;
  invite_role?: string | null;
  invite_expires_at?: string | null;
  invite_created_at?: string | null;
  members_count?: number;
};

export type FlatStatusFilter = "all" | "none" | "pending" | "joined" | "expired";

export function flatBucket(flat: FlatStatusRow): Exclude<FlatStatusFilter, "all"> {
  if ((flat.members_count ?? 0) > 0) return "joined";
  if (flat.invite_status === "pending") return "pending";
  if (flat.invite_status === "expired") return "expired";
  return "none";
}

export function flatStatusLabel(flat: FlatStatusRow) {
  switch (flatBucket(flat)) {
    case "joined": {
      const n = flat.members_count ?? 0;
      return n === 1 ? "Joined" : `Joined (${n})`;
    }
    case "pending":
      return "Invite pending";
    case "expired":
      return "Invite expired";
    default:
      return "Not invited";
  }
}

export function flatStatusTone(flat: FlatStatusRow): { color: string; bg: string } {
  switch (flatBucket(flat)) {
    case "joined":
      return { color: "var(--brand-strong)", bg: "rgba(5, 150, 105, 0.12)" };
    case "pending":
      return { color: "#b45309", bg: "rgba(245, 158, 11, 0.14)" };
    case "expired":
      return { color: "var(--danger, #b91c1c)", bg: "rgba(185, 28, 28, 0.1)" };
    default:
      return { color: "var(--ink-muted)", bg: "rgba(15, 23, 42, 0.05)" };
  }
}

export function summarizeFlats(flats: FlatStatusRow[]) {
  const summary = { all: flats.length, none: 0, pending: 0, joined: 0, expired: 0 };
  for (const flat of flats) summary[flatBucket(flat)] += 1;
  return summary;
}
