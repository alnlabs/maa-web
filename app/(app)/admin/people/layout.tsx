import { requireRouteAccess } from "@/lib/guard";

export default async function AdminPeopleLayout({ children }: { children: React.ReactNode }) {
  await requireRouteAccess("/admin/people");
  return children;
}
