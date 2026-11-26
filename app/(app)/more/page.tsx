import { redirect } from "next/navigation";

/** Legacy route — More menu removed from nav. */
export default function MorePage() {
  redirect("/home");
}
