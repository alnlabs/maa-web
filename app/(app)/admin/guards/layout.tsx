import { requireRouteAccess } from "@/lib/guard";

export default async function AdminGuardsLayout({ children }: { children: React.ReactNode }) {
  await requireRouteAccess("/admin");
  return children;
}
