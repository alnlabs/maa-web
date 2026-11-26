import { requireRouteAccess } from "@/lib/guard";

export default async function WorkLayout({ children }: { children: React.ReactNode }) {
  await requireRouteAccess("/work");
  return children;
}
