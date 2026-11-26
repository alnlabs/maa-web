"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/ui/Button";

export function PrintButton({ label = "Print / Save PDF" }: { label?: string }) {
  return (
    <Button type="button" variant="secondary" icon={Printer} onClick={() => window.print()}>
      {label}
    </Button>
  );
}
