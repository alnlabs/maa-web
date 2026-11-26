import { requireRouteAccess } from "@/lib/guard";

export default async function GateLayout({ children }: { children: React.ReactNode }) {
  await requireRouteAccess("/gate");
  return children;
}
