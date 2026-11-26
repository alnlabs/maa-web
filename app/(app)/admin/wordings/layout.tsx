import { requireRouteAccess } from "@/lib/guard";

export default async function AdminWordingsLayout({ children }: { children: React.ReactNode }) {
  await requireRouteAccess("/admin");
  return children;
}
