"use client"; // This tells Next.js this is an interactive browser component

import { useState, useEffect, useRef } from "react";

import {
  GoogleMap,
  useLoadScript,
  OverlayView,
  InfoWindow,
} from "@react-google-maps/api";

import Link from "next/link";
import Logo from "@/app/components/Logo";

// Explicit TypeScript Interface for Drainage Monitoring Nodes
interface NodeData {
  id: string;
  locationName: string;
  lat: number;
  lng: number;
  waterLevel: string;
  hardware: string;
  status: string;
}

const mapContainerStyle = {
  width: "100%",
  height: "100%",
  borderRadius: "0px",
};

// Location on Center of Edinburg
const center = {
  lat: 26.275617742354836,
  lng: -98.14544545252508,
};

// Maximalist Retro "Synthwave/Terminal" Map Style
const retroMapStyle = [
  { elementType: "geometry", stylers: [{ color: "#09090b" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#000000" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#a1a1aa" }] },
  {
    featureType: "administrative.locality",
    elementType: "labels.text.fill",
    stylers: [{ color: "#fde047" }],
  },
  {
    featureType: "road",
    elementType: "geometry",
    stylers: [{ color: "#ec4899" }],
  },
  {
    featureType: "road",
    elementType: "geometry.stroke",
    stylers: [{ color: "#be185d" }],
  },
  {
    featureType: "road.highway",
    elementType: "geometry",
    stylers: [{ color: "#fde047" }],
  },
  {
    featureType: "water",
    elementType: "geometry",
    stylers: [{ color: "#06b6d4" }],
  },
  {
    featureType: "water",
    elementType: "labels.text.fill",
    stylers: [{ color: "#000000" }],
  },
];

export default function Home() {
  const { isLoaded, loadError } = useLoadScript({
    googleMapsApiKey: "AIzaSyDsRzp3mPL_m82UztfWae6UH4sGLgNdC4I", // Replace in production
  });

  // Node and telemetry state
  const [isNodeOpen, setIsNodeOpen] = useState<boolean>(false);
  const [currentTimestamp, setCurrentTimestamp] = useState<string>("");

  // Interactive node animation states
  const [isHovered, setIsHovered] = useState<boolean>(false);
  const [nodeClickAnimationKey, setNodeClickAnimationKey] =
    useState<number>(0);
  const [mapReady, setMapReady] = useState<boolean>(false);

  // Scroll detection state for the Read_Me / Vision section
  const [isVisionInView, setIsVisionInView] = useState<boolean>(false);
  const visionRef = useRef<HTMLDivElement | null>(null);

  const FLOOD_THRESHOLD_CM = 40.0; // Alert triggers if water rises within 40 cm of sensor

  const [liveData, setLiveData] = useState<{
    distanceCm: number | null;
    valid: boolean;
    online: boolean;
    rssi: number | null;
  }>({
    distanceCm: null,
    valid: false,
    online: false,
    rssi: null,
  });

  useEffect(() => {
    const fetchTelemetry = async () => {
      try {
        const res = await fetch("/api/telemetry", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        setLiveData({
          distanceCm: data.distanceCm,
          valid: data.valid,
          online: data.online,
          rssi: data.rssi,
        });
      } catch (err) {
        console.error("Telemetry poll failed:", err);
      }
    };

    fetchTelemetry();
    const poll = setInterval(fetchTelemetry, 2000);
    return () => clearInterval(poll);
  }, []);

  // Determine flood alert state
  const isFloodAlert =
    liveData.online &&
    liveData.valid &&
    liveData.distanceCm !== null &&
    liveData.distanceCm <= FLOOD_THRESHOLD_CM;

  useEffect(() => {
    // Force map remount when returning via Next.js router
    setMapReady(false);
    const timer = setTimeout(() => setMapReady(true), 50);

    // Live date & time update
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
    // Scroll observer for the Vision section
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsVisionInView(entry.isIntersecting);
      },
      { threshold: 0.15 }
    );

    if (visionRef.current) {
      observer.observe(visionRef.current);
    }

    return () => observer.disconnect();
  }, []);

  // Function to generate and save PDF telemetry report using browser print
  const handleExportPDF = (node: NodeData) => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>ValleyFlow_Telemetry_Report_${Date.now()}</title>
          <style>
            body { font-family: 'Courier New', Courier, monospace; background: #fff; color: #000; padding: 40px; margin: 0; }
            .header { border-bottom: 5px solid #000; padding-bottom: 15px; margin-bottom: 25px; }
            .title { font-size: 32px; font-weight: 900; text-transform: uppercase; letter-spacing: -1px; }
            .subtitle { font-size: 14px; font-weight: bold; margin-top: 5px; color: #333; }
            .box { border: 4px solid #000; padding: 25px; margin-top: 20px; background: #f8f8f8; box-shadow: 8px 8px 0px #000; }
            .label { font-weight: 900; text-transform: uppercase; font-size: 12px; color: #555; margin-top: 15px; }
            .value { font-size: 22px; font-weight: 900; text-transform: uppercase; margin-top: 4px; color: #000; }
            .status-tag { display: inline-block; background: #000; color: #fff; padding: 4px 10px; font-weight: bold; margin-top: 5px; }
            .footer { margin-top: 50px; font-size: 11px; border-top: 2px dashed #000; padding-top: 15px; }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="title">VALLEYFLOW // TELEMETRY REPORT</div>
            <div class="subtitle">RIO GRANDE VALLEY REAL-TIME FLOOD MONITORING NETWORK</div>
          </div>

          <div style="font-weight: bold;">TIMESTAMP: ${currentTimestamp}</div>
          <div style="font-weight: bold; margin-top: 5px;">REPORT ID: VF-NODE-01-${Math.floor(1000 + Math.random() * 9000)}</div>

          <div class="box">
            <div class="label" style="margin-top:0;">Node Sector / Location</div>
            <div class="value">${node.locationName}</div>
            <div style="font-size: 14px; font-weight: bold;">Coordinates: ${node.lat}° N, ${node.lng}° W</div>

            <div class="label">Hardware Stack</div>
            <div class="value">${node.hardware}</div>

            <div class="label">Current Water Level Telemetry</div>
            <div class="value">${node.waterLevel}</div>

            <div class="label">System Operational Status</div>
            <div><span class="status-tag">${node.status}</span></div>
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

    setTimeout(() => {
      printWindow.print();
    }, 250);
  };

  // Dynamic node telemetry object updated from live polling
  const activeNodeData: NodeData = {
    id: "NODE-01",
    locationName: "Edinburg, TX (Curb Inlet Sector 1)",
    lat: 26.275610527146238,
    lng: -98.14544277031621,
    waterLevel: !liveData.online
      ? "OFFLINE // NO SIGNAL"
      : !liveData.valid || liveData.distanceCm === null
      ? "OUT OF RANGE / NO ECHO"
      : `${(liveData.distanceCm / 100).toFixed(2)} m (${liveData.distanceCm.toFixed(1)} cm) // ${
          isFloodAlert ? "FLOOD WARNING" : "NOMINAL"
        }`,
    hardware: "ESP32C3 + JSN-SR04T Ultrasonic Sensor",
    status: liveData.online
      ? `ONLINE (${liveData.rssi ?? "--"} dBm)`
      : "OFFLINE / AWAITING PACKET",
  };

  // Toggle telemetry popup and replay the spring animation on every click
  const handleNodeClick = () => {
    setNodeClickAnimationKey((prev) => prev + 1);
    setIsNodeOpen((prev) => !prev);
  };

  return (
    <>
      {/* Spring animation for the map node */}
      <style jsx global>{`
        @keyframes valleyflowNodeSpring {
          0% {
            transform: scale(1);
          }

          18% {
            transform: scale(1.55);
          }

          38% {
            transform: scale(0.78);
          }

          58% {
            transform: scale(1.22);
          }

          76% {
            transform: scale(0.94);
          }

          90% {
            transform: scale(1.06);
          }

          100% {
            transform: scale(1);
          }
        }

        .valleyflow-node-spring {
          animation: valleyflowNodeSpring 480ms
            cubic-bezier(0.22, 1.4, 0.36, 1) both;
          will-change: transform;
        }

        @media (prefers-reduced-motion: reduce) {
          .valleyflow-node-spring {
            animation-duration: 1ms;
          }
        }
      `}</style>

      {/* Grid background pattern for that maximalist retro blueprint feel */}
      <main className="min-h-screen bg-[#09090b] bg-[linear-gradient(to_right,#333_1px,transparent_1px),linear-gradient(to_bottom,#333_1px,transparent_1px)] bg-[size:32px_32px] text-white p-4 md:p-8 font-sans selection:bg-yellow-400 selection:text-black">
        <div className="max-w-7xl mx-auto space-y-12">
          {/* Header Section with Integrated Logo Component */}
          <header className="relative flex flex-col xl:flex-row justify-between items-start xl:items-end gap-6 pt-6 pb-8 border-b-4 border-white">
            {/* Left Side: Title & Logo */}
            <div className="relative z-10">
              <Logo />

              <div className="mt-4 inline-block bg-black border-2 border-cyan-400 px-4 py-2 shadow-[4px_4px_0px_#06b6d4]">
                <p className="font-mono text-cyan-400 text-sm md:text-base font-bold uppercase tracking-widest">
                  &gt; RGV Real-Time Flood Monitoring_
                </p>
              </div>
            </div>

            {/* Right Side: Action Buttons (Stacked Layout) */}
            <div className="flex flex-col items-stretch md:items-end gap-4 w-full xl:w-auto">
              {/* TOP: Monitor Button */}
              <Link
                href="/adopt"
                className="group relative inline-flex items-center justify-center px-6 py-4 font-black uppercase tracking-widest text-black bg-yellow-400 border-4 border-white transition-all shadow-[6px_6px_0px_#ffffff] hover:translate-x-1 hover:translate-y-1 hover:shadow-[2px_2px_0px_#ffffff] w-full"
              >
                Monitor A Drain
                <svg
                  className="w-5 h-5 ml-3"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="square"
                    strokeLinejoin="miter"
                    strokeWidth={3}
                    d="M14 5l7 7m0 0l-7 7m7-7H3"
                  />
                </svg>
              </Link>

              {/* BOTTOM: Inventory & Donate Side-by-Side */}
              <div className="flex flex-col sm:flex-row gap-4 w-full md:w-auto">
                {/* Inventory Button */}
                <Link
                  href="/inventory"
                  className="flex-1 group relative inline-flex items-center justify-center px-6 py-4 font-black uppercase tracking-widest text-black bg-cyan-400 border-4 border-white transition-all shadow-[6px_6px_0px_#ffffff] hover:translate-x-1 hover:translate-y-1 hover:shadow-[2px_2px_0px_#ffffff]"
                >
                  Inventory
                  <svg
                    className="w-5 h-5 ml-3"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={3}
                  >
                    <path
                      strokeLinecap="square"
                      strokeLinejoin="miter"
                      d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4"
                    />
                  </svg>
                </Link>

                {/* Donate Button */}
                <Link
                  href="/donate"
                  className="flex-1 group relative inline-flex items-center justify-center px-6 py-4 font-black uppercase tracking-widest text-black bg-green-400 border-4 border-white transition-all shadow-[6px_6px_0px_#ffffff] hover:translate-x-1 hover:translate-y-1 hover:shadow-[2px_2px_0px_#ffffff]"
                >
                  Donate
                  <svg
                    className="w-6 h-6 ml-3"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={3}
                  >
                    <path
                      strokeLinecap="square"
                      strokeLinejoin="miter"
                      d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                </Link>
              </div>
            </div>
          </header>

          {/* Main Dashboard Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 relative z-10">
            {/* Map Area */}
            <div className="lg:col-span-8 bg-black border-4 border-white h-[600px] shadow-[12px_12px_0px_#06b6d4] relative p-2 transition-all duration-300 hover:-translate-y-2 hover:shadow-[18px_18px_0px_#06b6d4]">
              {loadError && (
                <div className="h-full flex items-center justify-center text-pink-500 font-mono font-bold text-xl uppercase">
                  Err: Map Link Severed
                </div>
              )}

              {!isLoaded && (
                <div className="h-full flex flex-col items-center justify-center gap-4 bg-black">
                  <p className="text-cyan-400 font-mono font-bold text-xl uppercase animate-pulse">
                    Loading_Telemetry...
                  </p>
                </div>
              )}

              {isLoaded && mapReady && (
                <GoogleMap
                  key="valleyflow-map-instance"
                  mapContainerStyle={mapContainerStyle}
                  zoom={11}
                  center={center}
                  options={{
                    styles: retroMapStyle,
                    disableDefaultUI: true,
                  }}
                >
                  {/* Animated clickable node */}
                  <OverlayView
                    position={{
                      lat: activeNodeData.lat,
                      lng: activeNodeData.lng,
                    }}
                    mapPaneName={OverlayView.OVERLAY_MOUSE_TARGET}
                    getPixelPositionOffset={() => ({
                      x: -16,
                      y: -16,
                    })}
                  >
                    <button
                      type="button"
                      onClick={handleNodeClick}
                      onMouseEnter={() => setIsHovered(true)}
                      onMouseLeave={() => setIsHovered(false)}
                      aria-label="Open node telemetry"
                      title="NODE-01"
                      className="group relative flex items-center justify-center"
                      style={{
                        width: "32px",
                        height: "32px",
                        padding: 0,
                        border: "none",
                        background: "transparent",
                        cursor: "pointer",
                        outline: "none",
                      }}
                    >
                      {/* Square node */}
                      <div
                        key={nodeClickAnimationKey}
                        className="valleyflow-node-spring"
                        style={{
                          width: "16px",
                          height: "16px",
                          backgroundColor: isNodeOpen
                            ? "#ec4899"
                            : "#fde047",
                          border: "2px solid #000000",
                          boxSizing: "border-box",
                          boxShadow: isNodeOpen
                            ? "0 0 12px rgba(236, 72, 153, 0.8)"
                            : "0 0 10px rgba(253, 224, 71, 0.55)",
                          transition:
                            "background-color 180ms ease, box-shadow 180ms ease",
                          transformOrigin: "center",
                          pointerEvents: "none",
                        }}
                      />

                      {/* Hover glow */}
                      <div
                        className="pointer-events-none absolute inset-0 border-2 border-yellow-300 opacity-0 transition-all duration-200 group-hover:scale-125 group-hover:opacity-100"
                        style={{
                          boxShadow:
                            "0 0 14px rgba(253, 224, 71, 0.55)",
                        }}
                      />
                    </button>
                  </OverlayView>

                  {/* Telemetry InfoWindow displayed when the node is clicked */}
                  {isNodeOpen && (
                    <InfoWindow
                      position={{
                        lat: activeNodeData.lat,
                        lng: activeNodeData.lng,
                      }}
                      onCloseClick={() => setIsNodeOpen(false)}
                    >
                      <div className="bg-black border-4 border-yellow-400 p-4 font-mono text-xs max-w-xs shadow-[6px_6px_0px_#fde047] text-white">
                        <div className="flex justify-between items-center border-b-2 border-yellow-400 pb-2 mb-3">
                          <span className="font-bold bg-yellow-400 text-black px-2 py-0.5 uppercase">
                            NODE_TELEMETRY
                          </span>

                          <button
                            onClick={() => setIsNodeOpen(false)}
                            className="text-yellow-400 hover:text-white font-bold px-1"
                          >
                            [X]
                          </button>
                        </div>

                        <div className="space-y-3">
                          <div>
                            <p className="text-gray-400 uppercase">
                              Sector Location:
                            </p>
                            <p className="text-xs font-bold text-white">
                              {activeNodeData.locationName}
                            </p>
                          </div>

                          <div>
                            <p className="text-gray-400 uppercase">
                              Water Level Distance:
                            </p>
                            <p className="text-sm font-bold text-cyan-400 bg-zinc-900 p-2 border border-cyan-400 mt-1">
                              {activeNodeData.waterLevel}
                            </p>
                          </div>

                          <div>
                            <p className="text-gray-400 uppercase">
                              Live Timestamp:
                            </p>
                            <p className="text-yellow-300 font-bold">
                              {currentTimestamp}
                            </p>
                          </div>

                          <button
                            onClick={() => handleExportPDF(activeNodeData)}
                            className="w-full mt-2 py-2 px-2 bg-cyan-400 hover:bg-cyan-300 text-black font-black uppercase tracking-wider border-2 border-black shadow-[3px_3px_0px_#ffffff] transition-all hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-[1px_1px_0px_#ffffff]"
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

            {/* Sidebar / Status Area */}
            <div className="lg:col-span-4 flex flex-col gap-8">
              {/* Status Card */}
              <div className="bg-black border-4 border-green-400 shadow-[8px_8px_0px_#4ade80] p-6 flex flex-col relative transition-all duration-300 hover:-translate-y-2 hover:shadow-[14px_14px_0px_#4ade80]">
                <div className="absolute top-0 right-0 bg-green-400 text-black px-2 py-1 font-mono font-bold text-xs uppercase border-b-4 border-l-4 border-black">
                  SYS.STAT
                </div>

                <div className="flex items-center gap-3 mb-6">
                  <div className="w-4 h-4 bg-green-400 animate-pulse border-2 border-black"></div>
                  <h2 className="text-xl font-black text-white uppercase tracking-widest">
                    Network
                  </h2>
                </div>

                <div className="flex items-end justify-between border-b-2 border-dashed border-gray-700 pb-4 mb-4">
                  <div>
                    <p className="text-xs text-gray-400 font-mono uppercase tracking-widest mb-1">
                      Active Nodes
                    </p>
                    <p className="text-5xl font-black text-green-400">
                      {liveData.online ? "01" : "00"}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="font-mono text-sm bg-white text-black px-2 py-1 font-bold">
                      ESP32C3
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between font-mono text-sm text-gray-400 uppercase">
                  <span>
                    Signal: <span className="text-white">Active Telemetry</span>
                  </span>
                  <span className="text-green-400">
                    {liveData.online ? "Online" : "Offline"}
                  </span>
                </div>
              </div>

              {/* Alert Card */}
              <div className="bg-black border-4 border-pink-500 shadow-[8px_8px_0px_#ec4899] p-6 flex flex-col flex-1 relative transition-all duration-300 hover:-translate-y-2 hover:shadow-[14px_14px_0px_#ec4899]">
                <div className="absolute top-0 right-0 bg-pink-500 text-black px-2 py-1 font-mono font-bold text-xs uppercase border-b-4 border-l-4 border-black">
                  SYS.ALRT
                </div>

                <div className="flex items-center gap-3 mb-4">
                  <h2 className="text-xl font-black text-white uppercase tracking-widest">
                    Alerts
                  </h2>
                </div>

                <div
                  className={`h-full flex items-center justify-center p-4 border-2 font-mono text-sm uppercase text-center leading-relaxed ${
                    isFloodAlert
                      ? "bg-pink-500 border-white text-black font-black animate-pulse"
                      : "bg-zinc-900 border-pink-500 text-pink-400"
                  }`}
                >
                  {isFloodAlert ? (
                    <>
                      WARNING: HIGH WATER DETECTED AT NODE-01! <br />
                      <br />
                      CLEARANCE: {liveData.distanceCm?.toFixed(1)} CM
                    </>
                  ) : (
                    <>
                      All systems nominal. <br />
                      <br />
                      No active flash flood warnings in sector.
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Mission Statement Section */}
          <section
            ref={visionRef}
            className={`relative bg-black border-4 transition-all duration-500 ease-out mt-20 p-8 md:p-12 ${
              isVisionInView
                ? "border-pink-500 shadow-[20px_20px_0px_#ec4899] translate-y-0 scale-[1.01]"
                : "border-white shadow-[12px_12px_0px_#ffffff] translate-y-6 opacity-90"
            }`}
          >
            <div
              className={`absolute -top-5 left-8 font-black uppercase px-4 py-1 text-sm font-mono border-2 border-black transition-all duration-300 ${
                isVisionInView
                  ? "bg-pink-500 text-black rotate-0 shadow-[4px_4px_0px_#ffffff]"
                  : "bg-yellow-400 text-black -rotate-2 shadow-[2px_2px_0px_#000000]"
              }`}
            >
              {isVisionInView
                ? "&gt; MANIFESTO_ACTIVE // READING..."
                : "Read_Me"}
            </div>

            <div className="absolute -top-5 right-8 hidden sm:block">
              <span
                className={`font-mono text-xs font-bold uppercase px-3 py-1 border-2 border-black transition-all ${
                  isVisionInView
                    ? "bg-cyan-400 text-black shadow-[3px_3px_0px_#000]"
                    : "bg-zinc-800 text-gray-400"
                }`}
              >
                {isVisionInView
                  ? "SECTOR_VISION: IN_VIEW"
                  : "SCROLL_TO_UNLOCK"}
              </span>
            </div>

            <div className="max-w-4xl mx-auto pt-6">
              <h2 className="text-4xl md:text-5xl font-black uppercase text-white mb-10 border-b-4 border-white pb-4 flex items-center justify-between">
                <span>The Vision Behind ValleyFlow</span>

                {isVisionInView && (
                  <span className="text-pink-500 font-mono text-sm font-bold uppercase animate-pulse hidden md:inline">
                    [LIVE_READ]
                  </span>
                )}
              </h2>

              <blockquote
                className={`text-2xl font-bold bg-cyan-400 text-black p-6 mb-12 uppercase leading-tight border-4 border-black transition-all duration-500 ${
                  isVisionInView
                    ? "shadow-[8px_8px_0px_#fde047] rotate-1"
                    : "shadow-[4px_4px_0px_#ffffff] rotate-0"
                }`}
              >
                "We are hosts for ideas to live and prosper in our world."
              </blockquote>

              <div className="space-y-8 text-white text-lg font-medium leading-relaxed">
                <p>
                  In the Rio Grande Valley (RGV), our flat, low-lying river delta
                  terrain makes gravitational runoff naturally sluggish.
                  Combined with widespread illegal dumping that compromises our
                  infrastructure, we face severe and persistent flash
                  flooding—sometimes seeing up to 21 inches of rain. At the same
                  time, we face a crippling drought, relying heavily on the
                  shared waters of the Rio Bravo.
                </p>

                <p>
                  I realized I didn't have the resources to overhaul the city's
                  infrastructure, so I started smaller:{" "}
                  <span className="bg-pink-500 text-black px-2 font-black uppercase">
                    flood-prone neighborhood drains
                  </span>
                  .
                </p>

                <div className="bg-zinc-900 p-8 border-4 border-cyan-400 my-12 relative shadow-[8px_8px_0px_#06b6d4]">
                  <div className="absolute top-0 right-0 bg-cyan-400 text-black font-mono font-bold px-3 py-1 uppercase text-sm border-b-4 border-l-4 border-black">
                    Hardware.Spec
                  </div>

                  <h3 className="text-2xl font-black text-white mb-4 uppercase tracking-widest">
                    Architecture & Implementation
                  </h3>

                  <p className="font-mono text-cyan-200 text-sm md:text-base leading-relaxed">
                    ValleyFlow relies on solar-powered monitors placed outside
                    homes with close access to drains. Using a waterproof{" "}
                    <span className="bg-white text-black px-1 font-bold">
                      JSN-SR04T ultrasonic sensor
                    </span>
                    , it shoots high-frequency sound waves to calculate the
                    exact water level. The node connects to the host's Wi-Fi via
                    an external U.FL antenna, streaming real-time telemetry back
                    to this dashboard to warn the community and provide
                    open-source datasets for urban planning.
                  </p>
                </div>

                <p>
                  I am a mosaic shaped not just by this community, but by every
                  place I have called home. I've seen eyes clouded with fear,
                  but I've also seen eyes alight with courage. They taught me
                  to show up no matter the situation. To be my own light. To do
                  the hard things.
                </p>

                <p>
                  This project is bigger than me. It is an entirely open-source
                  movement to prove that we are not limited by our resources or
                  education. By gathering this data and leaving my work open, I
                  aim to inspire the next generation—like my sibling aspiring
                  to enter civil engineering—to tackle our community's
                  infrastructure, flooding, and drought issues. We will get
                  the ball rolling so our community can prosper.
                </p>
              </div>

              <div className="mt-16 pt-8 border-t-4 border-dashed border-gray-600">
                <a
                  href="https://github.com/Jaaztillo"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-4 text-white hover:text-yellow-400 font-mono font-bold uppercase transition-colors"
                >
                  <div className="p-3 bg-white text-black border-2 border-black">
                    <svg
                      className="w-6 h-6"
                      fill="currentColor"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path
                        fillRule="evenodd"
                        d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595.678 1.855.309.268.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </div>

                  <span>[ Initializing Open-Source Link... GitHub ]</span>
                </a>
              </div>
            </div>
          </section>
        </div>
      </main>
    </>
  );
}