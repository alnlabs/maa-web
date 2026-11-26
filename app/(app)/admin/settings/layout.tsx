import { requireRouteAccess } from "@/lib/guard";

export default async function AdminSettingsLayout({ children }: { children: React.ReactNode }) {
  await requireRouteAccess("/admin/settings");
  return children;
}
