"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Logo from "@/app/components/Logo";

type ThemePreference = "system" | "light" | "dark";
type ResolvedTheme = "light" | "dark";

const FULL_NODE_GOAL = 75;

// Segmented Progress Bar matching Home Page & Mobile App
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

export default function Donate() {
  const [selectedAmount, setSelectedAmount] = useState<number | null>(75);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [customInputValue, setCustomInputValue] = useState("");
  const [customError, setCustomError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  const presetAmounts = [15, 25, 50, 75, 150];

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

    // Optional: pre-fill amount if navigated from /inventory?amount=XX
    const params = new URLSearchParams(window.location.search);
    const paramAmount = parseFloat(params.get("amount") || "");
    if (!isNaN(paramAmount) && paramAmount > 0) {
      setSelectedAmount(Number(paramAmount.toFixed(2)));
    }

    const handleSystemChange = (e: MediaQueryListEvent) => {
      setSystemTheme(e.matches ? "dark" : "light");
    };

    mediaQuery.addEventListener("change", handleSystemChange);
    return () => mediaQuery.removeEventListener("change", handleSystemChange);
  }, []);

  // Close custom amount modal on Escape key
  useEffect(() => {
    if (!isModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsModalOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isModalOpen]);

  const selectTheme = (next: ThemePreference) => {
    setThemePref(next);
    window.localStorage.setItem("valleyflow-theme", next);
  };

  const resolvedTheme: ResolvedTheme =
    themePref === "system" ? systemTheme : themePref;
  const isDark = resolvedTheme === "dark";

  const isCustomSelected =
    selectedAmount !== null && !presetAmounts.includes(selectedAmount);

  const nodeProgress = selectedAmount
    ? Math.min(1, selectedAmount / FULL_NODE_GOAL)
    : 0;

  const impactLabel = (() => {
    if (!selectedAmount) return "0% of 1 Node";
    if (selectedAmount >= FULL_NODE_GOAL) {
      const nodes = selectedAmount / FULL_NODE_GOAL;
      return Number.isInteger(nodes)
        ? `${nodes} Full Node${nodes > 1 ? "s" : ""}`
        : `${nodes.toFixed(2)} Nodes Funded`;
    }
    return `${Math.round((selectedAmount / FULL_NODE_GOAL) * 100)}% of 1 Node`;
  })();

  const handleCustomConfirm = () => {
    const val = parseFloat(customInputValue);
    if (isNaN(val) || val < 1) {
      setCustomError("Please enter an amount of at least $1.");
      return;
    }
    setCustomError(null);
    setCheckoutError(null);
    setSelectedAmount(Number(val.toFixed(2)));
    setIsModalOpen(false);
  };

  const handleProceedToCheckout = async () => {
    if (!selectedAmount || isLoading) return;

    setIsLoading(true);
    setCheckoutError(null);

    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ amount: selectedAmount }),
      });

      const data = await response.json();

      if (data.url) {
        window.location.href = data.url;
      } else {
        setCheckoutError(
          "Failed to initiate checkout: " + (data.error || "Unknown error")
        );
        setIsLoading(false);
      }
    } catch (error) {
      console.error("Checkout Error:", error);
      setCheckoutError(
        "An error occurred starting checkout. Check your connection and try again."
      );
      setIsLoading(false);
    }
  };

  // Reusable Neo-Brutalist Theme Classes (Matches Home, Adopt & Mobile App)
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
          CUSTOM AMOUNT MODAL
         ==================================================================== */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#090B10]/75 backdrop-blur-xs p-4"
          onClick={() => setIsModalOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="custom-amount-title"
        >
          <div
            className={`max-w-sm w-full border-2 overflow-hidden ${cardSurface}`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Dark Modal Header */}
            <div
              className={`${headerBar} px-4 py-2.5 flex items-center justify-between gap-2`}
            >
              <span
                id="custom-amount-title"
                className="text-white text-xs font-black uppercase tracking-wider"
              >
                Enter Custom Amount
              </span>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                aria-label="Close modal"
                className="w-7 h-7 bg-white text-[#12151C] font-black text-xs flex items-center justify-center hover:bg-[#FFE033] transition-colors cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className={`text-xs font-semibold leading-relaxed ${mutedText}`}>
                Enter any USD contribution amount to support open-source flood
                sensors in the Rio Grande Valley.
              </p>

              <div
                className={`flex items-center border-2 px-3.5 transition-all ${
                  isDark
                    ? "bg-[#1E2532] border-[#334155] focus-within:border-[#FFE033]"
                    : "bg-[#F6F7F9] border-[#12151C] focus-within:bg-white focus-within:shadow-[3px_3px_0px_#22A8F0]"
                }`}
              >
                <span className="text-2xl font-black text-[#128045] mr-2 select-none">
                  $
                </span>
                <input
                  type="number"
                  min="1"
                  step="any"
                  value={customInputValue}
                  onChange={(e) => {
                    setCustomInputValue(e.target.value);
                    if (customError) setCustomError(null);
                  }}
                  placeholder="0.00"
                  className="w-full bg-transparent font-black text-2xl py-3 outline-none"
                  autoFocus
                  onKeyDown={(e) => e.key === "Enter" && handleCustomConfirm()}
                />
              </div>

              {customError && (
                <p className="text-xs font-bold text-[#F43F5E]">{customError}</p>
              )}

              <button
                type="button"
                onClick={handleCustomConfirm}
                className="w-full bg-[#22DF79] text-[#12151C] border-2 border-[#12151C] shadow-[3px_3px_0px_#12151C] font-black text-xs uppercase tracking-wider py-3.5 hover:-translate-y-0.5 hover:bg-[#3ef08e] transition-all cursor-pointer"
              >
                Confirm Amount
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          TOP DARK NAVIGATION HEADER (Matches Home & Adopt Pages)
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

            <Link
              href="/inventory"
              className="inline-flex items-center justify-center px-3.5 py-2 text-xs font-extrabold uppercase tracking-wider text-[#D1D5DB] border-2 border-dashed border-[#4B5563] hover:border-[#22A8F0] hover:text-[#22A8F0] transition-colors"
            >
              Inventory
            </Link>

            {/* Active Tab (White Solid Box) */}
            <span className="inline-flex items-center justify-center px-4 py-2 text-xs font-black uppercase tracking-wider bg-white text-[#12151C] border-2 border-white">
              Donate $
            </span>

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
      <main className="max-w-5xl mx-auto px-4 md:px-6 py-6 md:py-10 space-y-6">
        {/* Back Breadcrumb */}
        <div>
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
            Back To Map
          </Link>
        </div>

        {/* 12-Column Responsive Grid:
            Mobile order: 1) Inventory Callout -> 2) Donation Card -> 3) Where Your Funding Goes
            Desktop (lg+): Left col = Funding Goes (row 1) + Inventory (row 2), Right col = Donation Card */}
        <div className="grid grid-cols-1 lg:grid-cols-12 lg:grid-rows-[auto_1fr] gap-6 items-start">
          {/* 1ST ON MOBILE / LEFT BOTTOM ON DESKTOP: Public Inventory Ledger Callout */}
          <Link
            href="/inventory"
            className="block lg:col-start-1 lg:col-end-6 lg:row-start-2 bg-[#FFE033] text-[#12151C] border-2 border-[#12151C] shadow-[4px_5px_0px_#12151C] p-5 transition-transform hover:-translate-y-0.5"
          >
            <p className="text-[10px] font-black uppercase tracking-wider">
              100% Public Parts Tracking
            </p>
            <div className="mt-1 flex items-center justify-between gap-3">
              <p className="text-base font-black uppercase leading-tight">
                View Live Hardware Inventory
              </p>
              <span className="w-8 h-8 bg-[#12151C] text-white flex items-center justify-center font-black shrink-0">
                →
              </span>
            </div>
          </Link>

          {/* 2ND ON MOBILE / RIGHT 7 COLUMNS ON DESKTOP: Main Donation Checkout Card */}
          <div
            className={`lg:col-start-6 lg:col-end-13 lg:row-start-1 lg:row-end-3 border-2 overflow-hidden ${cardSurface}`}
          >
            {/* Dark Header Bar */}
            <div
              className={`${headerBar} px-5 py-2.5 flex items-center justify-between gap-2`}
            >
              <span className="text-white text-xs font-black uppercase tracking-wider">
                Fund The RGV Grid
              </span>
              <span className="bg-[#FFE033] text-[#12151C] px-2.5 py-0.5 text-[10px] font-black uppercase">
                $75 = 1 Node
              </span>
            </div>

            <div className="p-6 md:p-8 space-y-6">
              <div>
                <h1 className="text-3xl md:text-4xl font-black uppercase tracking-tight leading-tight">
                  Fuel The{" "}
                  <span className="text-[#128045] dark:text-[#22DF79]">
                    ValleyFlow
                  </span>{" "}
                  Grid
                </h1>
                <p
                  className={`text-sm md:text-base mt-2 leading-relaxed ${mutedText}`}
                >
                  Choose a preset tier or enter a custom amount below to help
                  deploy sealed, battery-powered flood monitors across
                  flood-prone neighborhoods.
                </p>
              </div>

              {/* Contribution Impact Progress Bar */}
              <div className={`p-4 border-2 space-y-2 ${subtleSurface}`}>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span
                    className={`font-bold uppercase tracking-wide ${mutedText}`}
                  >
                    Contribution Impact
                  </span>
                  <span className="font-black uppercase">{impactLabel}</span>
                </div>
                <SegmentedProgressBar
                  progress={nodeProgress}
                  fillClass="bg-[#22DF79]"
                  isDark={isDark}
                />
              </div>

              {/* Preset Amounts Grid (2 cols on small screens, 3 cols on sm+) */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
                {presetAmounts.map((amount) => {
                  const isSelected = selectedAmount === amount;
                  return (
                    <button
                      key={amount}
                      type="button"
                      onClick={() => {
                        setSelectedAmount(amount);
                        setCheckoutError(null);
                      }}
                      className={`relative flex flex-col items-center justify-center min-h-[78px] px-3 py-4 border-2 font-black uppercase tracking-wide transition-all cursor-pointer ${
                        isSelected
                          ? "bg-[#22DF79] text-[#12151C] border-[#12151C] shadow-[4px_4px_0px_#12151C] -translate-y-0.5"
                          : isDark
                          ? "bg-[#1E2532] text-[#F8FAFC] border-[#334155] hover:border-[#22DF79]"
                          : "bg-[#F6F7F9] text-[#12151C] border-[#12151C] hover:bg-white"
                      }`}
                    >
                      <span className="text-2xl leading-none">${amount}</span>
                      {amount === 75 && (
                        <span
                          className={`mt-1.5 text-[10px] font-black tracking-wider ${
                            isSelected
                              ? "text-[#12151C]"
                              : isDark
                              ? "text-[#22DF79]"
                              : "text-[#128045]"
                          }`}
                        >
                          1 FULL NODE
                        </span>
                      )}
                      {amount === 150 && (
                        <span
                          className={`mt-1.5 text-[10px] font-black tracking-wider ${
                            isSelected
                              ? "text-[#12151C]"
                              : isDark
                              ? "text-[#22DF79]"
                              : "text-[#128045]"
                          }`}
                        >
                          2 FULL NODES
                        </span>
                      )}
                    </button>
                  );
                })}

                {/* Custom Amount Tile */}
                <button
                  type="button"
                  onClick={() => {
                    setCustomError(null);
                    setCustomInputValue(
                      isCustomSelected && selectedAmount
                        ? String(selectedAmount)
                        : ""
                    );
                    setIsModalOpen(true);
                  }}
                  className={`relative flex flex-col items-center justify-center min-h-[78px] px-3 py-4 border-2 font-black uppercase tracking-wide transition-all cursor-pointer ${
                    isCustomSelected
                      ? "bg-[#FFE033] text-[#12151C] border-[#12151C] shadow-[4px_4px_0px_#12151C] -translate-y-0.5"
                      : isDark
                      ? "bg-[#1E2532] text-[#F8FAFC] border-[#334155] border-dashed hover:border-[#FFE033]"
                      : "bg-[#F6F7F9] text-[#12151C] border-[#12151C] border-dashed hover:bg-white"
                  }`}
                >
                  <span className="text-xl leading-none">
                    {isCustomSelected ? `$${selectedAmount}` : "CUSTOM"}
                  </span>
                  <span
                    className={`mt-1.5 text-[10px] font-black tracking-wider ${
                      isCustomSelected ? "text-[#12151C]" : mutedText
                    }`}
                  >
                    {isCustomSelected ? "EDIT AMOUNT" : "ANY AMOUNT"}
                  </span>
                </button>
              </div>

              {/* Inline Checkout Error Banner */}
              {checkoutError && (
                <div
                  role="alert"
                  className="border-2 border-[#12151C] bg-[#F43F5E] p-4 text-white shadow-[3px_3px_0px_#12151C]"
                >
                  <p className="text-[10px] font-black uppercase tracking-widest opacity-90">
                    Checkout Error
                  </p>
                  <p className="mt-1 text-xs font-bold leading-relaxed">
                    {checkoutError}
                  </p>
                </div>
              )}

              {/* Checkout CTA */}
              <div
                className={`pt-5 border-t-2 ${
                  isDark ? "border-[#334155]" : "border-[#D5D9E0]"
                }`}
              >
                <button
                  type="button"
                  onClick={handleProceedToCheckout}
                  disabled={isLoading || !selectedAmount}
                  className="flex w-full items-center justify-center gap-3 px-6 py-4 text-sm md:text-base font-black uppercase tracking-wider bg-[#22DF79] text-[#12151C] border-2 border-[#12151C] shadow-[4px_4px_0px_#12151C] transition-all hover:-translate-y-0.5 hover:bg-[#3ef08e] active:translate-y-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0"
                >
                  {isLoading ? (
                    <>
                      <svg
                        className="h-5 w-5 animate-spin"
                        viewBox="0 0 24 24"
                        fill="none"
                        aria-hidden="true"
                      >
                        <circle
                          cx="12"
                          cy="12"
                          r="9"
                          stroke="currentColor"
                          strokeWidth="3"
                          opacity="0.25"
                        />
                        <path
                          d="M21 12a9 9 0 0 0-9-9"
                          stroke="currentColor"
                          strokeWidth="3"
                        />
                      </svg>
                      Connecting To Stripe...
                    </>
                  ) : (
                    <>
                      <span>
                        Proceed To Checkout{" "}
                        {selectedAmount ? `($${selectedAmount})` : ""}
                      </span>
                      <svg
                        className="w-5 h-5"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={3}
                        aria-hidden="true"
                      >
                        <path
                          strokeLinecap="square"
                          strokeLinejoin="miter"
                          d="M17 8l4 4m0 0l-4 4m4-4H3"
                        />
                      </svg>
                    </>
                  )}
                </button>

                <p
                  className={`mt-3 text-center text-[11px] font-bold uppercase tracking-wider ${mutedText}`}
                >
                  Payments secured via Stripe · ValleyFlow is an open-source
                  community initiative
                </p>
              </div>
            </div>
          </div>

          {/* 3RD (BOTTOM) ON MOBILE / LEFT TOP ON DESKTOP: Hardware Cost Breakdown Card */}
          <div
            className={`lg:col-start-1 lg:col-end-6 lg:row-start-1 border-2 overflow-hidden ${cardSurface}`}
          >
            <div
              className={`${headerBar} px-4 py-2.5 flex items-center justify-between gap-2`}
            >
              <span className="text-white text-xs font-black uppercase tracking-wider">
                Where Your Funding Goes
              </span>
              <span className="bg-[#FFE033] text-[#12151C] px-2 py-0.5 text-[10px] font-black uppercase">
                Open Hardware
              </span>
            </div>

            <div className="p-5 space-y-4">
              <p className={`text-sm leading-relaxed ${mutedText}`}>
                Our goal is to cover the Rio Grande Valley in real-time,
                open-source flood sensors. Commercial city sensors cost
                $1,000+ each—with ValleyFlow V2.1,{" "}
                <span
                  className={`font-extrabold ${
                    isDark ? "text-white" : "text-[#12151C]"
                  }`}
                >
                  it takes about $75 to build, waterproof, and deploy one
                  complete sensor node.
                </span>
              </p>

              <ul className="space-y-2.5 text-xs">
                {[
                  {
                    tag: "MCU + RF",
                    label: "XIAO ESP32-C3 + Wio-SX1262 915 MHz LoRa",
                  },
                  {
                    tag: "SENSOR",
                    label: "DFRobot A02YYUW Waterproof Ultrasonic Probe",
                  },
                  {
                    tag: "POWER",
                    label: "Samsung 25R 18650 Battery + Zero-Drain MOSFET",
                  },
                  {
                    tag: "BUILD",
                    label: "Custom KiCad PCB, IP67 Enclosure & Sealant",
                  },
                ].map((row) => (
                  <li
                    key={row.tag}
                    className={`flex items-center gap-3 p-2.5 border ${subtleSurface}`}
                  >
                    <span className="shrink-0 px-2 py-0.5 text-[10px] font-black uppercase bg-[#12151C] text-[#22DF79] border border-[#334155]">
                      {row.tag}
                    </span>
                    <span className="font-bold leading-snug">{row.label}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}