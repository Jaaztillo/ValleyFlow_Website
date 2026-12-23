"use client";

import Link from "next/link";
import { useState, useEffect, type FormEvent } from "react";
import Logo from "@/app/components/Logo";

type FormStatus = "idle" | "submitting" | "success" | "error";
type ThemePreference = "system" | "light" | "dark";
type ResolvedTheme = "light" | "dark";

export default function MonitorNeighborhood() {
  const [status, setStatus] = useState<FormStatus>("idle");

  // Theme State (Syncs with OS system settings + shares preference with home page)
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

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = event.currentTarget;
    setStatus("submitting");

    try {
      const response = await fetch("https://formspree.io/f/mwllbjry", {
        method: "POST",
        body: new FormData(form),
        headers: {
          Accept: "application/json",
        },
      });

      if (!response.ok) {
        setStatus("error");
        return;
      }

      form.reset();
      setStatus("success");
    } catch {
      setStatus("error");
    }
  }

  // Reusable Neo-Brutalist Theme Classes (Matches Home Page & Mobile App)
  const cardSurface = isDark
    ? "bg-[#161B24] border-[#334155] text-[#F8FAFC] shadow-[4px_5px_0px_#090B10]"
    : "bg-white border-[#12151C] text-[#12151C] shadow-[4px_5px_0px_#12151C]";

  const subtleSurface = isDark
    ? "bg-[#1E2532] border-[#334155]"
    : "bg-[#F6F7F9] border-[#D5D9E0]";

  const inputClasses = isDark
    ? "w-full border-2 border-[#334155] bg-[#1E2532] px-4 py-3 text-base md:text-sm font-semibold text-[#F8FAFC] placeholder-[#64748B] transition-all focus:border-[#FFE033] focus:bg-[#0E1117] focus:outline-none focus:shadow-[3px_3px_0px_#FFE033] disabled:cursor-not-allowed disabled:opacity-60"
    : "w-full border-2 border-[#12151C] bg-[#F6F7F9] px-4 py-3 text-base md:text-sm font-semibold text-[#12151C] placeholder-[#64748B] transition-all focus:border-[#12151C] focus:bg-white focus:outline-none focus:shadow-[3px_3px_0px_#22A8F0] disabled:cursor-not-allowed disabled:opacity-60";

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
          TOP DARK NAVIGATION HEADER (Matches Home Page)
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

            {/* Active Tab (White Solid Box) */}
            <span className="inline-flex items-center justify-center px-3.5 py-2 text-xs font-black uppercase tracking-wider bg-white text-[#12151C] border-2 border-white">
              Monitor A Neighborhood
            </span>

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
            Back To Dashboard
          </Link>
        </div>

        {/* 12-Column Responsive Grid: Intro + Form */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT 5 COLUMNS: Gateway Host Context & How It Works */}
          <div className="lg:col-span-5 space-y-6">
            {/* Hero Intro Card */}
            <div className={`border-2 overflow-hidden ${cardSurface}`}>
              <div
                className={`${headerBar} px-4 py-2.5 flex items-center justify-between gap-2`}
              >
                <span className="text-white text-xs font-black uppercase tracking-wider">
                  Neighborhood Gateway Host
                </span>
                <span className="bg-[#22DF79] text-[#12151C] px-2 py-0.5 text-[10px] font-black uppercase">
                  Free
                </span>
              </div>

              <div className="p-6 space-y-4">
                <h1 className="text-3xl md:text-4xl font-black uppercase tracking-tight leading-none">
                  Monitor A Neighborhood
                </h1>
                <p className={`text-sm leading-relaxed ${mutedText}`}>
                  One home can cover an entire block. Volunteer to let us plug a tiny
                  indoor ValleyFlow gateway into your wall outlet and Wi-Fi so
                  sealed, battery-powered sensors in your neighborhood&apos;s
                  storm drains can stream live flood warnings.
                </p>

                <div className="bg-[#FFE033] text-[#12151C] border-2 border-[#12151C] p-3.5">
                  <p className="text-[11px] font-black uppercase tracking-wider">
                    One Tiny Indoor Gateway · Zero Outdoor Wiring
                  </p>
                  <p className="text-xs font-bold mt-1 leading-snug">
                    Uses a standard 5V USB-C phone charger indoors (pennies a
                    year in power) and listens over 915 MHz LoRa for multiple
                    nearby drain sensors.
                  </p>
                </div>
              </div>
            </div>

            {/* How It Works Card */}
            <div className={`border-2 overflow-hidden ${cardSurface}`}>
              <div
                className={`${headerBar} px-4 py-2 flex items-center justify-between`}
              >
                <span className="text-white text-xs font-black uppercase tracking-wider">
                  How It Works
                </span>
                <span className="bg-[#22A8F0] text-[#12151C] px-2 py-0.5 text-[10px] font-black uppercase">
                  3 Steps
                </span>
              </div>

              <ol className="p-5 space-y-4 text-sm">
                {[
                  {
                    step: "01",
                    title: "Share Your Neighborhood",
                    desc: "Tell us your area or nearest flood-prone intersection so we can plan LoRa coverage for nearby drains.",
                  },
                  {
                    step: "02",
                    title: "Plug In A Small Home Gateway",
                    desc: "Set a thumb-sized USB-C receiver near a window and connect it to home Wi-Fi—no mounting or outdoor cables.",
                  },
                  {
                    step: "03",
                    title: "Stream Live Street Alerts",
                    desc: "Sealed battery-powered drain sensors automatically relay real-time water levels through your gateway to the live map.",
                  },
                ].map((item) => (
                  <li key={item.step} className="flex items-start gap-3">
                    <span className="shrink-0 w-7 h-7 bg-[#12151C] text-[#FFE033] border border-[#334155] flex items-center justify-center text-xs font-black">
                      {item.step}
                    </span>
                    <div>
                      <p className="font-black text-xs uppercase tracking-wide">
                        {item.title}
                      </p>
                      <p className={`text-xs mt-0.5 leading-relaxed ${mutedText}`}>
                        {item.desc}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          {/* RIGHT 7 COLUMNS: Registration Form Card */}
          <div className={`lg:col-span-7 border-2 overflow-hidden ${cardSurface}`}>
            <div
              className={`${headerBar} px-5 py-2.5 flex items-center justify-between gap-2`}
            >
              <span className="text-white text-xs font-black uppercase tracking-wider">
                Gateway Host Registration
              </span>
              <span className="bg-[#FFE033] text-[#12151C] px-2 py-0.5 text-[10px] font-black uppercase">
                FORM.SYS // GATEWAY_HOST
              </span>
            </div>

            <div className="p-6 md:p-8">
              {/* SUCCESS STATE */}
              {status === "success" ? (
                <div
                  role="status"
                  aria-live="polite"
                  className="space-y-6 py-2"
                >
                  <div className="bg-[#22DF79] text-[#12151C] border-2 border-[#12151C] shadow-[4px_4px_0px_#12151C] p-5">
                    <div className="flex items-center gap-3.5 mb-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center border-2 border-[#12151C] bg-white">
                        <svg
                          className="h-6 w-6 text-[#12151C]"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          aria-hidden="true"
                        >
                          <path
                            strokeLinecap="square"
                            strokeLinejoin="miter"
                            strokeWidth={3}
                            d="M5 12l4 4L19 6"
                          />
                        </svg>
                      </div>

                      <div>
                        <p className="text-[10px] font-black uppercase tracking-widest">
                          Status: 200 // Confirmed
                        </p>
                        <h2 className="text-xl md:text-2xl font-black uppercase tracking-tight">
                          Registration Transmitted!
                        </h2>
                      </div>
                    </div>

                    <p className="text-sm font-bold leading-relaxed">
                      Thank you for stepping up to host a ValleyFlow gateway and
                      help bring real-time flood alerts to your neighborhood!
                    </p>
                  </div>

                  <div className={`border-2 p-4 ${subtleSurface}`}>
                    <p className="text-[11px] font-black uppercase tracking-wider text-[#22A8F0]">
                      Next Steps
                    </p>
                    <p className={`mt-1.5 text-sm leading-relaxed ${mutedText}`}>
                      We&apos;ll map out the flood-prone drains near your area
                      and follow up by email with gateway setup details.
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3">
                    <button
                      type="button"
                      onClick={() => setStatus("idle")}
                      className="flex-1 border-2 border-[#12151C] bg-[#FFE033] text-[#12151C] px-5 py-3.5 text-xs font-black uppercase tracking-wider shadow-[3px_3px_0px_#12151C] transition-transform hover:-translate-y-0.5 cursor-pointer"
                    >
                      + Register Another Neighborhood
                    </button>
                    <Link
                      href="/"
                      className={`flex-1 text-center border-2 px-5 py-3.5 text-xs font-black uppercase tracking-wider transition-colors ${
                        isDark
                          ? "bg-[#1E2532] border-[#334155] text-white hover:bg-[#273142]"
                          : "bg-[#12151C] border-[#12151C] text-white hover:bg-[#1f2430]"
                      }`}
                    >
                      Return To Map →
                    </Link>
                  </div>
                </div>
              ) : (
                <>
                  {/* ERROR STATE */}
                  {status === "error" && (
                    <div
                      role="alert"
                      aria-live="assertive"
                      className="mb-6 border-2 border-[#12151C] bg-[#F43F5E] p-4 text-white shadow-[4px_4px_0px_#12151C]"
                    >
                      <p className="text-[10px] font-black uppercase tracking-widest opacity-90">
                        Error // Transmission Failed
                      </p>
                      <h2 className="mt-0.5 text-lg font-black uppercase">
                        Registration Not Sent
                      </h2>
                      <p className="mt-1 text-xs font-semibold leading-relaxed">
                        We couldn&apos;t submit your registration. Your entries
                        have been preserved. Check your connection and try
                        again.
                      </p>
                    </div>
                  )}

                  <form
                    action="https://formspree.io/f/mwllbjry"
                    method="POST"
                    onSubmit={handleSubmit}
                    className="space-y-5"
                  >
                    <input
                      type="hidden"
                      name="_subject"
                      value="New Monitor A Neighborhood (Gateway Host) Registration"
                    />

                    {/* Honeypot spam protection */}
                    <div className="hidden" aria-hidden="true">
                      <label htmlFor="_gotcha">Leave this field empty</label>
                      <input
                        id="_gotcha"
                        type="text"
                        name="_gotcha"
                        tabIndex={-1}
                        autoComplete="off"
                      />
                    </div>

                    {/* Full Name */}
                    <div>
                      <label
                        htmlFor="name"
                        className="mb-1.5 block text-xs font-extrabold uppercase tracking-wider"
                      >
                        Full Name <span className="text-[#F43F5E]">*</span>
                      </label>
                      <input
                        type="text"
                        id="name"
                        name="name"
                        autoComplete="name"
                        required
                        disabled={status === "submitting"}
                        className={inputClasses}
                        placeholder="Jane Doe"
                      />
                    </div>

                    {/* Email Address */}
                    <div>
                      <label
                        htmlFor="email"
                        className="mb-1.5 block text-xs font-extrabold uppercase tracking-wider"
                      >
                        Email Address <span className="text-[#F43F5E]">*</span>
                      </label>
                      <input
                        type="email"
                        id="email"
                        name="_replyto"
                        autoComplete="email"
                        required
                        disabled={status === "submitting"}
                        className={inputClasses}
                        placeholder="jane@example.com"
                      />
                    </div>

                    {/* Neighborhood / Nearest Intersection */}
                    <div>
                      <label
                        htmlFor="location"
                        className="mb-1.5 block text-xs font-extrabold uppercase tracking-wider"
                      >
                        Neighborhood / Nearest Intersection{" "}
                        <span className="text-[#F43F5E]">*</span>
                      </label>
                      <input
                        type="text"
                        id="location"
                        name="location"
                        required
                        disabled={status === "submitting"}
                        className={inputClasses}
                        placeholder="e.g., Near University Dr & Sugar Rd, Edinburg"
                      />
                    </div>

                    {/* Optional Message */}
                    <div>
                      <label
                        htmlFor="message"
                        className="mb-1.5 block text-xs font-extrabold uppercase tracking-wider"
                      >
                        Flooding Notes Or Questions{" "}
                        <span className={`font-semibold ${mutedText}`}>
                          (Optional)
                        </span>
                      </label>
                      <textarea
                        id="message"
                        name="message"
                        rows={4}
                        disabled={status === "submitting"}
                        className={`${inputClasses} resize-none`}
                        placeholder="Let us know which streets flood near your home or if you have Wi-Fi near a front window..."
                      />
                    </div>

                    {/* Submit Button */}
                    <div className="pt-2">
                      <button
                        type="submit"
                        disabled={status === "submitting"}
                        className="flex w-full items-center justify-center gap-2.5 border-2 border-[#12151C] bg-[#22DF79] px-6 py-4 text-sm font-black uppercase tracking-wider text-[#12151C] shadow-[4px_4px_0px_#12151C] transition-all hover:-translate-y-0.5 hover:bg-[#3ef08e] active:translate-y-0 cursor-pointer disabled:cursor-wait disabled:opacity-70 disabled:hover:translate-y-0"
                      >
                        {status === "submitting" ? (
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
                            Transmitting...
                          </>
                        ) : (
                          <>
                            <svg
                              className="h-5 w-5"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                              aria-hidden="true"
                            >
                              <path
                                strokeLinecap="square"
                                strokeLinejoin="miter"
                                strokeWidth={2.5}
                                d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                              />
                            </svg>
                            {status === "error"
                              ? "Retry Registration"
                              : "Volunteer As Gateway Host →"}
                          </>
                        )}
                      </button>

                      <p
                        className={`mt-3 text-center text-[11px] font-bold uppercase tracking-wider ${mutedText}`}
                      >
                        {status === "submitting"
                          ? "Please wait — do not close this page"
                          : "Your information is sent securely via Formspree"}
                      </p>
                    </div>
                  </form>
                </>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}