import { requireRouteAccess } from "@/lib/guard";

export default async function DuesReceiptLayout({ children }: { children: React.ReactNode }) {
  await requireRouteAccess("/dues");
  return children;
}
