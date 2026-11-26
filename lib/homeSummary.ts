export type PendingVisitor = {
  id: string;
  name: string;
  phone?: string | null;
  purpose?: string | null;
  flat_id: string;
  flat_number?: string | null;
  created_at: string;
};

export type HomeRecentItem = {
  kind: "visitor" | "request" | "notice" | string;
  id: string;
  title: string;
  detail?: string;
  at: string;
};

export type HomeSummary = {
  pending_visitors: PendingVisitor[];
  pending_visitor_count: number;
  unpaid_dues_paise: number;
  unread_notices: number;
  open_requests: number;
  recent: HomeRecentItem[];
};
