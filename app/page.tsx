"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import {
  GoogleMap,
  useLoadScript,
  OverlayView,
  InfoWindow,
} from "@react-google-maps/api";
import Link from "next/link";
import Logo from "@/app/components/Logo";

// ============================================================================
// 1. TYPES & CONSTANTS
// ============================================================================
type ThemePreference = "system" | "light" | "dark";
type ResolvedTheme = "light" | "dark";

interface NodeConfig {
  id: string;
  shortLabel: string;
  locationName: string;
  lat: number;
  lng: number;
  hardware: string;
}

interface NodeTelemetry {
  distanceCm: number | null;
  valid: boolean;
  online: boolean;
  rssi: number | null;
  wakeCount?: number | null;
  lastSeen?: string | null;
}

interface NodeState extends NodeConfig, NodeTelemetry {}

const mapContainerStyle = {
  width: "100%",
  height: "100%",
  borderRadius: "0px",
};

const RGV_CENTER = {
  lat: 26.278,
  lng: -98.148,
};

const FLOOD_THRESHOLD_CM = 40.0; // Alert triggers if water rises within 40 cm of sensor
const SENSOR_MOUNT_HEIGHT_CM = 200.0; // Reference clearance for water-rise progress bar

// Pre-configured 2-Node V2.1 Pilot (Update NODE-02 lat/lng when deployed;
// any additional nodes returned by /api/telemetry are appended automatically!)
const DEFAULT_NODES: NodeConfig[] = [
  {
    id: "NODE-01",
    shortLabel: "Sector 1",
    locationName: "Edinburg, TX (Curb Inlet Sector 1)",
    lat: 26.275610527146238,
    lng: -98.14544277031621,
    hardware: "XIAO ESP32-C3 + Wio-SX1262 + A02YYUW",
  },
  {
    id: "NODE-02",
    shortLabel: "Sector 2",
    locationName: "Edinburg, TX (Curb Inlet Sector 2)",
    lat: 26.28045,
    lng: -98.15182,
    hardware: "XIAO ESP32-C3 + Wio-SX1262 + A02YYUW",
  },
];

