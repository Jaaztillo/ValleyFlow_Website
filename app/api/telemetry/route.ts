import { NextRequest, NextResponse, connection } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { getAdminDb } from "@/app/lib/firebaseAdmin";

// V2.1 dry sleep is 30 min; mark offline if no packet arrives within 35 min
const ONLINE_WINDOW_MS = 35 * 60 * 1000;
const DEFAULT_DRAIN_DEPTH_CM = 200; // 2.0 m baseline

function normalizeNodeId(raw: unknown): string {
  const clean = String(raw ?? "")
    .trim()
    .toUpperCase();
  if (/^\d+$/.test(clean)) return `NODE-${clean.padStart(2, "0")}`;
  return clean.replace(/[^A-Z0-9_-]/g, "");
}

function toFiniteNumber(val: unknown): number | null {
  if (val === null || val === undefined || val === "") return null;
  const n = Number(val);
  return Number.isFinite(n) ? n : null;
}

function classifyStatus(distanceCm: number | null): "NOMINAL" | "WARNING" | "FLOODED" {
  if (distanceCm === null) return "NOMINAL";
  if (distanceCm <= 40) return "FLOODED";
  if (distanceCm <= 80) return "WARNING";
  return "NOMINAL";
}

// ============================================================================
// GET /api/telemetry — Returns all persisted nodes from Firestore
// ============================================================================
export async function GET() {
  // Opt out of Next.js 16 Cache Components build-time prerendering (must stay outside try/catch)
  await connection();

  try {
    const db = getAdminDb();
    const snapshot = await db.collection("nodes").get();
    const now = Date.now();

    const nodes = snapshot.docs
      .map((doc) => {
        const data = doc.data();
        const lastSeenMs =
          typeof data.lastSeenMs === "number"
            ? data.lastSeenMs
            : data.lastSeen?.toMillis?.() ?? null;

        const isOnline =
          lastSeenMs !== null &&
          now - lastSeenMs <= ONLINE_WINDOW_MS &&
          data.valid !== false;

        return {
          id: doc.id,
          nodeId: doc.id,
          shortName: data.shortName ?? doc.id,
          locationName: data.locationName ?? `Edinburg, TX (${doc.id})`,
          lat: data.lat ?? null,
          lng: data.lng ?? null,
          drainDepthCm: data.drainDepthCm ?? DEFAULT_DRAIN_DEPTH_CM,
          distanceCm: data.distanceCm ?? null,
          waterRiseMeters: data.waterRiseMeters ?? null,
          status: data.status ?? "NOMINAL",
          valid: data.valid ?? true,
          online: isOnline,
          rssi: data.rssi ?? null,
          snr: data.snr ?? null,
          wakeCount: data.wakeCount ?? null,
          gatewayId: data.gatewayId ?? null,
          lastSeen: lastSeenMs ? new Date(lastSeenMs).toISOString() : null,
        };
      })
      .sort((a, b) => a.id.localeCompare(b.id));

    return NextResponse.json(
      { ok: true, updatedAt: new Date(now).toISOString(), nodes },
      {
        status: 200,
        headers: {
          // Protects Firebase Spark 50k reads/day limit across all open web & mobile clients
          "Cache-Control": "public, s-maxage=10, stale-while-revalidate=20",
        },
      }
    );
  } catch (error) {
    console.error("GET /api/telemetry error:", error);
    return NextResponse.json(
      { ok: false, error: "Failed to load telemetry from Firestore." },
      { status: 500 }
    );
  }
}

// ============================================================================
// POST /api/telemetry — Ingests V2.1 LoRa gateway packet & writes to Firestore
// ============================================================================
export async function POST(req: NextRequest) {
  try {
    // Optional gateway auth check (only enforced if TELEMETRY_API_KEY is set)
    const expectedKey = process.env.TELEMETRY_API_KEY;
    if (expectedKey) {
      const providedKey =
        req.headers.get("x-api-key") || req.nextUrl.searchParams.get("key");
      if (providedKey !== expectedKey) {
        return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
      }
    }

    const body = await req.json();
    const nodeId = normalizeNodeId(body.nodeId ?? body.id);
    if (!nodeId) {
      return NextResponse.json(
        { ok: false, error: "Missing required field: nodeId" },
        { status: 400 }
      );
    }

    const distanceCm = toFiniteNumber(body.distanceCm ?? body.distance_cm);
    const rssi = toFiniteNumber(body.rssi);
    const snr = toFiniteNumber(body.snr);
    const wakeCount = toFiniteNumber(body.wakeCount ?? body.wake_count);
    const valid =
      body.valid !== false &&
      distanceCm !== null &&
      distanceCm >= 3 &&
      distanceCm <= 450;

    const db = getAdminDb();
    const nodeRef = db.collection("nodes").doc(nodeId);
    const existingSnap = await nodeRef.get();
    const existingData = existingSnap.exists ? existingSnap.data() : {};

    const drainDepthCm =
      toFiniteNumber(body.drainDepthCm) ??
      toFiniteNumber(existingData?.drainDepthCm) ??
      DEFAULT_DRAIN_DEPTH_CM;

    const waterRiseMeters =
      valid && distanceCm !== null
        ? Number(
            Math.max(0, Math.min(drainDepthCm, drainDepthCm - distanceCm) / 100).toFixed(2)
          )
        : null;

    const status = valid ? classifyStatus(distanceCm) : existingData?.status ?? "NOMINAL";
    const nowMs = Date.now();

    const updateDoc: Record<string, unknown> = {
      nodeId,
      gatewayId: body.gatewayId ?? existingData?.gatewayId ?? "GATE-01",
      distanceCm: valid ? distanceCm : null,
      waterRiseMeters,
      drainDepthCm,
      status,
      valid,
      rssi,
      snr,
      wakeCount,
      lastSeenMs: nowMs,
      lastSeen: FieldValue.serverTimestamp(),
    };

    // Only overwrite static location metadata if explicitly supplied
    if (typeof body.locationName === "string") updateDoc.locationName = body.locationName;
    if (typeof body.shortName === "string") updateDoc.shortName = body.shortName;
    const lat = toFiniteNumber(body.lat);
    const lng = toFiniteNumber(body.lng);
    if (lat !== null) updateDoc.lat = lat;
    if (lng !== null) updateDoc.lng = lng;

    // Save latest node state + append time-series reading in parallel
    const writes: Promise<unknown>[] = [nodeRef.set(updateDoc, { merge: true })];

    if (valid) {
      writes.push(
        nodeRef.collection("readings").add({
          distanceCm,
          waterRiseMeters,
          status,
          rssi,
          snr,
          wakeCount,
          gatewayId: updateDoc.gatewayId,
          timestampMs: nowMs,
          timestamp: FieldValue.serverTimestamp(),
        })
      );
    }

    await Promise.all(writes);

    return NextResponse.json(
      {
        ok: true,
        nodeId,
        status,
        distanceCm: valid ? distanceCm : null,
        waterRiseMeters,
        lastSeen: new Date(nowMs).toISOString(),
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("POST /api/telemetry error:", error);
    return NextResponse.json(
      { ok: false, error: "Failed to store telemetry in Firestore." },
      { status: 500 }
    );
  }
}