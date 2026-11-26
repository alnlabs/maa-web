import { requireRouteAccess } from "@/lib/guard";

export default async function AdminDuesLayout({ children }: { children: React.ReactNode }) {
  await requireRouteAccess("/admin/dues");
  return children;
}
