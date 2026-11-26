import { requireRouteAccess } from "@/lib/guard";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireRouteAccess("/admin");
  return children;
}
