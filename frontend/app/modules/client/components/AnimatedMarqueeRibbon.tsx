"use client";

import React from "react";

export default function AnimatedMarqueeRibbon() {
  const cinemaItems = Array.from({ length: 12 });
  const movieItems = Array.from({ length: 12 });

  return (
    <section
      aria-label="Cineme Animated Ribbons"
      className="relative w-full overflow-hidden py-10 sm:py-14 select-none pointer-events-none"
    >
      <div className="relative flex flex-col items-center justify-center">
        <div
          className="relative z-20 w-[130vw] -ml-[15vw] py-3 sm:py-4 md:py-4.5 transform -rotate-2 md:-rotate-3 overflow-hidden"
          style={{
            background: "linear-gradient(90deg, #ea580c 0%, #f97316 35%, #f59e0b 70%, #facc15 100%)",
            boxShadow: "0 8px 30px rgba(249, 115, 22, 0.45)",
          }}
        >
          <div className="flex w-max animate-marquee-left">
            <div className="flex shrink-0 items-center">
              {cinemaItems.map((_, i) => (
                <div key={i} className="flex items-center">
                  <span className="mx-3 sm:mx-5 text-white/95 text-xs sm:text-sm md:text-base leading-none">
                    •
                  </span>
                  <span className="text-white font-black text-lg sm:text-xl md:text-2xl tracking-[0.22em] uppercase drop-shadow-[0_2px_4px_rgba(0,0,0,0.3)]">
                    CINEMA
                  </span>
                </div>
              ))}
            </div>

            <div className="flex shrink-0 items-center" aria-hidden="true">
              {cinemaItems.map((_, i) => (
                <div key={`clone-${i}`} className="flex items-center">
                  <span className="mx-3 sm:mx-5 text-white/95 text-xs sm:text-sm md:text-base leading-none">
                    •
                  </span>
                  <span className="text-white font-black text-lg sm:text-xl md:text-2xl tracking-[0.22em] uppercase drop-shadow-[0_2px_4px_rgba(0,0,0,0.3)]">
                    CINEMA
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div
          className="relative z-10 w-[130vw] -ml-[15vw] -mt-3 sm:-mt-4 md:-mt-5 py-3 sm:py-4 md:py-4.5 transform rotate-1 md:rotate-[1.5deg] overflow-hidden"
          style={{
            background: "linear-gradient(90deg, #b91c1c 0%, #dc2626 35%, #ea580c 70%, #f97316 100%)",
            boxShadow: "0 8px 30px rgba(220, 38, 38, 0.45)",
          }}
        >
          <div className="flex w-max animate-marquee-right">
            <div className="flex shrink-0 items-center">
              {movieItems.map((_, i) => (
                <div key={i} className="flex items-center">
                  <span className="mx-3 sm:mx-5 text-white/95 text-xs sm:text-sm md:text-base leading-none">
                    ★
                  </span>
                  <span className="text-white font-black text-lg sm:text-xl md:text-2xl tracking-[0.22em] uppercase drop-shadow-[0_2px_4px_rgba(0,0,0,0.3)]">
                    MOVIES
                  </span>
                </div>
              ))}
            </div>

            <div className="flex shrink-0 items-center" aria-hidden="true">
              {movieItems.map((_, i) => (
                <div key={`clone-${i}`} className="flex items-center">
                  <span className="mx-3 sm:mx-5 text-white/95 text-xs sm:text-sm md:text-base leading-none">
                    ★
                  </span>
                  <span className="text-white font-black text-lg sm:text-xl md:text-2xl tracking-[0.22em] uppercase drop-shadow-[0_2px_4px_rgba(0,0,0,0.3)]">
                    MOVIES
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
