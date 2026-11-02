"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Logo from "@/app/components/Logo";
import { db } from "@/app/lib/firebase";
import { collection, getDocs } from "firebase/firestore";

interface InventoryItem {
  id: string;
  name: string;
  description: string;
  inStock: number;
  needed: number;
  unitCost: number;
}

export default function Inventory() {
  const [inventoryData, setInventoryData] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchInventory = async () => {
      try {
        const querySnapshot = await getDocs(collection(db, "inventory"));
        const items: InventoryItem[] = [];
        
        querySnapshot.forEach((doc) => {
          const data = doc.data();
          items.push({ 
            id: doc.id, 
            name: data.name,
            description: data.description,
            inStock: data.inStock,
            needed: data.needed,
            unitCost: data.unitCost
          });
        });
        
        items.sort((a, b) => a.id.localeCompare(b.id));
        setInventoryData(items);
      } catch (error) {
        console.error("Error fetching inventory from Firebase:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchInventory();
  }, []);

  const totalNodesPossible = inventoryData.length > 0 
    ? Math.min(...inventoryData.map((item) => item.inStock)) 
    : 0;
    
  const totalFundingNeeded = inventoryData.reduce(
    (acc, item) => acc + (item.needed > item.inStock ? (item.needed - item.inStock) * item.unitCost : 0),
    0
  );

  return (
    <main className="min-h-screen bg-[#09090b] bg-[linear-gradient(to_right,#333_1px,transparent_1px),linear-gradient(to_bottom,#333_1px,transparent_1px)] bg-[size:32px_32px] text-white p-4 md:p-8 font-sans selection:bg-yellow-400 selection:text-black">
      <div className="max-w-7xl mx-auto space-y-12">
        
        <header className="relative flex flex-col md:flex-row justify-between items-start md:items-end gap-6 pt-6 pb-8 border-b-4 border-white">
          <div className="relative z-10">
            <Logo />
            <div className="mt-4 inline-block bg-black border-2 border-pink-500 px-4 py-2 shadow-[4px_4px_0px_#ec4899]">
              <p className="font-mono text-pink-500 text-sm md:text-base font-bold uppercase tracking-widest">
                &gt; PUBLIC_HARDWARE_INVENTORY_
              </p>
            </div>
          </div>

          <div className="flex flex-col items-start md:items-end gap-4">
            <Link
              href="/"
              className="group relative inline-flex items-center justify-center px-8 py-4 w-full md:w-auto font-black uppercase tracking-widest text-black bg-cyan-400 border-4 border-white transition-all shadow-[8px_8px_0px_#ffffff] hover:translate-x-1 hover:translate-y-1 hover:shadow-[2px_2px_0px_#ffffff]"
            >
              &lt; Return Home
            </Link>
          </div>
        </header>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-32 bg-black border-4 border-cyan-400 shadow-[12px_12px_0px_#06b6d4]">
            <div className="w-12 h-12 border-4 border-cyan-400 border-t-pink-500 rounded-full animate-spin mb-6"></div>
            <p className="text-cyan-400 font-mono font-bold text-xl uppercase animate-pulse">
              &gt; ESTABLISHING LINK TO FIRESTORE...
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="bg-black border-4 border-green-400 p-6 shadow-[8px_8px_0px_#4ade80] relative hover:-translate-y-1 transition-transform">
                <div className="absolute top-0 right-0 bg-green-400 text-black px-2 py-1 font-mono font-bold text-xs uppercase border-b-4 border-l-4 border-black">
                  DEPLOYMENT.CAPACITY
                </div>
                <p className="text-gray-400 font-mono text-sm uppercase mb-2">Complete Nodes Ready to Build</p>
                <p className="text-6xl font-black text-white">{totalNodesPossible}</p>
              </div>

              <div className="bg-black border-4 border-pink-500 p-6 shadow-[8px_8px_0px_#ec4899] relative hover:-translate-y-1 transition-transform">
                <div className="absolute top-0 right-0 bg-pink-500 text-black px-2 py-1 font-mono font-bold text-xs uppercase border-b-4 border-l-4 border-black">
                  MISSION.DEFICIT
                </div>
                <p className="text-gray-400 font-mono text-sm uppercase mb-2">Immediate Funding Requested</p>
                <p className="text-6xl font-black text-white">${totalFundingNeeded.toFixed(2)}</p>
              </div>
            </div>

            <div className="space-y-6">
              <div className="flex justify-between items-end border-b-4 border-white pb-2">
                <h2 className="text-3xl font-black uppercase">Hardware Stack Ledger</h2>
                <span className="font-mono text-cyan-400 text-sm font-bold animate-pulse hidden md:inline-block">
                  [LIVE_SYNC: ACTIVE]
                </span>
              </div>

              {inventoryData.length === 0 ? (
                <div className="bg-black border-4 border-yellow-400 p-8 text-center shadow-[8px_8px_0px_#fde047]">
                  <p className="text-yellow-400 font-mono font-bold uppercase text-lg">Ledger is empty.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-6">
                  {inventoryData.map((item) => {
                    // Automated status calculation logic
                    const isFullyStocked = item.inStock >= item.needed;
                    const statusText = isFullyStocked ? "STOCKED" : "CRITICAL";
                    const statusColor = isFullyStocked ? "bg-green-400" : "bg-pink-500";
                    const deficit = item.needed - item.inStock;

                    return (
                      <div 
                        key={item.id} 
                        className="bg-black border-4 border-zinc-700 p-6 transition-all duration-300 hover:border-yellow-400 hover:shadow-[8px_8px_0px_#fde047] hover:-translate-y-1 relative group"
                      >
                        {/* Dynamically rendered status badge */}
                        <div className={`absolute top-0 right-0 px-3 py-1 font-mono font-bold text-xs uppercase border-b-4 border-l-4 border-black text-black ${statusColor}`}>
                          {statusText}
                        </div>

                        <div className="flex flex-col md:flex-row justify-between gap-6">
                          <div className="flex-1">
                            <p className="font-mono text-yellow-400 font-bold text-sm mb-1">{item.id}</p>
                            <h3 className="text-2xl font-black uppercase text-white mb-2">{item.name}</h3>
                            <p className="text-gray-400 font-medium leading-relaxed max-w-2xl">{item.description}</p>
                          </div>

                          <div className="flex flex-row md:flex-col gap-8 md:gap-4 md:text-right font-mono">
                            <div>
                              <p className="text-xs text-gray-500 uppercase">In Stock</p>
                              <p className="text-2xl font-bold text-white">{item.inStock}</p>
                            </div>
                            <div>
                              <p className="text-xs text-gray-500 uppercase">Target Goal</p>
                              <p className="text-xl font-bold text-gray-400">{item.needed}</p>
                            </div>
                          </div>
                        </div>

                        {/* Conditional Deficit/Sponsor Callout */}
                        {!isFullyStocked && (
                          <div className="mt-6 pt-4 border-t-2 border-dashed border-zinc-700">
                            <Link
                              href="/donate"
                              className="inline-flex items-center gap-3 text-pink-500 hover:text-white font-mono font-bold uppercase text-sm transition-colors group-hover:underline"
                            >
                              <span>[ DEFICIT: {deficit} UNITS ] // SPONSOR THIS COMPONENT FOR ${( deficit * item.unitCost ).toFixed(2)}</span>
                              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                                <path strokeLinecap="square" strokeLinejoin="miter" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                              </svg>
                            </Link>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </main>
  );
}