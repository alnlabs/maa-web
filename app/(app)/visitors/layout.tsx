import { requireRouteAccess } from "@/lib/guard";

export default async function VisitorsLayout({ children }: { children: React.ReactNode }) {
  await requireRouteAccess("/visitors");
  return children;
}
