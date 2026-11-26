import { requireRouteAccess } from "@/lib/guard";

export default async function NoticesLayout({ children }: { children: React.ReactNode }) {
  await requireRouteAccess("/notices");
  return children;
}
