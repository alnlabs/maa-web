import { requireRouteAccess } from "@/lib/guard";

export default async function DuesLayout({ children }: { children: React.ReactNode }) {
  await requireRouteAccess("/dues");
  return children;
}
