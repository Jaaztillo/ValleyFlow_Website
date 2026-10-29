
"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

type FormStatus = "idle" | "submitting" | "success" | "error";

export default function AdoptADrain() {
  const [status, setStatus] = useState<FormStatus>("idle");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = event.currentTarget;
    setStatus("submitting");

    try {
      const response = await fetch(
        "https://formspree.io/f/mwllbjry",
        {
          method: "POST",
          body: new FormData(form),
          headers: {
            Accept: "application/json",
          },
        }
      );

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

  return (
    <main className="relative flex min-h-screen items-center justify-center bg-[#09090b] bg-[linear-gradient(to_right,#333_1px,transparent_1px),linear-gradient(to_bottom,#333_1px,transparent_1px)] bg-[size:32px_32px] p-4 font-sans text-white selection:bg-yellow-400 selection:text-black md:p-8">
      <div className="relative z-10 mx-auto w-full max-w-3xl pt-6 pb-16">
        {/* Header & Back Button */}
        <div className="mb-10">
          <Link
            href="/"
            className="group mb-8 inline-flex items-center gap-2 border-2 border-black bg-cyan-400 px-5 py-2.5 text-xs font-mono font-bold uppercase tracking-widest text-black shadow-[4px_4px_0px_#ffffff] transition-all hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-[1px_1px_0px_#ffffff]"
          >
            <svg
              className="h-4 w-4 transition-transform group-hover:-translate-x-1"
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
            &lt; Back To Dashboard_
          </Link>

          <h1 className="mb-4 text-5xl font-black uppercase tracking-tighter text-white drop-shadow-[5px_5px_0px_#ec4899] md:text-7xl">
            Adopt A Drain
          </h1>

          <div className="inline-block border-2 border-yellow-400 bg-black px-4 py-2 shadow-[4px_4px_0px_#fde047]">
            <p className="font-mono text-sm font-bold uppercase tracking-wide text-yellow-300 md:text-base">
              Help keep the Rio Grande Valley flood-free by committing to
              clear local storm drains before heavy rains.
            </p>
          </div>
        </div>

        {/* Form Container */}
        <div className="relative border-4 border-white bg-black p-8 shadow-[14px_14px_0px_#06b6d4] md:p-10">
          {/* Decorative Tech Tag */}
          <div className="absolute -top-4 right-6 border-2 border-black bg-pink-500 px-3 py-1 text-xs font-mono font-bold uppercase text-black shadow-[2px_2px_0px_#ffffff]">
            FORM.SYS // HOST_SIGNUP
          </div>

          {/* SUCCESS STATE */}
          {status === "success" ? (
            <div
              role="status"
              aria-live="polite"
              className="space-y-6 pt-4"
            >
              <div className="border-4 border-black bg-yellow-400 p-5 text-black shadow-[8px_8px_0px_#06b6d4]">
                <div className="mb-4 flex items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center border-2 border-black bg-cyan-400">
                    <svg
                      className="h-7 w-7"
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
                    <p className="font-mono text-xs font-bold uppercase tracking-widest">
                      Status: 200 // OK
                    </p>
                    <h2 className="text-2xl font-black uppercase tracking-tight md:text-3xl">
                      Registration Transmitted!
                    </h2>
                  </div>
                </div>

                <p className="font-mono text-sm font-bold leading-relaxed">
                  Your registration was submitted successfully. Thank you
                  for helping keep the Rio Grande Valley flood-free!
                </p>
              </div>

              <div className="border-2 border-cyan-400 bg-zinc-950 p-4">
                <p className="font-mono text-xs font-bold uppercase tracking-widest text-cyan-400">
                  // NEXT STEPS
                </p>
                <p className="mt-2 font-mono text-sm text-white">
                  Your information has been sent for processing. Keep an
                  eye on your email for any follow-up.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setStatus("idle")}
                className="w-full border-4 border-white bg-cyan-400 px-6 py-4 font-black uppercase tracking-widest text-black shadow-[6px_6px_0px_#ec4899] transition-all hover:translate-x-1 hover:translate-y-1 hover:shadow-[2px_2px_0px_#ec4899] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-yellow-400"
              >
                + Register Another Drain
              </button>
            </div>
          ) : (
            <>
              {/* ERROR STATE */}
              {status === "error" && (
                <div
                  role="alert"
                  aria-live="assertive"
                  className="mb-8 border-4 border-white bg-red-600 p-5 text-white shadow-[8px_8px_0px_#ec4899]"
                >
                  <p className="mb-2 font-mono text-xs font-bold uppercase tracking-widest">
                    ERROR // TRANSMISSION FAILED
                  </p>
                  <h2 className="mb-2 text-2xl font-black uppercase">
                    Registration Not Sent!
                  </h2>
                  <p className="font-mono text-sm leading-relaxed">
                    We couldn't submit your registration. Your entries
                    have been preserved. Check your connection and try
                    again. If the problem persists, please try again later.
                  </p>
                </div>
              )}

              <form
                action="https://formspree.io/f/mwllbjry"
                method="POST"
                onSubmit={handleSubmit}
                className="space-y-6"
              >
                <input
                  type="hidden"
                  name="_subject"
                  value="New Adopt A Drain Registration"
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

                {/* Name Field */}
                <div>
                  <label
                    htmlFor="name"
                    className="mb-2 block font-mono text-xs font-bold uppercase tracking-widest text-cyan-400"
                  >
                    Full Name_
                  </label>
                  <input
                    type="text"
                    id="name"
                    name="name"
                    autoComplete="name"
                    required
                    disabled={status === "submitting"}
                    className="w-full border-2 border-white bg-zinc-900 p-4 font-mono text-sm text-white placeholder-zinc-600 transition-all focus:border-yellow-400 focus:bg-black focus:outline-none focus:shadow-[4px_4px_0px_#fde047] disabled:cursor-not-allowed disabled:opacity-60"
                    placeholder="Jane Doe"
                  />
                </div>

                {/* Email Field */}
                <div>
                  <label
                    htmlFor="email"
                    className="mb-2 block font-mono text-xs font-bold uppercase tracking-widest text-cyan-400"
                  >
                    Email Address_
                  </label>
                  <input
                    type="email"
                    id="email"
                    name="_replyto"
                    autoComplete="email"
                    required
                    disabled={status === "submitting"}
                    className="w-full border-2 border-white bg-zinc-900 p-4 font-mono text-sm text-white placeholder-zinc-600 transition-all focus:border-yellow-400 focus:bg-black focus:outline-none focus:shadow-[4px_4px_0px_#fde047] disabled:cursor-not-allowed disabled:opacity-60"
                    placeholder="jane@example.com"
                  />
                </div>

                {/* Drain Location Field */}
                <div>
                  <label
                    htmlFor="location"
                    className="mb-2 block font-mono text-xs font-bold uppercase tracking-widest text-cyan-400"
                  >
                    Drain Location / Intersection_
                  </label>
                  <input
                    type="text"
                    id="location"
                    name="location"
                    required
                    disabled={status === "submitting"}
                    className="w-full border-2 border-white bg-zinc-900 p-4 font-mono text-sm text-white placeholder-zinc-600 transition-all focus:border-yellow-400 focus:bg-black focus:outline-none focus:shadow-[4px_4px_0px_#fde047] disabled:cursor-not-allowed disabled:opacity-60"
                    placeholder="e.g., NW corner of University Dr & Sugar Rd"
                  />
                </div>

                {/* Optional Message Field */}
                <div>
                  <label
                    htmlFor="message"
                    className="mb-2 block font-mono text-xs font-bold uppercase tracking-widest text-cyan-400"
                  >
                    Why do you want to help? (Optional)_
                  </label>
                  <textarea
                    id="message"
                    name="message"
                    rows={4}
                    disabled={status === "submitting"}
                    className="w-full resize-none border-2 border-white bg-zinc-900 p-4 font-mono text-sm text-white placeholder-zinc-600 transition-all focus:border-yellow-400 focus:bg-black focus:outline-none focus:shadow-[4px_4px_0px_#fde047] disabled:cursor-not-allowed disabled:opacity-60"
                    placeholder="I live nearby and want to prevent street flooding..."
                  />
                </div>

                {/* Submit Button */}
                <div className="pt-4">
                  <button
                    type="submit"
                    disabled={status === "submitting"}
                    className="flex w-full items-center justify-center gap-3 border-4 border-white bg-yellow-400 px-8 py-5 font-black uppercase tracking-widest text-black shadow-[8px_8px_0px_#ffffff] transition-all hover:translate-x-1 hover:translate-y-1 hover:shadow-[2px_2px_0px_#ffffff] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-400 disabled:cursor-wait disabled:opacity-70 disabled:hover:translate-x-0 disabled:hover:translate-y-0"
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
                            strokeWidth={3}
                            d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                          />
                        </svg>
                        {status === "error"
                          ? "Retry Registration"
                          : "Send Registration Email"}
                      </>
                    )}
                  </button>

                  <p className="mt-4 text-center font-mono text-xs text-zinc-500">
                    {status === "submitting"
                      ? "PLEASE WAIT // DO NOT CLOSE THIS PAGE"
                      : "YOUR INFORMATION WILL BE SENT SECURELY"}
                  </p>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </main>
  );
}