export type VisitorStatus =
  | "scheduled"
  | "pending"
  | "approved"
  | "denied"
  | "inside"
  | "left"
  | "cancelled"
  | "expired";

export type VisitorRow = {
  id: string;
  tenant_id: string;
  flat_id: string;
  flat_number?: string | null;
  name: string;
  phone?: string | null;
  purpose?: string | null;
  status: VisitorStatus;
  expected_at?: string | null;
  pass_expires_at?: string | null;
  pass_code?: string | null;
  checked_in_at?: string | null;
  checked_out_at?: string | null;
  version: number;
  created_at: string;
};

export function visitorStatusLabel(status: VisitorStatus): string {
  switch (status) {
    case "scheduled":
      return "Expecting";
    case "pending":
      return "Waiting approval";
    case "approved":
      return "Approved";
    case "denied":
      return "Denied";
    case "inside":
      return "Inside";
    case "left":
      return "Left";
    case "cancelled":
      return "Cancelled";
    case "expired":
      return "Expired";
    default:
      return status;
  }
}
