export type GateQueuedAction =
  | {
      id: string;
      tenantId: string;
      type: "check_in";
      passCode?: string | null;
      visitorId?: string | null;
      idempotencyKey: string;
      createdAt: string;
    }
  | {
      id: string;
      tenantId: string;
      type: "check_out";
      visitorId: string;
      idempotencyKey: string;
      createdAt: string;
    }
  | {
      id: string;
      tenantId: string;
      type: "walk_in";
      flatId: string;
      name: string;
      phone?: string | null;
      purpose?: string | null;
      idempotencyKey: string;
      createdAt: string;
    };

const PREFIX = "maa_gate_queue_";

function key(tenantId: string) {
  return `${PREFIX}${tenantId}`;
}

export function loadGateQueue(tenantId: string): GateQueuedAction[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(key(tenantId));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as GateQueuedAction[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveGateQueue(tenantId: string, items: GateQueuedAction[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(key(tenantId), JSON.stringify(items));
}

export function enqueueGateAction(action: GateQueuedAction) {
  const items = loadGateQueue(action.tenantId);
  items.push(action);
  saveGateQueue(action.tenantId, items);
  return items;
}

export function removeGateAction(tenantId: string, id: string) {
  const items = loadGateQueue(tenantId).filter((item) => item.id !== id);
  saveGateQueue(tenantId, items);
  return items;
}
