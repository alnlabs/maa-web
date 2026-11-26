import { requireRouteAccess } from "@/lib/guard";

export default async function AdminDataLayout({ children }: { children: React.ReactNode }) {
  await requireRouteAccess("/admin");
  return children;
}
