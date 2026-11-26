import { requireRouteAccess } from "@/lib/guard";

export default async function RequestsLayout({ children }: { children: React.ReactNode }) {
  await requireRouteAccess("/requests");
  return children;
}
