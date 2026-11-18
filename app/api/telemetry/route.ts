import { NextResponse } from "next/server";

// In-memory store for the latest node telemetry (swap/augment with Firestore in production)
let latestTelemetry = {
  nodeId: "NODE-01",
  distanceCm: null as number | null,
  valid: false,
  rssi: null as number | null,
  lastSeen: 0,
};

export async function POST(request: Request) {
  try {
    const body = await request.json();

    latestTelemetry = {
      nodeId: body.device_id || "NODE-01",
      distanceCm: typeof body.distance_cm === "number" ? body.distance_cm : null,
      valid: Boolean(body.valid),
      rssi: typeof body.rssi === "number" ? body.rssi : null,
      lastSeen: Date.now(),
    };

    return NextResponse.json({ ok: true, telemetry: latestTelemetry });
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON payload" }, { status: 400 });
  }
}

export async function GET() {
  // Mark node offline if no packet has arrived in the last 15 seconds
  const isOnline =
    latestTelemetry.lastSeen > 0 && Date.now() - latestTelemetry.lastSeen < 15000;

  return NextResponse.json({
    ...latestTelemetry,
    online: isOnline,
  });
}