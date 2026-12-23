"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Logo from "@/app/components/Logo";

type ThemePreference = "system" | "light" | "dark";
type ResolvedTheme = "light" | "dark";

export default function SuccessPage() {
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

  // Reusable Neo-Brutalist Theme Classes (Matches Home, Adopt & Donate Pages)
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
      className={`min-h-screen flex flex-col transition-colors duration-200 font-sans selection:bg-[#FFE033] selection:text-[#12151C] ${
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

            <Link
              href="/inventory"
              className="inline-flex items-center justify-center px-3.5 py-2 text-xs font-extrabold uppercase tracking-wider text-[#D1D5DB] border-2 border-dashed border-[#4B5563] hover:border-[#22A8F0] hover:text-[#22A8F0] transition-colors"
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
          MAIN CONFIRMATION CONTENT
         ==================================================================== */}
      <main className="flex-1 flex items-center justify-center px-4 md:px-6 py-10 md:py-16">
        <div className="w-full max-w-3xl space-y-6">
          {/* Primary Confirmation Card */}
          <section
            role="status"
            aria-live="polite"
            className={`border-2 overflow-hidden ${cardSurface}`}
          >
            {/* Dark Header Bar */}
            <div
              className={`${headerBar} px-5 py-3 flex flex-wrap items-center justify-between gap-2`}
            >
              <div className="flex items-center gap-2.5">
                <span className="w-2.5 h-2.5 bg-[#22DF79] rounded-[2px]" />
                <span className="text-white text-xs font-black uppercase tracking-wider">
                  Transaction Verified
                </span>
              </div>
              <span className="bg-[#22DF79] text-[#12151C] px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider">
                SYS.CONFIRM
              </span>
            </div>

            <div className="p-6 md:p-10 text-center">
              {/* Crisp Checkmark Badge */}
              <div className="w-16 h-16 bg-[#22DF79] text-[#12151C] border-2 border-[#12151C] shadow-[4px_4px_0px_#12151C] mx-auto mb-6 flex items-center justify-center">
                <svg
                  className="w-9 h-9"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={3.5}
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="square"
                    strokeLinejoin="miter"
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </div>

              <h1 className="text-3xl sm:text-4xl md:text-5xl font-black uppercase tracking-tight leading-tight">
                Contribution Received!
              </h1>

              <p
                className={`mt-4 text-base md:text-lg max-w-xl mx-auto leading-relaxed ${mutedText}`}
              >
                Thank you for directly backing open-source infrastructure in the
                Rio Grande Valley. Your funding helps build and deploy sealed,
                battery-powered 915 MHz LoRa sensor nodes and home gateways into
                flood-prone neighborhoods.
              </p>

              {/* 3-Step Impact Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-8 text-left">
                {[
                  {
                    step: "01",
                    title: "Hardware Sourced",
                    desc: "Funds go straight toward XIAO ESP32-C3 + Wio-SX1262 stacks, 18650 cells, and IP67 probes.",
                  },
                  {
                    step: "02",
                    title: "Node Sealed",
                    desc: "Each unit is soldered onto a custom KiCad PCB, bench-tested, and sealed with zero solar wiring.",
                  },
                  {
                    step: "03",
                    title: "Live On The Grid",
                    desc: "Relays flood warnings through a neighborhood home gateway to stream live alerts.",
                  },
                ].map((item) => (
                  <div
                    key={item.step}
                    className={`border-2 p-4 ${subtleSurface}`}
                  >
                    <span className="inline-block px-2 py-0.5 text-[10px] font-black uppercase bg-[#12151C] text-[#FFE033] mb-2">
                      Step {item.step}
                    </span>
                    <p className="text-xs font-black uppercase tracking-wide">
                      {item.title}
                    </p>
                    <p className={`text-xs mt-1 leading-relaxed ${mutedText}`}>
                      {item.desc}
                    </p>
                  </div>
                ))}
              </div>

              {/* Action Buttons */}
              <div
                className={`mt-8 pt-6 border-t-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 ${
                  isDark ? "border-[#334155]" : "border-[#D5D9E0]"
                }`}
              >
                <Link
                  href="/"
                  className="inline-flex items-center justify-center gap-2 px-6 py-4 text-sm font-black uppercase tracking-wider bg-[#FFE033] text-[#12151C] border-2 border-[#12151C] shadow-[4px_4px_0px_#12151C] transition-all hover:-translate-y-0.5 hover:brightness-95"
                >
                  <span>Return To Telemetry Dashboard</span>
                  <span aria-hidden="true">→</span>
                </Link>

                <Link
                  href="/inventory"
                  className={`inline-flex items-center justify-center px-5 py-4 text-xs font-black uppercase tracking-wider border-2 transition-colors ${
                    isDark
                      ? "bg-[#1E2532] border-[#334155] text-white hover:border-[#22A8F0]"
                      : "bg-[#12151C] border-[#12151C] text-white hover:bg-[#1f2430]"
                  }`}
                >
                  View Hardware Inventory
                </Link>
              </div>
            </div>
          </section>

          {/* Subtle Secondary Prompt */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-2 px-1 text-xs font-bold uppercase tracking-wider">
            <span className={mutedText}>
              Receipt emailed automatically by Stripe
            </span>
            <Link
              href="/adopt"
              className="text-[#22A8F0] hover:underline font-black"
            >
              Want to host a neighborhood gateway? Monitor A Neighborhood →
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}