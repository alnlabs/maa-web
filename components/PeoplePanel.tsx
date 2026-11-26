"use client";

import { useCallback, useEffect, useState, type CSSProperties, type FormEvent } from "react";
import Link from "next/link";
import { Copy, UserPlus, Users } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { createClient } from "@/lib/supabase/client";

type Person = {
  membership_id: string;
  user_id: string;
  flat_id: string | null;
  flat_number: string | null;
  status: string;
  name: string | null;
  phone: string | null;
  roles: string[];
  is_security?: boolean;
  is_resident?: boolean;
};

type Filter = "all" | "residents" | "office" | "security" | "suspended";

const fieldStyle: CSSProperties = {
  width: "100%",
  minHeight: 44,
  borderRadius: 12,
  border: "1px solid var(--line)",
  padding: "0 14px",
  fontSize: "1rem",
  background: "var(--paper-raised)",
};

const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "residents", label: "Residents" },
  { key: "office", label: "Office" },
  { key: "security", label: "Security" },
  { key: "suspended", label: "Suspended" },
];

const OFFICE_ROLES = ["admin", "committee", "staff"] as const;

function joinLink(code: string) {
  if (typeof window === "undefined") return `/join?code=${code}`;
  return `${window.location.origin}/join?code=${code}`;
}

