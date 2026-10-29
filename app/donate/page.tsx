"use client";

import { useState } from "react";
import Link from "next/link";
import Logo from "@/app/components/Logo";

export default function Donate() {
  const [selectedAmount, setSelectedAmount] = useState<number | null>(120);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [customInputValue, setCustomInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const presetAmounts = [15, 30, 60, 120, 135];

  const handleCustomConfirm = () => {
    const val = parseFloat(customInputValue);
    if (!isNaN(val) && val > 0) {
      setSelectedAmount(val);
      setIsModalOpen(false);
    }
  };

  const handleProceedToCheckout = async () => {
    if (!selectedAmount || isLoading) return;

    setIsLoading(true);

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
        window.location.href = data.url; // Redirect directly to Stripe Checkout
      } else {
        alert("Failed to initiate checkout: " + (data.error || "Unknown error"));
        setIsLoading(false);
      }
    } catch (error) {
      console.error("Checkout Error:", error);
      alert("An error occurred starting checkout. Please try again.");
      setIsLoading(false);
    }
  };

  return (
    <>
      {/* Custom Amount Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-black border-4 border-pink-500 shadow-[12px_12px_0px_#ec4899] max-w-sm w-full p-8 relative">
            <div className="absolute top-0 right-0 bg-pink-500 text-black px-2 py-1 font-mono font-bold text-xs uppercase border-b-4 border-l-4 border-black">
              SYS.INPUT
            </div>
            
            <button 
              onClick={() => setIsModalOpen(false)}
              className="absolute -top-4 -right-4 bg-yellow-400 text-black border-4 border-black font-black w-10 h-10 flex items-center justify-center hover:scale-110 transition-transform"
            >
              X
            </button>

            <h2 className="text-2xl font-black uppercase text-white mb-6">
              Enter Amount
            </h2>

            <div className="relative mb-6">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-2xl font-black text-green-400">
                $
              </span>
              <input
                type="number"
                min="1"
                step="1"
                value={customInputValue}
                onChange={(e) => setCustomInputValue(e.target.value)}
                placeholder="0.00"
                className="w-full bg-zinc-900 border-4 border-white text-white font-black text-2xl py-4 pl-12 pr-4 outline-none focus:border-green-400 transition-colors"
                autoFocus
                onKeyDown={(e) => e.key === 'Enter' && handleCustomConfirm()}
              />
            </div>

            <button
              onClick={handleCustomConfirm}
              className="w-full bg-green-400 text-black border-4 border-black font-black uppercase tracking-widest py-4 hover:translate-x-1 hover:translate-y-1 hover:shadow-none shadow-[6px_6px_0px_#ffffff] transition-all"
            >
              Confirm Amount
            </button>
          </div>
        </div>
      )}

      <main className="min-h-screen bg-[#09090b] bg-[linear-gradient(to_right,#333_1px,transparent_1px),linear-gradient(to_bottom,#333_1px,transparent_1px)] bg-[size:32px_32px] text-white p-4 md:p-8 font-sans selection:bg-green-400 selection:text-black">
        <div className="max-w-4xl mx-auto space-y-12">
          
          {/* Header Section */}
          <header className="relative flex flex-col md:flex-row justify-between items-start md:items-end gap-6 pt-6 pb-8 border-b-4 border-white">
            <div className="relative z-10">
              <Logo />
              <div className="mt-4 inline-block bg-black border-2 border-green-400 px-4 py-2 shadow-[4px_4px_0px_#4ade80]">
                <p className="font-mono text-green-400 text-sm md:text-base font-bold uppercase tracking-widest">
                  &gt; FUND_THE_NETWORK_
                </p>
              </div>
            </div>

            <Link
              href="/"
              className="group relative inline-flex items-center justify-center px-6 py-4 font-black uppercase tracking-widest text-white bg-black border-4 border-white transition-all shadow-[8px_8px_0px_#ffffff] hover:translate-x-1 hover:translate-y-1 hover:shadow-[2px_2px_0px_#ffffff]"
            >
              <svg className="w-5 h-5 mr-3 rotate-180" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="square" strokeLinejoin="miter" strokeWidth={3} d="M14 5l7 7m0 0l-7 7m7-7H3" />
              </svg>
              Back to Map
            </Link>
          </header>

          {/* Main Donation Card */}
          <div className="bg-black border-4 border-green-400 shadow-[12px_12px_0px_#4ade80] p-8 md:p-12 relative">
            <div className="absolute top-0 right-0 bg-green-400 text-black px-3 py-1 font-mono font-bold text-sm uppercase border-b-4 border-l-4 border-black">
              SECURE.PORTAL
            </div>

            <h1 className="text-4xl md:text-5xl font-black uppercase text-white mb-6 tracking-tight">
              Fuel the <span className="text-green-400">ValleyFlow</span> Grid
            </h1>
            
            <p className="text-lg md:text-xl text-gray-300 font-medium mb-10 leading-relaxed">
              Our goal is to cover the Rio Grande Valley in real-time, open-source flood sensors. 
              Because our hardware stack is fully custom, <span className="bg-green-400 text-black px-2 font-bold">it takes about $120 to build and deploy one complete sensor node.</span>
            </p>

            {/* Donation Grid of 6 */}
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 md:gap-6 mb-12">
              {presetAmounts.map((amount) => (
                <button
                  key={amount}
                  onClick={() => setSelectedAmount(amount)}
                  className={`relative flex flex-col items-center justify-center py-6 border-4 border-white font-black uppercase tracking-widest text-2xl transition-all ${
                    selectedAmount === amount
                      ? "bg-green-400 text-black shadow-[6px_6px_0px_#ffffff] scale-[1.02] border-black"
                      : "bg-black text-white hover:bg-zinc-800 shadow-[4px_4px_0px_#4ade80]"
                  }`}
                >
                  ${amount}
                  {amount === 120 && (
                    <span className={`text-xs font-mono mt-2 ${selectedAmount === amount ? "text-black" : "text-green-400"}`}>
                      (1 NODE)
                    </span>
                  )}
                </button>
              ))}

              {/* Custom Amount Button */}
              <button
                onClick={() => setIsModalOpen(true)}
                className={`relative flex flex-col items-center justify-center py-6 border-4 font-black uppercase tracking-widest text-xl transition-all ${
                  selectedAmount && !presetAmounts.includes(selectedAmount)
                    ? "bg-pink-500 text-black shadow-[6px_6px_0px_#ffffff] scale-[1.02] border-black"
                    : "bg-black text-white border-pink-500 hover:bg-zinc-800 shadow-[4px_4px_0px_#ec4899]"
                }`}
              >
                {selectedAmount && !presetAmounts.includes(selectedAmount) ? (
                  <>
                    ${selectedAmount}
                    <span className="text-xs font-mono mt-2 text-black">
                      (CUSTOM)
                    </span>
                  </>
                ) : (
                  "CUSTOM"
                )}
              </button>
            </div>

            {/* Checkout Area */}
            <div className="border-t-4 border-white pt-8 text-center">
              <button
                onClick={handleProceedToCheckout}
                disabled={isLoading || !selectedAmount}
                className="group relative inline-flex items-center justify-center w-full md:w-auto px-8 md:px-12 py-6 font-black uppercase tracking-widest text-black bg-yellow-400 border-4 border-white transition-all shadow-[8px_8px_0px_#ffffff] hover:translate-x-1 hover:translate-y-1 hover:shadow-[2px_2px_0px_#ffffff] text-xl disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading
                  ? "CONNECTING_TO_STRIPE..."
                  : `Proceed to Checkout ${selectedAmount ? `($${selectedAmount})` : ""}`}
                
                {!isLoading && (
                  <svg className="w-6 h-6 ml-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                    <path strokeLinecap="square" strokeLinejoin="miter" d="M17 8l4 4m0 0l-4 4m4-4H3" />
                  </svg>
                )}
              </button>
              <p className="font-mono text-xs text-gray-500 mt-6 uppercase">
                Payments secured via Stripe. ValleyFlow is an open-source community initiative.
              </p>
            </div>

          </div>
        </div>
      </main>
    </>
  );
}