import { NoAccess } from "@/components/NoAccess";

export default async function NoAccessPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  const next = params.next && params.next.startsWith("/") ? params.next : "/home";
  return <NoAccess homeHref={next} />;
}
