"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import Logo from "@/app/components/Logo";
import { db } from "@/app/lib/firebase";
import { collection, getDocs } from "firebase/firestore";

type ThemePreference = "system" | "light" | "dark";
type ResolvedTheme = "light" | "dark";
type FilterMode = "all" | "critical" | "stocked";

interface InventoryItem {
  id: string;
  name: string;
  description: string;
  inStock: number;
  needed: number;
  unitCost: number;
}

// Segmented Progress Bar matching Home, Donate & Mobile App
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
        className={`h-full transition-all duration-300 ${fillClass}`}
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

export default function Inventory() {
  const [inventoryData, setInventoryData] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [filterMode, setFilterMode] = useState<FilterMode>("all");

  // Theme State (Syncs with OS system settings + shares preference via localStorage)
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

  // Fetch Inventory from Firestore
  const fetchInventory = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const querySnapshot = await getDocs(collection(db, "inventory"));
      const items: InventoryItem[] = [];

      querySnapshot.forEach((doc) => {
        const data = doc.data();
        items.push({
          id: doc.id,
          name: String(data.name || "Unnamed Component"),
          description: String(data.description || ""),
          inStock: Number(data.inStock) || 0,
          needed: Number(data.needed) || 0,
          unitCost: Number(data.unitCost) || 0,
        });
      });

      items.sort((a, b) => a.id.localeCompare(b.id));
      setInventoryData(items);
    } catch (error) {
      console.error("Error fetching inventory from Firebase:", error);
      setErrorMsg(
        "Unable to sync hardware inventory from Firestore. Check your connection or Firestore read rules and try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInventory();
  }, [fetchInventory]);

  // Derived Metrics
  const totalNodesPossible = useMemo(
    () =>
      inventoryData.length > 0
        ? Math.min(...inventoryData.map((item) => item.inStock))
        : 0,
    [inventoryData]
  );

  const totalFundingNeeded = useMemo(
    () =>
      inventoryData.reduce(
        (acc, item) =>
          acc +
          (item.needed > item.inStock
            ? (item.needed - item.inStock) * item.unitCost
            : 0),
        0
      ),
    [inventoryData]
  );

  const stockedCount = useMemo(
    () => inventoryData.filter((i) => i.inStock >= i.needed).length,
    [inventoryData]
  );

  const criticalCount = inventoryData.length - stockedCount;

  const overallReadiness = useMemo(() => {
    const totalNeeded = inventoryData.reduce((acc, i) => acc + i.needed, 0);
    if (totalNeeded <= 0) return inventoryData.length > 0 ? 1 : 0;
    const totalCappedInStock = inventoryData.reduce(
      (acc, i) => acc + Math.min(i.inStock, i.needed),
      0
    );
    return totalCappedInStock / totalNeeded;
  }, [inventoryData]);

  const filteredItems = useMemo(() => {
    if (filterMode === "critical") {
      return inventoryData.filter((i) => i.inStock < i.needed);
    }
    if (filterMode === "stocked") {
      return inventoryData.filter((i) => i.inStock >= i.needed);
    }
    return inventoryData;
  }, [inventoryData, filterMode]);

  // Reusable Neo-Brutalist Theme Classes (Matches Home, Adopt, Donate & Mobile App)
  const cardSurface = isDark
    ? "bg-[#161B24] border-[#334155] text-[#F8FAFC] shadow-[4px_5px_0px_#090B10]"
    : "bg-white border-[#12151C] text-[#12151C] shadow-[4px_5px_0px_#12151C]";

  const subtleSurface = isDark
    ? "bg-[#1E2532] border-[#334155]"
    : "bg-[#F6F7F9] border-[#D5D9E0]";

  const mutedText = isDark ? "text-[#94A3B8]" : "text-[#525B6B]";
  const headerBar = isDark ? "bg-[#090B10]" : "bg-[#12151C]";

  return (
    <div
      className={`min-h-screen transition-colors duration-200 font-sans selection:bg-[#FFE033] selection:text-[#12151C] ${
        isDark
          ? "bg-[#0E1117] text-[#F8FAFC]"
          : "bg-[#F2F3EE] text-[#12151C]"
      }`}
    >
      {/* ====================================================================
          TOP DARK NAVIGATION HEADER (Matches Home, Adopt & Donate Pages)
         ==================================================================== */}
      <header
        className={`sticky top-0 z-40 ${headerBar} border-b-4 ${
          isDark ? "border-[#334155]" : "border-[#12151C]"
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 md:px-6 py-3 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          {/* Brand + Mobile Theme Switcher */}
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Link href="/" className="scale-90 origin-left block">
                <Logo />
              </Link>
              <span className="hidden sm:inline-flex items-center bg-[#232834] text-[#9CA3AF] border border-[#4B5563] px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wider">
                RGV Flood Monitoring
              </span>
            </div>

            {/* Mobile-visible Theme Switcher */}
            <div className="flex lg:hidden items-center gap-1 bg-[#1B202B] p-1 border border-[#374151]">
              {(["system", "light", "dark"] as ThemePreference[]).map((opt) => {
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
              })}
            </div>
          </div>

          {/* Navigation Tabs + Desktop Theme Switcher */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
            <Link
              href="/"
              className="inline-flex items-center justify-center px-3.5 py-2 text-xs font-extrabold uppercase tracking-wider text-[#D1D5DB] border-2 border-dashed border-[#4B5563] hover:border-white hover:text-white transition-colors"
            >
              Map
            </Link>

            <Link
              href="/adopt"
              className="inline-flex items-center justify-center px-3.5 py-2 text-xs font-extrabold uppercase tracking-wider text-[#D1D5DB] border-2 border-dashed border-[#4B5563] hover:border-[#FFE033] hover:text-[#FFE033] transition-colors"
            >
              Monitor A Neighborhood
            </Link>

            {/* Active Tab (White Solid Box) */}
            <span className="inline-flex items-center justify-center px-3.5 py-2 text-xs font-black uppercase tracking-wider bg-white text-[#12151C] border-2 border-white">
              Inventory
            </span>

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
          MAIN CONTENT
         ==================================================================== */}
      <main className="max-w-7xl mx-auto px-4 md:px-6 py-6 md:py-8 space-y-6">
        {/* Top Row: Back Breadcrumb + Page Intro */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3 flex-wrap">
            <Link
              href="/"
              className={`group inline-flex items-center gap-2 px-3.5 py-2 text-xs font-black uppercase tracking-wider border-2 transition-transform hover:-translate-x-0.5 ${
                isDark
                  ? "bg-[#161B24] border-[#334155] text-[#F8FAFC] hover:border-[#22A8F0]"
                  : "bg-white border-[#12151C] text-[#12151C] shadow-[3px_3px_0px_#12151C]"
              }`}
            >
              <svg
                className="h-4 w-4 transition-transform group-hover:-translate-x-0.5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="square"
                  strokeLinejoin="miter"
                  strokeWidth={3}
                  d="M10 19l-7-7m0 0l7-7m-7 7h18"
                />
              </svg>
              Return Home
            </Link>

            <span className="inline-flex items-center gap-2 px-3 py-1.5 text-[11px] font-black uppercase tracking-wider bg-[#12151C] text-[#22A8F0] border border-[#334155]">
              <span className="w-2 h-2 rounded-full bg-[#22DF79] animate-pulse" />
              Public Hardware Inventory
            </span>
          </div>

          <button
            type="button"
            onClick={fetchInventory}
            disabled={loading}
            className={`self-start sm:self-auto inline-flex items-center gap-2 px-3.5 py-2 text-xs font-black uppercase tracking-wider border-2 transition-all cursor-pointer disabled:opacity-50 ${
              isDark
                ? "bg-[#161B24] border-[#334155] text-[#F8FAFC] hover:border-[#FFE033]"
                : "bg-white border-[#12151C] text-[#12151C] shadow-[3px_3px_0px_#12151C] hover:-translate-y-0.5"
            }`}
          >
            <span className={loading ? "animate-spin inline-block" : ""}>↻</span>
            <span>{loading ? "Syncing..." : "Sync Firestore"}</span>
          </button>
        </div>

        {/* LOADING STATE */}
        {loading ? (
          <div className={`border-2 p-16 text-center ${cardSurface}`}>
            <div className="w-10 h-10 border-4 border-[#22A8F0] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-sm font-black uppercase tracking-wider">
              Establishing Link To Firestore...
            </p>
            <p className={`text-xs mt-1 ${mutedText}`}>
              Pulling live component stock counts and deficit totals
            </p>
          </div>
        ) : errorMsg ? (
          /* ERROR STATE */
          <div className={`border-2 overflow-hidden ${cardSurface}`}>
            <div
              className={`${headerBar} px-4 py-2.5 flex items-center justify-between`}
            >
              <span className="text-white text-xs font-black uppercase tracking-wider">
                Sync Error
              </span>
              <span className="bg-[#F43F5E] text-white px-2 py-0.5 text-[10px] font-black uppercase">
                OFFLINE
              </span>
            </div>
            <div className="p-8 text-center space-y-4">
              <p className="text-lg font-black uppercase text-[#F43F5E]">
                Could Not Load Inventory
              </p>
              <p className={`text-sm max-w-lg mx-auto ${mutedText}`}>
                {errorMsg}
              </p>
              <button
                type="button"
                onClick={fetchInventory}
                className="inline-flex items-center justify-center px-6 py-3 text-xs font-black uppercase tracking-wider bg-[#22DF79] text-[#12151C] border-2 border-[#12151C] shadow-[3px_3px_0px_#12151C] hover:-translate-y-0.5 transition-all cursor-pointer"
              >
                Retry Sync
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* 4-Card KPI Summary Strip */}
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {/* KPI 1: Complete Nodes Ready */}
              <div className={`border-2 p-4 ${cardSurface}`}>
                <div className="flex items-center gap-2 mb-2">
                  <span className="w-2.5 h-2.5 rounded-[2px] bg-[#22DF79]" />
                  <span
                    className={`text-[11px] font-extrabold uppercase tracking-wider ${mutedText}`}
                  >
                    Nodes Ready
                  </span>
                </div>
                <div className="flex items-baseline justify-between gap-2 flex-wrap">
                  <p className="text-3xl font-black tracking-tight">
                    {totalNodesPossible}
                  </p>
                  <span className="px-2 py-0.5 text-[10px] font-black uppercase bg-[#22DF79] text-[#12151C]">
                    CAPACITY
                  </span>
                </div>
                <p className={`text-[11px] font-semibold mt-1 ${mutedText}`}>
                  Complete kits ready to build
                </p>
              </div>

              {/* KPI 2: Funding Deficit */}
              <div className={`border-2 p-4 ${cardSurface}`}>
                <div className="flex items-center gap-2 mb-2">
                  <span className="w-2.5 h-2.5 rounded-[2px] bg-[#F43F5E]" />
                  <span
                    className={`text-[11px] font-extrabold uppercase tracking-wider ${mutedText}`}
                  >
                    Funding Deficit
                  </span>
                </div>
                <div className="flex items-baseline justify-between gap-2 flex-wrap">
                  <p className="text-3xl font-black tracking-tight text-[#F43F5E]">
                    ${totalFundingNeeded.toFixed(2)}
                  </p>
                  <span className="px-2 py-0.5 text-[10px] font-black uppercase bg-[#F43F5E] text-white">
                    REQUESTED
                  </span>
                </div>
                <p className={`text-[11px] font-semibold mt-1 ${mutedText}`}>
                  To cover missing components
                </p>
              </div>

              {/* KPI 3: Stocked vs Critical */}
              <div className={`border-2 p-4 ${cardSurface}`}>
                <div className="flex items-center gap-2 mb-2">
                  <span className="w-2.5 h-2.5 rounded-[2px] bg-[#22A8F0]" />
                  <span
                    className={`text-[11px] font-extrabold uppercase tracking-wider ${mutedText}`}
                  >
                    Parts Status
                  </span>
                </div>
                <div className="flex items-baseline justify-between gap-2 flex-wrap">
                  <p className="text-3xl font-black tracking-tight">
                    {stockedCount}
                    <span className={`text-lg font-extrabold ${mutedText}`}>
                      /{inventoryData.length}
                    </span>
                  </p>
                  <span className="px-2 py-0.5 text-[10px] font-black uppercase bg-[#22A8F0] text-white">
                    STOCKED
                  </span>
                </div>
                <p className={`text-[11px] font-semibold mt-1 ${mutedText}`}>
                  {criticalCount > 0
                    ? `${criticalCount} component${criticalCount > 1 ? "s" : ""} below target`
                    : "All components at target"}
                </p>
              </div>

              {/* KPI 4: Overall Readiness Bar */}
              <div className={`border-2 p-4 flex flex-col justify-between ${cardSurface}`}>
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-[2px] bg-[#FFE033] border border-[#12151C]" />
                      <span
                        className={`text-[11px] font-extrabold uppercase tracking-wider ${mutedText}`}
                      >
                        Stock Readiness
                      </span>
                    </div>
                    <span className="text-sm font-black">
                      {Math.round(overallReadiness * 100)}%
                    </span>
                  </div>
                  <SegmentedProgressBar
                    progress={overallReadiness}
                    fillClass={
                      overallReadiness >= 1 ? "bg-[#22DF79]" : "bg-[#22A8F0]"
                    }
                    isDark={isDark}
                  />
                </div>
                {totalFundingNeeded > 0 ? (
                  <Link
                    href={`/donate?amount=${totalFundingNeeded.toFixed(2)}`}
                    className="mt-3 text-[11px] font-black uppercase tracking-wider text-[#22A8F0] hover:underline"
                  >
                    Fund full deficit →
                  </Link>
                ) : (
                  <p className={`mt-3 text-[11px] font-semibold ${mutedText}`}>
                    Ready for field assembly
                  </p>
                )}
              </div>
            </section>

            {/* Ledger Header + Filter Controls */}
            <section className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
                <div className="flex items-center gap-2.5">
                  <span className="w-3 h-3 bg-[#22A8F0] inline-block" />
                  <h1 className="text-xl md:text-2xl font-black uppercase tracking-tight">
                    Hardware Stack Ledger
                  </h1>
                </div>

                {/* Filter Pills */}
                <div className="flex flex-wrap items-center gap-2">
                  {(
                    [
                      { key: "all", label: `ALL (${inventoryData.length})` },
                      { key: "critical", label: `CRITICAL (${criticalCount})` },
                      { key: "stocked", label: `STOCKED (${stockedCount})` },
                    ] as { key: FilterMode; label: string }[]
                  ).map((tab) => {
                    const active = filterMode === tab.key;
                    return (
                      <button
                        key={tab.key}
                        type="button"
                        onClick={() => setFilterMode(tab.key)}
                        className={`px-3 py-1.5 text-[11px] font-black uppercase tracking-wider border-2 transition-colors cursor-pointer ${
                          active
                            ? "bg-[#12151C] text-white border-[#12151C] dark:bg-white dark:text-[#12151C] dark:border-white"
                            : isDark
                            ? "bg-[#161B24] text-[#94A3B8] border-[#334155] hover:text-white"
                            : "bg-white text-[#525B6B] border-[#12151C] hover:text-[#12151C]"
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Empty / Filtered Empty State */}
              {filteredItems.length === 0 ? (
                <div className={`border-2 p-10 text-center ${cardSurface}`}>
                  <p className="text-base font-black uppercase">
                    {inventoryData.length === 0
                      ? "Hardware Ledger Is Empty"
                      : `No ${filterMode} components right now`}
                  </p>
                  {inventoryData.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setFilterMode("all")}
                      className="mt-4 px-4 py-2 text-xs font-black uppercase bg-[#FFE033] text-[#12151C] border-2 border-[#12151C] cursor-pointer"
                    >
                      Show All Components
                    </button>
                  )}
                </div>
              ) : (
                /* 2-Column Responsive Hardware Card Grid */
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {filteredItems.map((item) => {
                    const isFullyStocked = item.inStock >= item.needed;
                    const deficit = Math.max(0, item.needed - item.inStock);
                    const sponsorCost = Number(
                      (deficit * item.unitCost).toFixed(2)
                    );
                    const ratio =
                      item.needed > 0 ? Math.min(1, item.inStock / item.needed) : 1;

                    return (
                      <article
                        key={item.id}
                        className={`border-2 overflow-hidden flex flex-col justify-between transition-transform hover:-translate-y-0.5 ${cardSurface}`}
                      >
                        <div className="p-5 space-y-4">
                          {/* Top Meta Row */}
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`px-2 py-0.5 text-[11px] font-black uppercase border ${
                                isDark
                                  ? "bg-[#1E2532] border-[#334155] text-[#FFE033]"
                                  : "bg-[#FFE033] border-[#12151C] text-[#12151C]"
                              }`}
                            >
                              {item.id}
                            </span>

                            <span
                              className={`px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider ${
                                isFullyStocked
                                  ? "bg-[#22DF79] text-[#12151C]"
                                  : "bg-[#F43F5E] text-white"
                              }`}
                            >
                              {isFullyStocked ? "STOCKED" : `CRITICAL · NEED ${deficit}`}
                            </span>
                          </div>

                          {/* Title & Description */}
                          <div>
                            <h2 className="text-lg md:text-xl font-black uppercase leading-snug">
                              {item.name}
                            </h2>
                            {item.description && (
                              <p
                                className={`mt-1.5 text-sm leading-relaxed ${mutedText}`}
                              >
                                {item.description}
                              </p>
                            )}
                          </div>

                          {/* Compact Metric Strip */}
                          <div className="grid grid-cols-3 gap-2">
                            <div className={`border p-2.5 ${subtleSurface}`}>
                              <p
                                className={`text-[10px] font-extrabold uppercase ${mutedText}`}
                              >
                                In Stock
                              </p>
                              <p className="text-lg font-black mt-0.5">
                                {item.inStock}
                              </p>
                            </div>
                            <div className={`border p-2.5 ${subtleSurface}`}>
                              <p
                                className={`text-[10px] font-extrabold uppercase ${mutedText}`}
                              >
                                Target Goal
                              </p>
                              <p className="text-lg font-black mt-0.5">
                                {item.needed}
                              </p>
                            </div>
                            <div className={`border p-2.5 ${subtleSurface}`}>
                              <p
                                className={`text-[10px] font-extrabold uppercase ${mutedText}`}
                              >
                                Unit Cost
                              </p>
                              <p className="text-lg font-black mt-0.5">
                                ${item.unitCost.toFixed(2)}
                              </p>
                            </div>
                          </div>

                          {/* Stock Progress Bar */}
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-xs">
                              <span className={`font-bold ${mutedText}`}>
                                Stock Progress
                              </span>
                              <span className="font-black">
                                {item.inStock} / {item.needed} units (
                                {Math.round(ratio * 100)}%)
                              </span>
                            </div>
                            <SegmentedProgressBar
                              progress={ratio}
                              fillClass={
                                isFullyStocked ? "bg-[#22DF79]" : "bg-[#F43F5E]"
                              }
                              isDark={isDark}
                            />
                          </div>
                        </div>

                        {/* Dark Footer Bar (Actionable Sponsor CTA when in deficit, status strip when stocked) */}
                        {!isFullyStocked ? (
                          <Link
                            href={`/donate?amount=${sponsorCost > 0 ? sponsorCost.toFixed(2) : "120"}`}
                            className={`${headerBar} px-5 py-3 flex items-center justify-between gap-3 group hover:bg-[#1b202b] transition-colors`}
                          >
                            <span className="text-white text-xs font-extrabold uppercase tracking-wide">
                              Sponsor {deficit} Missing Unit
                              {deficit > 1 ? "s" : ""}
                            </span>
                            <span className="shrink-0 bg-[#FFE033] text-[#12151C] px-2.5 py-1 text-xs font-black uppercase group-hover:translate-x-0.5 transition-transform">
                              ${sponsorCost.toFixed(2)} →
                            </span>
                          </Link>
                        ) : (
                          <div
                            className={`${headerBar} px-5 py-2.5 flex items-center justify-between gap-2`}
                          >
                            <span className="text-[#9CA3AF] text-[11px] font-bold uppercase tracking-wider">
                              Target Quantity Met
                            </span>
                            <span className="bg-[#22DF79] text-[#12151C] px-2 py-0.5 text-[10px] font-black uppercase">
                              READY
                            </span>
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}