import { NextResponse } from "next/server";

// ============================================================================
// 1. TYPES & TIMEOUT CONFIG
// ============================================================================
export interface StoredNodeTelemetry {
  id: string;
  nodeId: string;
  distanceCm: number | null;
  valid: boolean;
  rssi: number | null;
  snr: number | null;
  wakeCount: number | null;
  gatewayId: string | null;
  sleepSec: number | null;
  lastSeenMs: number;
  lastSeen: string | null;
  // Optional metadata if dynamically registered by a new node
  lat?: number;
  lng?: number;
  locationName?: string;
  hardware?: string;
}

// V2.1 nodes sleep 30 min when dry (1800s) and 2 min during storms (120s).
// Default 45-min grace window prevents false OFFLINE flags between dry wakes.
const DEFAULT_OFFLINE_TIMEOUT_MS = 45 * 60 * 1000;
const MIN_OFFLINE_TIMEOUT_MS = 15 * 1000;

// Seed your 2-node pilot so GET always returns both slots cleanly
const INITIAL_NODE_IDS = ["NODE-01", "NODE-02"];

// Persist across Next.js dev HMR reloads (swap to Firestore for Vercel production)
declare global {
  // eslint-disable-next-line no-var
  var __valleyflowNodeStore: Map<string, StoredNodeTelemetry> | undefined;
}

function getNodeStore(): Map<string, StoredNodeTelemetry> {
  if (!globalThis.__valleyflowNodeStore) {
    const store = new Map<string, StoredNodeTelemetry>();
    for (const id of INITIAL_NODE_IDS) {
      store.set(id, {
        id,
        nodeId: id,
        distanceCm: null,
        valid: false,
        rssi: null,
        snr: null,
        wakeCount: null,
        gatewayId: null,
        sleepSec: null,
        lastSeenMs: 0,
        lastSeen: null,
      });
    }
    globalThis.__valleyflowNodeStore = store;
  }
  return globalThis.__valleyflowNodeStore;
}

