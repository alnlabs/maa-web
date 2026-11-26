import Link from "next/link";
import { ShieldOff } from "lucide-react";
import { LABEL_DEFAULTS } from "@society/contract";
import { Button } from "@/components/ui/Button";
import { IconBadge } from "@/components/ui/Icon";
import { Page } from "@/components/layout/Page";

export function NoAccess({ homeHref = "/home" }: { homeHref?: string }) {
  return (
    <Page>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <IconBadge icon={ShieldOff} tone="warning" size={48} />
        <h1 className="page-title" style={{ margin: 0 }}>
          {LABEL_DEFAULTS.error_no_access}
        </h1>
      </div>
      <p className="page-lead" style={{ maxWidth: "36rem" }}>
        This screen needs a different role. If you think that is wrong, ask your society admin.
      </p>
      <Link href={homeHref}>
        <Button type="button">Go back</Button>
      </Link>
    </Page>
  );
}
