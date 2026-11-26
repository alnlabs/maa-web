"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Download, FileUp, Upload } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { IconBadge } from "@/components/ui/Icon";
import { FLATS_CSV_TEMPLATE, FLATS_CSV_TEMPLATE_URL, parseFlatsCsv } from "@/lib/csv";
import { mapRpcError, errorMessage } from "@/lib/errors";
import { createClient } from "@/lib/supabase/client";

export function ImportFlatsPanel({ tenantId }: { tenantId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [errors, setErrors] = useState<{ row: number; message: string }[]>([]);
  const [previewCount, setPreviewCount] = useState<number | null>(null);
  const [rows, setRows] = useState<Record<string, string>[]>([]);

  async function downloadTemplate() {
    try {
      const res = await fetch(FLATS_CSV_TEMPLATE_URL);
      const text = res.ok ? await res.text() : FLATS_CSV_TEMPLATE;
      const blob = new Blob([text], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "maa-flats-template.csv";
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      const blob = new Blob([FLATS_CSV_TEMPLATE], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "maa-flats-template.csv";
      a.click();
      URL.revokeObjectURL(url);
    }
  }

  async function onFile(file: File | null) {
    setMessage(null);
    setErrors([]);
    setPreviewCount(null);
    setRows([]);
    if (!file) return;

    const text = await file.text();
    const parsed = parseFlatsCsv(text);
    if (parsed.parseErrors.length) {
      setErrors(parsed.parseErrors.map((message, idx) => ({ row: idx + 1, message })));
      return;
    }
    setRows(parsed.rows);
    setPreviewCount(parsed.rows.length);
    setMessage(`${parsed.rows.length} rows ready. Validate, then commit.`);
  }

  async function run(commit: boolean) {
    if (!rows.length) {
      setMessage("Choose a CSV file first.");
      return;
    }
    setBusy(true);
    setMessage(null);
    setErrors([]);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.rpc("import_flats_v1", {
        p_tenant_id: tenantId,
        p_rows: rows,
        p_commit: commit,
      });
      if (error) throw error;

      const result = data as {
        ok?: boolean;
        errors?: { row: number; message: string }[];
        created?: number;
        would_create?: number;
      };

      if (!result?.ok) {
        setErrors(result?.errors || []);
        setMessage("Fix the row errors, then try again. Nothing was saved.");
        return;
      }

      if (!commit) {
        setMessage(`Validation passed for ${result.would_create ?? rows.length} flats. Commit to save.`);
        return;
      }

      setMessage(`Imported ${result.created ?? 0} flats.`);
      setRows([]);
      setPreviewCount(null);
      router.refresh();
    } catch (err) {
      const appError = mapRpcError(err);
      setMessage(errorMessage(appError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card style={{ padding: 16 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
        <IconBadge icon={Upload} size={36} />
        <h2 style={{ margin: 0, fontSize: 17 }}>Import flats</h2>
      </div>
      <p style={{ margin: "0 0 12px", color: "var(--ink-muted)", fontSize: 13, lineHeight: 1.4 }}>
        238-flat template (wings A/B). Validate, then commit when clean.
      </p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        <Button type="button" variant="secondary" icon={Download} onClick={downloadTemplate}>
          Download template
        </Button>
        <label style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
          <FileUp size={16} aria-hidden style={{ color: "var(--ink-muted)" }} />
          <input
            type="file"
            accept=".csv,text/csv"
            onChange={(e) => onFile(e.target.files?.[0] || null)}
            style={{ fontSize: 14 }}
          />
        </label>
      </div>
      {previewCount != null ? (
        <p style={{ margin: "12px 0 0", fontSize: 14 }}>{previewCount} rows loaded</p>
      ) : null}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
        <Button
          type="button"
          variant="secondary"
          icon={CheckCircle2}
          disabled={busy || !rows.length}
          onClick={() => run(false)}
        >
          Validate
        </Button>
        <Button type="button" icon={Upload} disabled={busy || !rows.length} onClick={() => run(true)}>
          Commit import
        </Button>
      </div>
      {message ? <p style={{ margin: "12px 0 0", fontSize: 14 }}>{message}</p> : null}
      {errors.length ? (
        <ul style={{ margin: "12px 0 0", paddingLeft: 18, color: "var(--danger)", fontSize: 13 }}>
          {errors.slice(0, 30).map((item) => (
            <li key={`${item.row}-${item.message}`}>
              Row {item.row}: {item.message}
            </li>
          ))}
        </ul>
      ) : null}
    </Card>
  );
}
