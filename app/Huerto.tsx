"use client";

import Script from "next/script";
import { useRef, useState, type HTMLAttributes, type RefObject } from "react";

// The custom element from public/huerto-del-mar.js
type HuertoElement = HTMLElement & { goHuerto(): void; showAll(): void; setSpeed(n: number): void };

declare module "react" {
  // eslint-disable-next-line @typescript-eslint/no-namespace -- JSX only extends through its namespace
  namespace JSX {
    interface IntrinsicElements {
      "huerto-del-mar": HTMLAttributes<HTMLElement> & { ref?: RefObject<HuertoElement | null>; "wheel-zoom"?: boolean; "no-controls"?: boolean };
    }
  }
}

const SPEEDS = [1, 2, 4];

/** The pixel-art neighbourhood under the hero, following Madrid's clock */
export function Huerto() {
  const ref = useRef<HuertoElement>(null);
  const [speed, setSpeed] = useState(1);

  const button = "rounded-full border border-accent px-4 py-2.5 text-sm uppercase";

  return (
    <section id="huerto" aria-label="El Huerto del Mar" className="scroll-mt-4 bg-black text-accent">
      <Script src="/huerto-del-mar.js" strategy="lazyOnload" />
      <div className="relative">
        {/* Its own controls would sit under the fade, so these are drawn over it instead */}
        <huerto-del-mar ref={ref} wheel-zoom no-controls />
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,var(--color-black)_0,transparent_14%,transparent_93%,var(--color-black)_100%)]" />
        <div className="absolute bottom-6 left-1/2 flex -translate-x-1/2 flex-wrap justify-center gap-2 sm:bottom-16">
          <button type="button" onClick={() => ref.current?.goHuerto()} className={`${button} bg-accent text-black`}>
            Ir al huerto
          </button>
          <button type="button" onClick={() => ref.current?.showAll()} className={`${button} bg-black/70`}>
            Ver el barrio
          </button>
          {SPEEDS.map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={speed === n}
              aria-label={`Velocidad ×${n}`}
              onClick={() => {
                ref.current?.setSpeed?.(n);
                setSpeed(n);
              }}
              className={`${button} px-3 ${speed === n ? "bg-accent text-black" : "bg-black/70"}`}
            >
              ×{n}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