export function PeoplePanel({ tenantId }: { tenantId: string }) {
  const [people, setPeople] = useState<Person[]>([]);
  const [pendingInviteCount, setPendingInviteCount] = useState(0);
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteRole, setInviteRole] = useState<(typeof OFFICE_ROLES)[number]>("staff");
  const [inviteLabel, setInviteLabel] = useState("");
  const [lastCode, setLastCode] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    const supabase = createClient();
    const [{ data: rows }, { data: pending }] = await Promise.all([
      supabase.rpc("list_people_v1", {
        p_tenant_id: tenantId,
        p_query: query.trim() || null,
        p_filter: filter,
      }),
      supabase.rpc("list_office_invites_v1", { p_tenant_id: tenantId }),
    ]);
    setPeople(Array.isArray(rows) ? (rows as Person[]) : []);
    setPendingInviteCount(Array.isArray(pending) ? pending.length : 0);
  }, [tenantId, query, filter]);

  useEffect(() => {
    void load();
  }, [load]);

  function closeInvite() {
    setInviteOpen(false);
    setLastCode(null);
    setInviteLabel("");
    setInviteRole("staff");
    setMessage(null);
  }

  async function inviteOffice(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    setLastCode(null);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.rpc("invite_office_v1", {
        p_tenant_id: tenantId,
        p_role: inviteRole,
        p_label: inviteLabel.trim() || null,
      });
      if (error) throw error;
      const result = data as { code?: string; role?: string };
      setLastCode(result.code || null);
      setMessage(`Invite created for ${result.role || inviteRole}.`);
      await load();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Invite failed.");
    } finally {
      setBusy(false);
    }
  }

  async function setStatus(membershipId: string, status: "active" | "suspended") {
    setBusy(true);
    setMessage(null);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("set_membership_status_v1", {
        p_tenant_id: tenantId,
        p_membership_id: membershipId,
        p_status: status,
      });
      if (error) throw error;
      await load();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Could not update status.");
    } finally {
      setBusy(false);
    }
  }

  async function toggleOfficeRole(person: Person, role: (typeof OFFICE_ROLES)[number]) {
    const has = person.roles.includes(role);
    setBusy(true);
    setMessage(null);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("set_membership_roles_v1", {
        p_tenant_id: tenantId,
        p_membership_id: person.membership_id,
        p_add: has ? null : [role],
        p_remove: has ? [role] : null,
      });
      if (error) throw error;
      await load();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Could not update roles.");
    } finally {
      setBusy(false);
    }
  }

  async function copyText(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setMessage("Copied.");
    } catch {
      setMessage(text);
    }
  }

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <PageHeader
        crumbs={[{ href: "/admin", label: "Admin" }, { label: "People" }]}
        title="People"
        lead={
          pendingInviteCount > 0
            ? `Residents, office users, and security · ${pendingInviteCount} pending office invite${pendingInviteCount === 1 ? "" : "s"}`
            : "Residents, office users, and security"
        }
        icon={Users}
        actions={
          <Button type="button" icon={UserPlus} onClick={() => setInviteOpen(true)}>
            Invite office
          </Button>
        }
      />

      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setFilter(f.key)}
            style={{
              minHeight: 36,
              padding: "0 12px",
              borderRadius: 999,
              border: `1px solid ${filter === f.key ? "var(--brand)" : "var(--line)"}`,
              background: filter === f.key ? "rgba(5,150,105,0.1)" : "var(--paper-raised)",
              fontWeight: 600,
              fontSize: 13,
              cursor: "pointer",
            }}
          >
            {f.label}
          </button>
        ))}
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search name, phone, flat"
          style={{ ...fieldStyle, maxWidth: 240, marginLeft: "auto" }}
        />
      </div>

      {message && !inviteOpen ? (
        <p style={{ margin: 0, fontSize: 13, color: "var(--ink-muted)" }}>{message}</p>
      ) : null}

      <Card style={{ padding: 0, overflow: "hidden" }}>
        {people.length === 0 ? (
          <p style={{ margin: 0, padding: 16, color: "var(--ink-muted)", fontSize: 14 }}>
            No people match. Invite residents from{" "}
            <Link href="/admin/flats">Flat status</Link>, or invite office users from the header.
          </p>
        ) : (
          <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
            {people.map((person) => {
              const securityOnly =
                person.roles.includes("security") &&
                !person.roles.some((r) => (OFFICE_ROLES as readonly string[]).includes(r));
              return (
                <li
                  key={person.membership_id}
                  style={{
                    padding: "12px 16px",
                    borderTop: "1px solid var(--line)",
                    display: "grid",
                    gap: 8,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      gap: 8,
                      alignItems: "center",
                      justifyContent: "space-between",
                    }}
                  >
                    <div>
                      <strong style={{ fontSize: 15 }}>{person.name || "Unnamed"}</strong>
                      <div style={{ fontSize: 13, color: "var(--ink-muted)" }}>
                        {[person.flat_number ? `Flat ${person.flat_number}` : "No flat", person.phone]
                          .filter(Boolean)
                          .join(" · ") || "—"}
                      </div>
                    </div>
                    <Badge tone={person.status === "active" ? "success" : "neutral"}>
                      {person.status}
                    </Badge>
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {person.roles.map((r) => (
                      <Badge key={r} tone="neutral">
                        {r}
                      </Badge>
                    ))}
                  </div>
                  {securityOnly ? (
                    <p style={{ margin: 0, fontSize: 13 }}>
                      <Link href="/admin/guards">Manage in Guards →</Link>
                    </p>
                  ) : (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                      {OFFICE_ROLES.map((role) => (
                        <Button
                          key={role}
                          type="button"
                          variant={person.roles.includes(role) ? "primary" : "secondary"}
                          disabled={busy}
                          onClick={() => void toggleOfficeRole(person, role)}
                          style={{ fontSize: 12, minHeight: 36 }}
                        >
                          {person.roles.includes(role) ? `Remove ${role}` : `Add ${role}`}
                        </Button>
                      ))}
                      {person.status === "active" ? (
                        <Button
                          type="button"
                          variant="danger"
                          disabled={busy}
                          onClick={() => void setStatus(person.membership_id, "suspended")}
                          style={{ fontSize: 12, minHeight: 36 }}
                        >
                          Suspend
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          variant="secondary"
                          disabled={busy}
                          onClick={() => void setStatus(person.membership_id, "active")}
                          style={{ fontSize: 12, minHeight: 36 }}
                        >
                          Reinstate
                        </Button>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Modal open={inviteOpen} title="Invite office user" onClose={closeInvite}>
        <p style={{ margin: "0 0 14px", fontSize: 13, color: "var(--ink-muted)" }}>
          Admin, committee, or staff — no flat. Guards stay under Gate guards.
        </p>
        <form onSubmit={(e) => void inviteOffice(e)} style={{ display: "grid", gap: 12 }}>
          <label style={{ display: "grid", gap: 6 }}>
            <span style={{ fontSize: 13, fontWeight: 600 }}>Role</span>
            <select
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value as (typeof OFFICE_ROLES)[number])}
              style={fieldStyle}
            >
              {OFFICE_ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </label>
          <label style={{ display: "grid", gap: 6 }}>
            <span style={{ fontSize: 13, fontWeight: 600 }}>Label (optional)</span>
            <input
              value={inviteLabel}
              onChange={(e) => setInviteLabel(e.target.value)}
              placeholder="e.g. Office manager"
              style={fieldStyle}
            />
          </label>
          <Button type="submit" disabled={busy} icon={UserPlus}>
            {busy ? "Creating…" : "Create join link"}
          </Button>
        </form>
        {lastCode ? (
          <div style={{ marginTop: 14, display: "grid", gap: 8 }}>
            <code
              style={{
                fontSize: 13,
                wordBreak: "break-all",
                padding: 10,
                borderRadius: 10,
                background: "var(--paper)",
                border: "1px solid var(--line)",
              }}
            >
              {joinLink(lastCode)}
            </code>
            <Button
              type="button"
              variant="secondary"
              icon={Copy}
              onClick={() => void copyText(joinLink(lastCode))}
            >
              Copy link
            </Button>
          </div>
        ) : null}
        {message ? (
          <p style={{ margin: "12px 0 0", fontSize: 13, color: "var(--ink-muted)" }}>{message}</p>
        ) : null}
      </Modal>
    </div>
  );
}