function toFiniteNumber(val: unknown): number | null {
  if (typeof val === "number" && Number.isFinite(val)) return val;
  if (typeof val === "string" && val.trim() !== "") {
    const parsed = Number(val);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function normalizeNodeId(raw: unknown): string {
  const cleaned = String(raw || "NODE-01")
    .trim()
    .toUpperCase();
  return cleaned || "NODE-01";
}

function isRecordOnline(record: StoredNodeTelemetry, nowMs: number): boolean {
  if (record.lastSeenMs <= 0) return false;
  const timeoutMs =
    record.sleepSec !== null && record.sleepSec > 0
      ? Math.max(MIN_OFFLINE_TIMEOUT_MS, record.sleepSec * 2.5 * 1000)
      : DEFAULT_OFFLINE_TIMEOUT_MS;
  return nowMs - record.lastSeenMs < timeoutMs;
}

function upsertNodePacket(
  raw: Record<string, unknown>,
  store: Map<string, StoredNodeTelemetry>,
  nowMs: number
): StoredNodeTelemetry {
  const id = normalizeNodeId(raw.node_id ?? raw.nodeId ?? raw.device_id ?? raw.id);
  const existing = store.get(id);

  const distanceCm = toFiniteNumber(raw.distance_cm ?? raw.distanceCm);
  const rssi = toFiniteNumber(raw.rssi);
  const snr = toFiniteNumber(raw.snr);
  const wakeCount = toFiniteNumber(raw.wake_count ?? raw.wakeCount);
  const sleepSec = toFiniteNumber(raw.sleep_sec ?? raw.sleepSec);
  const lat = toFiniteNumber(raw.lat);
  const lng = toFiniteNumber(raw.lng);

  const gatewayRaw = raw.gateway_id ?? raw.gatewayId;
  const gatewayId =
    typeof gatewayRaw === "string" && gatewayRaw.trim()
      ? gatewayRaw.trim()
      : existing?.gatewayId ?? null;

  const locationRaw = raw.location_name ?? raw.locationName;
  const locationName =
    typeof locationRaw === "string" && locationRaw.trim()
      ? locationRaw.trim()
      : existing?.locationName;

  const hardwareRaw = raw.hardware;
  const hardware =
    typeof hardwareRaw === "string" && hardwareRaw.trim()
      ? hardwareRaw.trim()
      : existing?.hardware;

  // If valid isn't explicitly passed, treat any positive distance reading as valid
  const valid =
    typeof raw.valid === "boolean"
      ? raw.valid
      : distanceCm !== null && distanceCm > 0;

  const updated: StoredNodeTelemetry = {
    id,
    nodeId: id,
    distanceCm,
    valid,
    rssi,
    snr: snr ?? existing?.snr ?? null,
    wakeCount: wakeCount ?? existing?.wakeCount ?? null,
    gatewayId,
    sleepSec: sleepSec ?? existing?.sleepSec ?? null,
    lastSeenMs: nowMs,
    lastSeen: new Date(nowMs).toISOString(),
    ...(lat !== null ? { lat } : existing?.lat !== undefined ? { lat: existing.lat } : {}),
    ...(lng !== null ? { lng } : existing?.lng !== undefined ? { lng: existing.lng } : {}),
    ...(locationName ? { locationName } : {}),
    ...(hardware ? { hardware } : {}),
  };

  store.set(id, updated);
  return updated;
}

// ============================================================================
// 2. POST /api/telemetry  (Single packet from Gateway OR batch { nodes: [...] })
// ============================================================================
export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { ok: false, error: "Payload must be a JSON object" },
        { status: 400 }
      );
    }

    const store = getNodeStore();
    const nowMs = Date.now();
    const updatedNodes: StoredNodeTelemetry[] = [];

    if (Array.isArray((body as Record<string, unknown>).nodes)) {
      for (const item of (body as Record<string, unknown>).nodes as unknown[]) {
        if (item && typeof item === "object") {
          updatedNodes.push(
            upsertNodePacket(item as Record<string, unknown>, store, nowMs)
          );
        }
      }
    } else {
      updatedNodes.push(
        upsertNodePacket(body as Record<string, unknown>, store, nowMs)
      );
    }

    if (updatedNodes.length === 0) {
      return NextResponse.json(
        { ok: false, error: "No valid node telemetry records found" },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        updatedCount: updatedNodes.length,
        telemetry: updatedNodes.length === 1 ? updatedNodes[0] : updatedNodes,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON payload" },
      { status: 400 }
    );
  }
}

// ============================================================================
// 3. GET /api/telemetry  (Returns all nodes + legacy top-level NODE-01 fields)
// ============================================================================
export async function GET(request: Request) {
  const store = getNodeStore();
  const nowMs = Date.now();
  const { searchParams } = new URL(request.url);
  const requestedId = searchParams.get("nodeId")?.trim().toUpperCase();

  const nodes = Array.from(store.values())
    .sort((a, b) => a.id.localeCompare(b.id))
    .map((record) => ({
      ...record,
      online: isRecordOnline(record, nowMs),
    }));

  // Optional single-node query: GET /api/telemetry?nodeId=NODE-02
  if (requestedId) {
    const match = nodes.find((n) => n.id === requestedId);
    if (!match) {
      return NextResponse.json(
        { ok: false, error: `Unknown nodeId: ${requestedId}` },
        { status: 404 }
      );
    }
    return NextResponse.json(match, {
      headers: { "Cache-Control": "no-store" },
    });
  }

  const primary = nodes.find((n) => n.id === "NODE-01") ?? nodes[0];
  const onlineCount = nodes.filter((n) => n.online).length;

  return NextResponse.json(
    {
      ok: true,
      updatedAt: new Date(nowMs).toISOString(),
      onlineCount,
      totalNodes: nodes.length,
      nodes,
      // Legacy top-level fields kept for backward compatibility
      nodeId: primary?.nodeId ?? "NODE-01",
      distanceCm: primary?.distanceCm ?? null,
      valid: primary?.valid ?? false,
      rssi: primary?.rssi ?? null,
      online: primary?.online ?? false,
      lastSeen: primary?.lastSeen ?? null,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}