// Clean High-Contrast Light Map Style
const lightMapStyle = [
  { elementType: "geometry", stylers: [{ color: "#eef2f6" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#1e293b" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#ffffff" }] },
  { featureType: "poi", elementType: "labels", stylers: [{ visibility: "off" }] },
  { featureType: "road", elementType: "geometry", stylers: [{ color: "#ffffff" }] },
  { featureType: "road", elementType: "geometry.stroke", stylers: [{ color: "#cbd5e1" }] },
  { featureType: "road.arterial", elementType: "geometry", stylers: [{ color: "#f8fafc" }] },
  { featureType: "road.highway", elementType: "geometry", stylers: [{ color: "#ffe033" }] },
  { featureType: "road.highway", elementType: "geometry.stroke", stylers: [{ color: "#ca8a04" }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: "#7dd3fc" }] },
  { featureType: "water", elementType: "labels.text.fill", stylers: [{ color: "#0369a1" }] },
];

// Clean High-Contrast Dark Map Style
const darkMapStyle = [
  { elementType: "geometry", stylers: [{ color: "#111827" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#cbd5e1" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#0b0f19" }] },
  { featureType: "poi", elementType: "labels", stylers: [{ visibility: "off" }] },
  { featureType: "administrative.locality", elementType: "labels.text.fill", stylers: [{ color: "#f8fafc" }] },
  { featureType: "road", elementType: "geometry", stylers: [{ color: "#1f2937" }] },
  { featureType: "road", elementType: "geometry.stroke", stylers: [{ color: "#334155" }] },
  { featureType: "road.highway", elementType: "geometry", stylers: [{ color: "#facc15" }] },
  { featureType: "road.highway", elementType: "geometry.stroke", stylers: [{ color: "#a16207" }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: "#0c4a6e" }] },
  { featureType: "water", elementType: "labels.text.fill", stylers: [{ color: "#38bdf8" }] },
];

// Helpers
function createEmptyTelemetry(): NodeTelemetry {
  return {
    distanceCm: null,
    valid: false,
    online: false,
    rssi: null,
    wakeCount: null,
    lastSeen: null,
  };
}

function isNodeFlooded(node: NodeState): boolean {
  return (
    node.online &&
    node.valid &&
    node.distanceCm !== null &&
    node.distanceCm <= FLOOD_THRESHOLD_CM
  );
}

function getWaterFillRatio(node: NodeState): number {
  if (!node.online || !node.valid || node.distanceCm === null) return 0;
  return Math.max(
    0.08,
    Math.min(
      1,
      (SENSOR_MOUNT_HEIGHT_CM - node.distanceCm) / SENSOR_MOUNT_HEIGHT_CM
    )
  );
}

function formatWaterLevel(node: NodeState): string {
  if (!node.online) return "OFFLINE // NO SIGNAL";
  if (!node.valid || node.distanceCm === null) return "OUT OF RANGE / NO ECHO";
  return `${(node.distanceCm / 100).toFixed(2)} m (${node.distanceCm.toFixed(1)} cm) · ${
    isNodeFlooded(node) ? "FLOOD WARNING" : "NOMINAL"
  }`;
}

function formatNodeStatus(node: NodeState): string {
  if (!node.online) return "OFFLINE / AWAITING PACKET";
  return `ONLINE (${node.rssi ?? "--"} dBm)`;
}

// Normalizes BOTH legacy single-node JSON and multi-node JSON from /api/telemetry
function mergeTelemetryPayload(
  payload: unknown,
  currentNodes: NodeState[]
): NodeState[] {
  const byId = new Map<string, NodeState>();
  currentNodes.forEach((n) => byId.set(n.id, { ...n }));

  const applyRecord = (raw: Record<string, unknown>, fallbackId = "NODE-01") => {
    const id = String(raw.id || raw.nodeId || fallbackId).toUpperCase();
    const existing = byId.get(id);
    const distanceCm =
      typeof raw.distanceCm === "number" ? raw.distanceCm : null;
    const valid = Boolean(raw.valid);
    const online = Boolean(raw.online);
    const rssi = typeof raw.rssi === "number" ? raw.rssi : null;
    const wakeCount =
      typeof raw.wakeCount === "number" ? raw.wakeCount : existing?.wakeCount ?? null;
    const lastSeen =
      typeof raw.lastSeen === "string" ? raw.lastSeen : existing?.lastSeen ?? null;

    if (existing) {
      byId.set(id, {
        ...existing,
        locationName:
          typeof raw.locationName === "string" && raw.locationName.trim()
            ? raw.locationName
            : existing.locationName,
        lat: typeof raw.lat === "number" ? raw.lat : existing.lat,
        lng: typeof raw.lng === "number" ? raw.lng : existing.lng,
        hardware:
          typeof raw.hardware === "string" && raw.hardware.trim()
            ? raw.hardware
            : existing.hardware,
        distanceCm,
        valid,
        online,
        rssi,
        wakeCount,
        lastSeen,
      });
    } else if (typeof raw.lat === "number" && typeof raw.lng === "number") {
      byId.set(id, {
        id,
        shortLabel: id,
        locationName:
          typeof raw.locationName === "string" && raw.locationName.trim()
            ? raw.locationName
            : `Edinburg, TX (${id})`,
        lat: raw.lat,
        lng: raw.lng,
        hardware:
          typeof raw.hardware === "string" && raw.hardware.trim()
            ? raw.hardware
            : "XIAO ESP32-C3 + Wio-SX1262 + A02YYUW",
        distanceCm,
        valid,
        online,
        rssi,
        wakeCount,
        lastSeen,
      });
    }
  };

  if (Array.isArray(payload)) {
    payload.forEach((entry, idx) => {
      if (entry && typeof entry === "object") {
        applyRecord(
          entry as Record<string, unknown>,
          `NODE-${String(idx + 1).padStart(2, "0")}`
        );
      }
    });
  } else if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    if (Array.isArray(obj.nodes)) {
      obj.nodes.forEach((entry, idx) => {
        if (entry && typeof entry === "object") {
          applyRecord(
            entry as Record<string, unknown>,
            `NODE-${String(idx + 1).padStart(2, "0")}`
          );
        }
      });
    } else if (obj.nodes && typeof obj.nodes === "object") {
      Object.entries(obj.nodes as Record<string, unknown>).forEach(
        ([key, entry]) => {
          if (entry && typeof entry === "object") {
            applyRecord(entry as Record<string, unknown>, key);
          }
        }
      );
    } else if (
      "distanceCm" in obj ||
      "online" in obj ||
      "valid" in obj ||
      "rssi" in obj
    ) {
      applyRecord(obj, "NODE-01");
    }
  }

  return Array.from(byId.values());
}

// Segmented Progress Bar matching the mobile app & neo-brutalist UI
function SegmentedProgressBar({
  progress,
  fillClass,
  isDark,
}: {
  progress: number;
  fillClass: string;
  isDark: boolean;
}) {
  const pct = Math.max(0, Math.min(100, Math.round(progress * 100)));
  return (
    <div
      className={`relative w-full h-3 border-2 overflow-hidden ${
        isDark
          ? "bg-[#252E3F] border-[#334155]"
          : "bg-[#E5E7EB] border-[#12151C]"
      }`}
    >
      <div
        className={`h-full transition-all duration-500 ${fillClass}`}
        style={{ width: `${pct}%` }}
      />
      {[20, 40, 60, 80].map((mark) => (
        <div
          key={mark}
          className={`pointer-events-none absolute top-0 bottom-0 w-[1.5px] ${
            isDark ? "bg-[#0E1117]/70" : "bg-white/75"
          }`}
          style={{ left: `${mark}%` }}
        />
      ))}
    </div>
  );
}

// ============================================================================
// 2. MAIN PAGE COMPONENT
// ============================================================================
export default function Home() {
  const { isLoaded, loadError } = useLoadScript({
    googleMapsApiKey:
      process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ||
      "",
  });

  // Theme State (Syncs with OS system settings by default + manual override)
  const [themePref, setThemePref] = useState<ThemePreference>("system");
  const [systemTheme, setSystemTheme] = useState<ResolvedTheme>("light");

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    setSystemTheme(mediaQuery.matches ? "dark" : "light");

    const saved = window.localStorage.getItem("valleyflow-theme");
    if (saved === "light" || saved === "dark" || saved === "system") {
      setThemePref(saved);
    }

    const handleSystemChange = (e: MediaQueryListEvent) => {
      setSystemTheme(e.matches ? "dark" : "light");
    };

    mediaQuery.addEventListener("change", handleSystemChange);
    return () => mediaQuery.removeEventListener("change", handleSystemChange);
  }, []);

  const selectTheme = (next: ThemePreference) => {
    setThemePref(next);
    window.localStorage.setItem("valleyflow-theme", next);
  };

  const resolvedTheme: ResolvedTheme =
    themePref === "system" ? systemTheme : themePref;
  const isDark = resolvedTheme === "dark";

  // Multi-Node Live Telemetry State
  const [nodes, setNodes] = useState<NodeState[]>(() =>
    DEFAULT_NODES.map((cfg) => ({ ...cfg, ...createEmptyTelemetry() }))
  );
  const [selectedNodeId, setSelectedNodeId] = useState<string>(
    DEFAULT_NODES[0].id
  );
  const [openInfoNodeId, setOpenInfoNodeId] = useState<string | null>(null);
  const [clickAnimKeys, setClickAnimKeys] = useState<Record<string, number>>({});

  // Map & UI State
  const mapRef = useRef<google.maps.Map | null>(null);
  const [mapType, setMapType] = useState<"roadmap" | "hybrid">("roadmap");
  const [currentTimestamp, setCurrentTimestamp] = useState<string>("");
  const [mapReady, setMapReady] = useState<boolean>(false);

  // Scroll detection state for the Vision section
  const [isVisionInView, setIsVisionInView] = useState<boolean>(false);
  const visionRef = useRef<HTMLDivElement | null>(null);

  // Poll /api/telemetry for all deployed nodes
  useEffect(() => {
    const fetchTelemetry = async () => {
      try {
        const res = await fetch("/api/telemetry", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        setNodes((prev) => mergeTelemetryPayload(data, prev));
      } catch (err) {
        console.error("Telemetry poll failed:", err);
      }
    };

    fetchTelemetry();
    const poll = setInterval(fetchTelemetry, 2000);
    return () => clearInterval(poll);
  }, []);

  // Clock & initial map mount timer
  useEffect(() => {
    setMapReady(false);
    const timer = setTimeout(() => setMapReady(true), 50);

    const updateTime = () => {
      const now = new Date().toLocaleString("en-US", {
        timeZone: "America/Chicago",
        dateStyle: "medium",
        timeStyle: "medium",
      });
      setCurrentTimestamp(`${now} CT`);
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);

    return () => {
      clearInterval(interval);
      clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => setIsVisionInView(entry.isIntersecting),
      { threshold: 0.15 }
    );

    if (visionRef.current) observer.observe(visionRef.current);
    return () => observer.disconnect();
  }, []);

  // Derived Network-Wide Metrics
  const onlineNodes = useMemo(() => nodes.filter((n) => n.online), [nodes]);
  const floodedNodes = useMemo(
    () => nodes.filter((n) => isNodeFlooded(n)),
    [nodes]
  );

  // Closest water reading across all active nodes
  const lowestClearanceNode = useMemo(() => {
    const validReadings = nodes.filter(
      (n) => n.online && n.valid && n.distanceCm !== null
    );
    if (validReadings.length === 0) return null;
    return validReadings.reduce((min, cur) =>
      (cur.distanceCm ?? Infinity) < (min.distanceCm ?? Infinity) ? cur : min
    );
  }, [nodes]);

  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === selectedNodeId) ?? nodes[0],
    [nodes, selectedNodeId]
  );

  const openInfoNode = useMemo(
    () => nodes.find((n) => n.id === openInfoNodeId) ?? null,
    [nodes, openInfoNodeId]
  );

  const selectedIsFlooded = isNodeFlooded(selectedNode);
  const selectedFillRatio = getWaterFillRatio(selectedNode);

  // Map Interaction Helpers
  const triggerNodeSpring = (id: string) => {
    setClickAnimKeys((prev) => ({ ...prev, [id]: (prev[id] ?? 0) + 1 }));
  };

  const handleMarkerClick = (node: NodeState) => {
    triggerNodeSpring(node.id);
    setSelectedNodeId(node.id);
    setOpenInfoNodeId((prev) => (prev === node.id ? null : node.id));
  };

  const focusNodeOnMap = (node: NodeState) => {
    setSelectedNodeId(node.id);
    triggerNodeSpring(node.id);
    if (mapRef.current) {
      mapRef.current.panTo({ lat: node.lat, lng: node.lng });
      mapRef.current.setZoom(15);
    }
    setOpenInfoNodeId(node.id);
  };

  const fitAllNodesOnMap = () => {
    setOpenInfoNodeId(null);
    if (!mapRef.current) return;
    if (nodes.length > 1 && typeof window !== "undefined" && window.google?.maps) {
      const bounds = new window.google.maps.LatLngBounds();
      nodes.forEach((n) => bounds.extend({ lat: n.lat, lng: n.lng }));
      mapRef.current.fitBounds(bounds, 72);
    } else if (nodes.length === 1) {
      mapRef.current.panTo({ lat: nodes[0].lat, lng: nodes[0].lng });
      mapRef.current.setZoom(14);
    }
  };

  const resetMapView = () => {
    setOpenInfoNodeId(null);
    if (mapRef.current) {
      mapRef.current.panTo(RGV_CENTER);
      mapRef.current.setZoom(11);
    }
  };

  // Generate & Print PDF Telemetry Report for any selected node
  const handleExportPDF = (node: NodeState) => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>ValleyFlow_Telemetry_Report_${node.id}_${Date.now()}</title>
          <style>
            body { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; background: #fff; color: #12151c; padding: 40px; margin: 0; }
            .header { border-bottom: 4px solid #12151c; padding-bottom: 14px; margin-bottom: 24px; }
            .title { font-size: 28px; font-weight: 900; text-transform: uppercase; letter-spacing: -0.5px; }
            .subtitle { font-size: 13px; font-weight: 700; margin-top: 4px; color: #525b6b; }
            .box { border: 3px solid #12151c; padding: 24px; margin-top: 20px; background: #f8f9fa; box-shadow: 6px 6px 0px #12151c; }
            .label { font-weight: 800; text-transform: uppercase; font-size: 11px; color: #525b6b; margin-top: 16px; }
            .value { font-size: 20px; font-weight: 900; margin-top: 4px; color: #12151c; }
            .status-tag { display: inline-block; background: #12151c; color: #fff; padding: 4px 10px; font-weight: 800; margin-top: 6px; }
            .footer { margin-top: 44px; font-size: 11px; border-top: 2px dashed #12151c; padding-top: 14px; color: #525b6b; }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="title">VALLEYFLOW // TELEMETRY REPORT</div>
            <div class="subtitle">RIO GRANDE VALLEY REAL-TIME FLOOD MONITORING NETWORK</div>
          </div>

          <div style="font-weight: 700;">TIMESTAMP: ${currentTimestamp}</div>
          <div style="font-weight: 700; margin-top: 4px;">REPORT ID: VF-${node.id}-${Math.floor(1000 + Math.random() * 9000)}</div>

          <div class="box">
            <div class="label" style="margin-top:0;">Node ID & Sector Location</div>
            <div class="value">${node.id} — ${node.locationName}</div>
            <div style="font-size: 13px; font-weight: 700; margin-top: 2px;">Coordinates: ${node.lat}° N, ${node.lng}° W</div>

            <div class="label">Hardware Stack</div>
            <div class="value">${node.hardware}</div>

            <div class="label">Current Water Level Telemetry</div>
            <div class="value">${formatWaterLevel(node)}</div>

            <div class="label">System Operational Status</div>
            <div><span class="status-tag">${formatNodeStatus(node)}</span></div>
          </div>

          <div class="footer">
            CONFIDENTIAL & OPEN DATA REPORT — ValleyFlow Open-Source Flood Infrastructure Project<br/>
            Developer & Maintainer: https://github.com/Jaaztillo
          </div>
        </body>
      </html>
    `);

    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => printWindow.print(), 250);
  };

  // Reusable Neo-Brutalist Theme Classes (Clean, Flat, Tactile)
  const cardSurface = isDark
    ? "bg-[#161B24] border-[#334155] text-[#F8FAFC] shadow-[4px_4px_0px_#090B10]"
    : "bg-white border-[#12151C] text-[#12151C] shadow-[4px_4px_0px_#12151C]";

  const subtleSurface = isDark
    ? "bg-[#1E2532] border-[#334155]"
    : "bg-[#F6F7F9] border-[#CBD5E1]";

  const mutedText = isDark ? "text-[#94A3B8]" : "text-[#525B6B]";
  const headerBar = isDark ? "bg-[#090B10]" : "bg-[#12151C]";

  return (
    <>
      <style jsx global>{`
        @keyframes valleyflowNodeSpring {
          0% { transform: scale(1); }
          18% { transform: scale(1.38); }
          40% { transform: scale(0.86); }
          65% { transform: scale(1.14); }
          85% { transform: scale(0.97); }
          100% { transform: scale(1); }
        }
        .valleyflow-node-spring {
          animation: valleyflowNodeSpring 420ms cubic-bezier(0.22, 1.4, 0.36, 1) both;
          will-change: transform;
        }
        @media (prefers-reduced-motion: reduce) {
          .valleyflow-node-spring { animation-duration: 1ms; }
        }
      `}</style>

      <div
        className={`min-h-screen transition-colors duration-200 font-sans selection:bg-[#FFE033] selection:text-[#12151C] ${
          isDark
            ? "bg-[#0E1117] text-[#F8FAFC]"
            : "bg-[#F2F3EE] text-[#12151C]"
        }`}
      >
        {/* ====================================================================
            TOP DARK NAVIGATION HEADER — CLEAN NEO-BRUTALIST WORDMARK
           ==================================================================== */}
        <header
          className={`sticky top-0 z-40 ${headerBar} border-b-4 ${
            isDark ? "border-[#334155]" : "border-[#12151C]"
          }`}
        >
          <div className="max-w-7xl mx-auto px-4 md:px-6 py-3 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            {/* Brand Wordmark (No icon, no V2 badge) + Mobile Theme Switcher */}
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <Link href="/" className="block focus:outline-none">
                  <Logo />
                </Link>
                <span className="hidden sm:inline-flex items-center bg-[#181D27] text-[#9CA3AF] border border-[#374151] px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-wider">
                  RGV Flood Monitoring
                </span>
              </div>

              {/* Mobile Theme Switcher */}
              <div className="flex lg:hidden items-center gap-1 bg-[#1B202B] p-1 border border-[#374151]">
                {(["system", "light", "dark"] as ThemePreference[]).map(
                  (opt) => {
                    const active = themePref === opt;
                    const label =
                      opt === "system" ? "AUTO" : opt === "light" ? "☀" : "☾";
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => selectTheme(opt)}
                        title={`Theme: ${opt}`}
                        className={`px-2 py-1 text-[11px] font-black uppercase transition-colors cursor-pointer ${
                          active
                            ? "bg-white text-[#12151C]"
                            : "text-[#9CA3AF] hover:text-white"
                        }`}
                      >
                        {label}
                      </button>
                    );
                  }
                )}
              </div>
            </div>

            {/* Navigation Tabs + Desktop Theme Switcher */}
            <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
              <span className="inline-flex items-center justify-center px-3.5 py-2 text-xs font-black uppercase tracking-wider bg-white text-[#12151C] border-2 border-white">
                Map
              </span>

              <Link
                href="/adopt"
                className="inline-flex items-center justify-center px-3.5 py-2 text-xs font-extrabold uppercase tracking-wider text-[#D1D5DB] border-2 border-dashed border-[#4B5563] hover:border-white hover:text-white transition-colors"
              >
                Monitor A Neighborhood
              </Link>

              <Link
                href="/inventory"
                className="inline-flex items-center justify-center px-3.5 py-2 text-xs font-extrabold uppercase tracking-wider text-[#D1D5DB] border-2 border-dashed border-[#4B5563] hover:border-white hover:text-white transition-colors"
              >
                Inventory
              </Link>

              <Link
                href="/donate"
                className="inline-flex items-center justify-center px-4 py-2 text-xs font-black uppercase tracking-wider bg-[#22DF79] text-[#12151C] border-2 border-[#22DF79] hover:bg-[#3ef08e] transition-transform active:translate-y-0.5"
              >
                Donate $
              </Link>

              {/* Desktop 3-Mode Theme Switcher */}
              <div
                className="hidden lg:flex items-center gap-1 ml-2 bg-[#1B202B] p-1 border border-dashed border-[#4B5563]"
                role="group"
                aria-label="Color theme"
              >
                {(
                  [
                    { key: "system", label: "AUTO" },
                    { key: "light", label: "☀ LIGHT" },
                    { key: "dark", label: "☾ DARK" },
                  ] as { key: ThemePreference; label: string }[]
                ).map((item) => {
                  const active = themePref === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => selectTheme(item.key)}
                      className={`px-2.5 py-1 text-[11px] font-black uppercase tracking-wide transition-colors cursor-pointer ${
                        active
                          ? "bg-white text-[#12151C]"
                          : "text-[#9CA3AF] hover:text-white"
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </header>

        {/* ====================================================================
            MAIN CONTENT CONTAINER
           ==================================================================== */}
        <main className="max-w-7xl mx-auto px-4 md:px-6 py-6 md:py-8 space-y-8">
          {/* Top 4-Card Network KPI Strip */}
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {/* KPI 1: Active Nodes */}
            <div className={`border-2 p-4 ${cardSurface}`}>
              <div className="flex items-center gap-2 mb-2">
                <span
                  className={`w-2.5 h-2.5 ${
                    onlineNodes.length > 0 ? "bg-[#22DF79]" : "bg-[#64748B]"
                  }`}
                />
                <span
                  className={`text-[11px] font-extrabold uppercase tracking-wider ${mutedText}`}
                >
                  Active Nodes
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-2 flex-wrap">
                <p className="text-3xl font-black tracking-tight">
                  {String(onlineNodes.length).padStart(2, "0")}
                  <span className={`text-lg font-extrabold ${mutedText}`}>
                    /{String(nodes.length).padStart(2, "0")}
                  </span>
                </p>
                <span
                  className={`px-2 py-0.5 text-[10px] font-black uppercase ${
                    onlineNodes.length === nodes.length
                      ? "bg-[#22DF79] text-[#12151C]"
                      : onlineNodes.length > 0
                      ? "bg-[#FFE033] text-[#12151C]"
                      : "bg-[#64748B] text-white"
                  }`}
                >
                  {onlineNodes.length === nodes.length
                    ? "ALL LIVE"
                    : onlineNodes.length > 0
                    ? "PARTIAL"
                    : "STANDBY"}
                </span>
              </div>
            </div>

            {/* KPI 2: Sector Status */}
            <div className={`border-2 p-4 ${cardSurface}`}>
              <div className="flex items-center gap-2 mb-2">
                <span
                  className={`w-2.5 h-2.5 ${
                    floodedNodes.length > 0
                      ? "bg-[#F43F5E] animate-ping"
                      : "bg-[#22A8F0]"
                  }`}
                />
                <span
                  className={`text-[11px] font-extrabold uppercase tracking-wider ${mutedText}`}
                >
                  Sector Status
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-2 flex-wrap">
                <p
                  className={`text-2xl font-black tracking-tight ${
                    floodedNodes.length > 0 ? "text-[#F43F5E]" : ""
                  }`}
                >
                  {floodedNodes.length > 0 ? "FLOOD ALERT" : "NOMINAL"}
                </p>
                <span
                  className={`px-2 py-0.5 text-[10px] font-black uppercase ${
                    floodedNodes.length > 0
                      ? "bg-[#F43F5E] text-white"
                      : "bg-[#22A8F0] text-white"
                  }`}
                >
                  {floodedNodes.length}{" "}
                  {floodedNodes.length === 1 ? "ALERT" : "ALERTS"}
                </span>
              </div>
            </div>

            {/* KPI 3: Lowest Clearance Across Grid */}
            <div className={`border-2 p-4 ${cardSurface}`}>
              <div className="flex items-center gap-2 mb-2">
                <span className="w-2.5 h-2.5 bg-[#FFE033] border border-[#12151C]" />
                <span
                  className={`text-[11px] font-extrabold uppercase tracking-wider ${mutedText}`}
                >
                  Lowest Clearance
                </span>
              </div>
              <p className="text-2xl font-black tracking-tight">
                {lowestClearanceNode && lowestClearanceNode.distanceCm !== null
                  ? `${lowestClearanceNode.distanceCm.toFixed(1)} cm`
                  : "-- cm"}
              </p>
              <p className={`text-[11px] font-semibold mt-0.5 ${mutedText}`}>
                {lowestClearanceNode
                  ? `At ${lowestClearanceNode.id} · Alert ≤ ${FLOOD_THRESHOLD_CM} cm`
                  : `Alert trigger ≤ ${FLOOD_THRESHOLD_CM} cm`}
              </p>
            </div>

            {/* KPI 4: Selected Node Radio Link */}
            <div className={`border-2 p-4 ${cardSurface}`}>
              <div className="flex items-center gap-2 mb-2">
                <span className="w-2.5 h-2.5 bg-[#9333EA]" />
                <span
                  className={`text-[11px] font-extrabold uppercase tracking-wider ${mutedText}`}
                >
                  LoRa Telemetry ({selectedNode.id})
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-2 flex-wrap">
                <p className="text-2xl font-black tracking-tight">
                  {selectedNode.online && selectedNode.rssi !== null
                    ? `${selectedNode.rssi} dBm`
                    : "STANDBY"}
                </p>
                <span
                  className={`px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                    isDark
                      ? "bg-[#252E3F] text-[#F8FAFC]"
                      : "bg-[#12151C] text-white"
                  }`}
                >
                  915 MHz LoRa
                </span>
              </div>
            </div>
          </section>

          {/* ==================================================================
              MAIN DASHBOARD GRID (8-Col Map + 4-Col Multi-Node Sidebar)
             ================================================================== */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left 8 Columns: Interactive Multi-Node Google Map */}
            <div className={`lg:col-span-8 border-2 overflow-hidden ${cardSurface}`}>
              {/* Clean Dark Map Header Bar (No individual node buttons) */}
              <div
                className={`${headerBar} px-4 py-2.5 flex flex-wrap items-center justify-between gap-2`}
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-white text-xs font-black uppercase tracking-wider">
                    RGV Flood Map
                  </span>
                  <span className="bg-[#22A8F0] text-[#12151C] px-2 py-0.5 text-[10px] font-black uppercase">
                    Live · 2s Poll
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={fitAllNodesOnMap}
                    className="px-2.5 py-1 text-[11px] font-extrabold uppercase bg-[#2A3140] text-white hover:bg-[#374151] cursor-pointer"
                  >
                    FIT ALL
                  </button>
                  <button
                    type="button"
                    onClick={resetMapView}
                    className="px-2.5 py-1 text-[11px] font-extrabold uppercase bg-[#2A3140] text-white hover:bg-[#374151] cursor-pointer"
                  >
                    RGV
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setMapType((prev) =>
                        prev === "roadmap" ? "hybrid" : "roadmap"
                      )
                    }
                    className={`px-2.5 py-1 text-[11px] font-black uppercase cursor-pointer ${
                      mapType === "hybrid"
                        ? "bg-[#22A8F0] text-[#12151C]"
                        : "bg-[#2A3140] text-white hover:bg-[#374151]"
                    }`}
                  >
                    {mapType === "hybrid" ? "STREET" : "SAT"}
                  </button>
                </div>
              </div>

              {/* Map Canvas */}
              <div className="relative h-[480px] sm:h-[580px] w-full">
                {loadError && (
                  <div className="h-full flex items-center justify-center text-[#F43F5E] font-bold text-lg uppercase">
                    Err: Map Link Severed
                  </div>
                )}

                {!isLoaded && (
                  <div className="h-full flex flex-col items-center justify-center gap-3">
                    <div className="w-8 h-8 border-4 border-[#22A8F0] border-t-transparent rounded-full animate-spin" />
                    <p
                      className={`text-xs font-extrabold uppercase tracking-wider ${mutedText}`}
                    >
                      Loading Flood Map Telemetry...
                    </p>
                  </div>
                )}

                {isLoaded && mapReady && (
                  <GoogleMap
                    key={`valleyflow-map-${resolvedTheme}`}
                    mapContainerStyle={mapContainerStyle}
                    zoom={12}
                    center={RGV_CENTER}
                    onLoad={(map) => {
                      mapRef.current = map;
                    }}
                    onUnmount={() => {
                      mapRef.current = null;
                    }}
                    options={{
                      styles:
                        mapType === "roadmap"
                          ? isDark
                            ? darkMapStyle
                            : lightMapStyle
                          : undefined,
                      mapTypeId: mapType,
                      disableDefaultUI: false,
                      streetViewControl: false,
                      mapTypeControl: false,
                      fullscreenControl: true,
                    }}
                  >
                    {/* Render One Pin Per Deployed Node */}
                    {nodes.map((node) => {
                      const flooded = isNodeFlooded(node);
                      const isSelected = node.id === selectedNode.id;
                      const isOpen = openInfoNodeId === node.id;

                      return (
                        <OverlayView
                          key={node.id}
                          position={{ lat: node.lat, lng: node.lng }}
                          mapPaneName={OverlayView.OVERLAY_MOUSE_TARGET}
                          getPixelPositionOffset={() => ({ x: -38, y: -16 })}
                        >
                          <button
                            type="button"
                            onClick={() => handleMarkerClick(node)}
                            aria-label={`Open ${node.id} telemetry`}
                            className="group flex flex-col items-center cursor-pointer bg-transparent border-0 p-0 focus:outline-none"
                            style={{ width: "76px" }}
                          >
                            <div
                              key={clickAnimKeys[node.id] ?? 0}
                              className="valleyflow-node-spring flex items-center justify-center"
                              style={{
                                width: isSelected ? "24px" : "20px",
                                height: isSelected ? "24px" : "20px",
                                backgroundColor: flooded
                                  ? "#F43F5E"
                                  : isOpen || isSelected
                                  ? "#22A8F0"
                                  : node.online
                                  ? "#22DF79"
                                  : "#FFE033",
                                border: "2.5px solid #12151C",
                                boxShadow: "3px 3px 0px #12151C",
                              }}
                            >
                              <div
                                style={{
                                  width: "6px",
                                  height: "6px",
                                  backgroundColor: "#12151C",
                                }}
                              />
                            </div>
                            <span
                              className={`mt-1.5 px-1.5 py-0.5 font-mono text-[10px] font-black tracking-wider border whitespace-nowrap ${
                                isSelected
                                  ? "bg-[#FFE033] text-[#12151C] border-[#12151C]"
                                  : "bg-[#12151C] text-white border-white"
                              }`}
                            >
                              {node.id}
                            </span>
                          </button>
                        </OverlayView>
                      );
                    })}

                    {/* Dynamic InfoWindow for Clicked Node */}
                    {openInfoNode && (
                      <InfoWindow
                        position={{
                          lat: openInfoNode.lat,
                          lng: openInfoNode.lng,
                        }}
                        onCloseClick={() => setOpenInfoNodeId(null)}
                      >
                        <div className="bg-white border-2 border-[#12151C] text-[#12151C] max-w-[265px] shadow-[4px_4px_0px_#12151C] overflow-hidden">
                          <div className="bg-[#12151C] text-white px-3 py-1.5 flex items-center justify-between gap-2">
                            <span className="text-[11px] font-black uppercase tracking-wider">
                              {openInfoNode.id} TELEMETRY
                            </span>
                            <span
                              className={`px-1.5 py-0.5 text-[9px] font-black uppercase ${
                                isNodeFlooded(openInfoNode)
                                  ? "bg-[#F43F5E] text-white"
                                  : openInfoNode.online
                                  ? "bg-[#22DF79] text-[#12151C]"
                                  : "bg-[#64748B] text-white"
                              }`}
                            >
                              {isNodeFlooded(openInfoNode)
                                ? "ALERT"
                                : openInfoNode.online
                                ? "ONLINE"
                                : "OFFLINE"}
                            </span>
                          </div>

                          <div className="p-3 space-y-2.5 text-xs">
                            <div>
                              <p className="text-[10px] font-extrabold uppercase text-[#525B6B]">
                                Sector Location
                              </p>
                              <p className="font-bold text-[#12151C]">
                                {openInfoNode.locationName}
                              </p>
                            </div>

                            <div>
                              <p className="text-[10px] font-extrabold uppercase text-[#525B6B]">
                                Water Level Distance
                              </p>
                              <p className="font-extrabold text-[#12151C] bg-[#F2F3EE] border border-[#12151C] px-2 py-1.5 mt-1">
                                {formatWaterLevel(openInfoNode)}
                              </p>
                            </div>

                            <div>
                              <p className="text-[10px] font-extrabold uppercase text-[#525B6B]">
                                Live Timestamp
                              </p>
                              <p className="font-bold text-[#0284C7]">
                                {currentTimestamp}
                              </p>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleExportPDF(openInfoNode)}
                              className="w-full py-2 px-3 bg-[#FFE033] hover:brightness-95 text-[#12151C] font-black uppercase tracking-wider border-2 border-[#12151C] cursor-pointer"
                            >
                              Save Report (PDF)
                            </button>
                          </div>
                        </div>
                      </InfoWindow>
                    )}
                  </GoogleMap>
                )}
              </div>
            </div>

            {/* Right 4 Columns: Deployed Nodes Roster, Active Inspector, Alerts & Host CTA */}
            <div className="lg:col-span-4 flex flex-col gap-5">
              {/* 1. Deployed Nodes Switcher Roster */}
              <div className={`border-2 overflow-hidden ${cardSurface}`}>
                <div
                  className={`${headerBar} px-4 py-2 flex items-center justify-between`}
                >
                  <span className="text-white text-xs font-black uppercase tracking-wider">
                    Deployed Nodes ({nodes.length})
                  </span>
                  <span className="font-mono text-[10px] font-bold uppercase text-[#9CA3AF]">
                    SELECT DRAIN
                  </span>
                </div>

                <div
                  className={`divide-y-2 ${
                    isDark ? "divide-[#334155]" : "divide-[#CBD5E1]"
                  }`}
                >
                  {nodes.map((node) => {
                    const active = node.id === selectedNode.id;
                    const flooded = isNodeFlooded(node);
                    return (
                      <button
                        key={node.id}
                        type="button"
                        onClick={() => focusNodeOnMap(node)}
                        className={`w-full text-left px-4 py-3 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                          active
                            ? isDark
                              ? "bg-[#1E2532]"
                              : "bg-[#F2F3EE]"
                            : isDark
                            ? "hover:bg-white/5"
                            : "hover:bg-black/5"
                        }`}
                      >
                        <div className="min-w-0 flex items-center gap-2.5">
                          <span
                            className={`w-2.5 h-2.5 shrink-0 ${
                              flooded
                                ? "bg-[#F43F5E]"
                                : node.online
                                ? "bg-[#22DF79]"
                                : "bg-[#64748B]"
                            }`}
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-xs font-black uppercase">
                                {node.id}
                              </span>
                              {active && (
                                <span className="px-1.5 py-0.5 text-[9px] font-black uppercase bg-[#12151C] text-white">
                                  VIEWING
                                </span>
                              )}
                            </div>
                            <p className={`text-[11px] truncate ${mutedText}`}>
                              {node.shortLabel}
                            </p>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <p className="font-mono text-xs font-black">
                            {node.online && node.valid && node.distanceCm !== null
                              ? `${node.distanceCm.toFixed(0)} cm`
                              : "-- cm"}
                          </p>
                          <p
                            className={`font-mono text-[10px] font-bold uppercase ${
                              flooded
                                ? "text-[#F43F5E]"
                                : node.online
                                ? "text-[#22DF79]"
                                : mutedText
                            }`}
                          >
                            {flooded
                              ? "FLOOD"
                              : node.online
                              ? `${node.rssi ?? "--"} dBm`
                              : "OFFLINE"}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2. Selected Node Telemetry Detail Card */}
              <div className={`border-2 overflow-hidden ${cardSurface}`}>
                <div className="p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2 py-0.5 font-mono text-[11px] font-black uppercase bg-[#FFE033] text-[#12151C] border-2 border-[#12151C]">
                      {selectedNode.id}
                    </span>
                    <span
                      className={`font-mono text-[11px] font-bold uppercase ${mutedText}`}
                    >
                      {selectedNode.online
                        ? "LORA · SEALED"
                        : "AWAITING PACKET"}
                    </span>
                  </div>

                  <div>
                    <h2 className="text-lg font-black leading-snug">
                      {selectedNode.locationName}
                    </h2>
                    <p className={`text-xs font-semibold mt-0.5 ${mutedText}`}>
                      {currentTimestamp || "Syncing clock..."}
                    </p>
                  </div>

                  {/* Water Level Meter */}
                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className={`font-bold ${mutedText}`}>
                        Drain Water Rise
                      </span>
                      <span className="font-mono font-black">
                        {selectedNode.online &&
                        selectedNode.valid &&
                        selectedNode.distanceCm !== null
                          ? `${(selectedNode.distanceCm / 100).toFixed(2)} m clear`
                          : "No reading"}
                      </span>
                    </div>
                    <SegmentedProgressBar
                      progress={selectedFillRatio}
                      fillClass={
                        selectedIsFlooded
                          ? "bg-[#F43F5E]"
                          : selectedNode.online
                          ? "bg-[#22A8F0]"
                          : "bg-[#94A3B8]"
                      }
                      isDark={isDark}
                    />
                  </div>

                  <div className="flex gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => focusNodeOnMap(selectedNode)}
                      className={`flex-1 py-2 text-xs font-black uppercase border-2 cursor-pointer transition-colors ${
                        isDark
                          ? "bg-[#1E2532] border-[#334155] text-white hover:bg-[#273142]"
                          : "bg-[#F6F7F9] border-[#12151C] text-[#12151C] hover:bg-[#E5E7EB]"
                      }`}
                    >
                      Locate Pin
                    </button>
                    <button
                      type="button"
                      onClick={() => handleExportPDF(selectedNode)}
                      className="flex-1 py-2 text-xs font-black uppercase bg-[#FFE033] text-[#12151C] border-2 border-[#12151C] hover:brightness-95 cursor-pointer"
                    >
                      Export PDF
                    </button>
                  </div>
                </div>

                {/* Dark Footer Bar */}
                <div
                  className={`${headerBar} px-4 py-2.5 flex items-center justify-between gap-2`}
                >
                  <span className="text-white font-mono text-[10px] font-bold truncate">
                    {selectedNode.hardware}
                  </span>
                  <span
                    className={`px-2 py-0.5 text-[10px] font-black uppercase shrink-0 ${
                      selectedIsFlooded
                        ? "bg-[#F43F5E] text-white"
                        : selectedNode.online
                        ? "bg-[#22DF79] text-[#12151C]"
                        : "bg-[#64748B] text-white"
                    }`}
                  >
                    {selectedIsFlooded
                      ? "FLOODED"
                      : selectedNode.online
                      ? "NOMINAL"
                      : "OFFLINE"}
                  </span>
                </div>
              </div>

              {/* 3. Multi-Node Flood Alerts Card */}
              <div className={`border-2 overflow-hidden ${cardSurface}`}>
                <div
                  className={`${headerBar} px-4 py-2 flex items-center justify-between`}
                >
                  <span className="text-white text-xs font-black uppercase tracking-wider">
                    Live Flood Alerts
                  </span>
                  <span
                    className={`px-2 py-0.5 text-[10px] font-black uppercase ${
                      floodedNodes.length > 0
                        ? "bg-[#F43F5E] text-white"
                        : "bg-[#22DF79] text-[#12151C]"
                    }`}
                  >
                    SYS.ALRT
                  </span>
                </div>

                <div className="p-4 space-y-2">
                  {floodedNodes.length > 0 ? (
                    floodedNodes.map((alertNode) => (
                      <button
                        key={alertNode.id}
                        type="button"
                        onClick={() => focusNodeOnMap(alertNode)}
                        className="w-full p-3 border-2 border-[#12151C] bg-[#F43F5E] text-white text-left font-mono text-xs font-extrabold uppercase leading-relaxed cursor-pointer hover:brightness-95"
                      >
                        WARNING: HIGH WATER AT {alertNode.id}
                        <br />
                        CLEARANCE: {alertNode.distanceCm?.toFixed(1)} CM · TAP TO
                        LOCATE →
                      </button>
                    ))
                  ) : (
                    <div
                      className={`p-4 border-2 text-center text-xs font-extrabold uppercase leading-relaxed ${subtleSurface} ${mutedText}`}
                    >
                      All {nodes.length} monitored drains nominal.
                      <br />
                      No active flash flood warnings in sector.
                    </div>
                  )}
                </div>
              </div>

              {/* 4. Neighborhood Gateway Host Callout */}
              <Link
                href="/adopt"
                className="relative block bg-[#FFE033] text-[#12151C] border-2 border-[#12151C] shadow-[4px_4px_0px_#12151C] p-5 transition-transform hover:-translate-y-0.5"
              >
                <span className="absolute -top-3 right-3 bg-white text-[#12151C] border-2 border-[#12151C] px-2 py-0.5 text-[10px] font-black uppercase">
                  HOME GATEWAY
                </span>
                <p className="text-[11px] font-extrabold uppercase tracking-wider">
                  Host A Neighborhood Gateway
                </p>
                <div className="mt-1 flex items-center justify-between gap-3">
                  <p className="text-lg font-black uppercase leading-tight">
                    Want Your Neighborhood Monitored?
                  </p>
                  <span className="w-9 h-9 bg-[#12151C] text-white flex items-center justify-center font-black text-lg shrink-0">
                    →
                  </span>
                </div>
              </Link>
            </div>
          </div>

          {/* ==================================================================
              MISSION STATEMENT & V2.1 HARDWARE ARCHITECTURE SECTION
             ================================================================== */}
          <section
            ref={visionRef}
            className={`border-2 overflow-hidden transition-all duration-300 ${cardSurface} ${
              isVisionInView
                ? "translate-y-0 opacity-100"
                : "translate-y-3 opacity-95"
            }`}
          >
            <div
              className={`${headerBar} px-5 py-3 flex flex-wrap items-center justify-between gap-2`}
            >
              <div className="flex items-center gap-3">
                <span className="text-white text-xs font-black uppercase tracking-wider">
                  Mission &amp; Manifesto
                </span>
                <span className="bg-[#FFE033] text-[#12151C] px-2 py-0.5 text-[10px] font-black uppercase">
                  Open Source
                </span>
              </div>
              <span
                className={`font-mono text-[11px] font-bold uppercase tracking-wider ${
                  isVisionInView ? "text-[#22DF79]" : "text-[#9CA3AF]"
                }`}
              >
                {isVisionInView ? "● READING" : "READ_ME"}
              </span>
            </div>

            <div className="max-w-4xl mx-auto px-6 py-8 md:px-10 md:py-12">
              <h2 className="text-3xl md:text-4xl font-black uppercase tracking-tight pb-4 border-b-2 border-current">
                The Vision Behind ValleyFlow
              </h2>

              <blockquote className="my-8 bg-[#FFE033] text-[#12151C] border-2 border-[#12151C] shadow-[4px_4px_0px_#12151C] p-5 md:p-6 text-xl md:text-2xl font-black uppercase leading-snug">
                &ldquo;We are hosts for ideas to live and prosper in our
                world.&rdquo;
              </blockquote>

              <div className="space-y-6 text-base md:text-lg leading-relaxed">
                <p>
                  In the Rio Grande Valley (RGV), our flat, low-lying river
                  delta terrain makes gravitational runoff naturally sluggish.
                  Combined with widespread illegal dumping that compromises our
                  infrastructure, we face severe and persistent flash
                  flooding—sometimes seeing up to 21 inches of rain. At the same
                  time, we face a crippling drought, relying heavily on the
                  shared waters of the Rio Bravo.
                </p>

                <p>
                  I realized I didn&apos;t have the resources to overhaul the
                  city&apos;s infrastructure, so I started smaller:{" "}
                  <span className="bg-[#F43F5E] text-white px-2 py-0.5 font-extrabold uppercase">
                    flood-prone neighborhood drains
                  </span>
                  .
                </p>

                {/* V2.1 Hardware Spec Sub-Card */}
                <div className={`my-8 border-2 overflow-hidden ${subtleSurface}`}>
                  <div
                    className={`${headerBar} px-4 py-2 flex items-center justify-between`}
                  >
                    <span className="text-white text-xs font-black uppercase tracking-wider">
                      Architecture &amp; Implementation (V2.1)
                    </span>
                    <span className="bg-[#22A8F0] text-[#12151C] px-2 py-0.5 text-[10px] font-black uppercase">
                      HARDWARE.SPEC
                    </span>
                  </div>

                  <div className="p-5 md:p-6 space-y-4">
                    <p className="text-sm md:text-base leading-relaxed">
                      ValleyFlow V2.1 deploys completely sealed, battery-powered
                      monitors tucked out of sight inside neighborhood storm
                      drains—with zero solar panels and nothing piercing the
                      manhole lid. Each node uses an IP67{" "}
                      <span className="font-extrabold underline decoration-2 decoration-[#22A8F0]">
                        DFRobot A02YYUW ultrasonic sensor
                      </span>{" "}
                      switched by a zero-drain MOSFET power gate to measure
                      rising water levels, then beams sub-GHz 915 MHz LoRa
                      packets to a single central neighborhood gateway that
                      streams live telemetry to this dashboard.
                    </p>

                    <div className="flex flex-wrap gap-2">
                      {[
                        "1+ Yr 18650 Battery",
                        "XIAO ESP32-C3",
                        "Wio-SX1262 915 MHz LoRa",
                        "A02YYUW IP67 Probe",
                        "Custom KiCad PCB",
                        "Central DIY Gateway",
                      ].map((spec) => (
                        <span
                          key={spec}
                          className={`px-2.5 py-1 font-mono text-xs font-bold border ${
                            isDark
                              ? "bg-[#161B24] border-[#334155] text-[#F8FAFC]"
                              : "bg-white border-[#12151C] text-[#12151C]"
                          }`}
                        >
                          {spec}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <p>
                  This project is bigger than me. It is an entirely open-source
                  movement to prove that we are not limited by our resources or
                  education. By gathering this data and leaving my work open, I
                  aim to inspire the next generation—like my sibling aspiring to
                  enter civil engineering—to tackle our community&apos;s
                  infrastructure, flooding, and drought issues. We will get the
                  ball rolling so our community can prosper.
                </p>
              </div>

              <div
                className={`mt-10 pt-6 border-t-2 border-dashed ${
                  isDark ? "border-[#334155]" : "border-[#CBD5E1]"
                }`}
              >
                <a
                  href="https://github.com/Jaaztillo"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex items-center gap-3 px-5 py-3 text-xs font-black uppercase tracking-wider border-2 transition-transform hover:-translate-y-0.5 ${
                    isDark
                      ? "bg-[#22DF79] text-[#12151C] border-[#22DF79]"
                      : "bg-[#12151C] text-white border-[#12151C] shadow-[4px_4px_0px_#22A8F0]"
                  }`}
                >
                  <svg
                    className="w-5 h-5"
                    fill="currentColor"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      fillRule="evenodd"
                      d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
                      clipRule="evenodd"
                    />
                  </svg>
                  <span>View Open-Source Repo on GitHub →</span>
                </a>
              </div>
            </div>
          </section>
        </main>
      </div>
    </>
  );
}