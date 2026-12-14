"use client";

import Script from "next/script";
import { useEffect, useRef, useState, type HTMLAttributes, type RefObject } from "react";
import { useStored } from "./useStored";

// The custom elements from public/huerto-del-mar.js and public/sala-de-ensayo.js
type HuertoElement = HTMLElement & { goHuerto(): void; showAll(): void; setSpeed(n: number): void };
type SalaElement = HTMLElement & { goSala(): void; showAll(): void; setSpeed(n: number): void };
type Escena = "huerto" | "sala";

declare module "react" {
  // eslint-disable-next-line @typescript-eslint/no-namespace -- JSX only extends through its namespace
  namespace JSX {
    interface IntrinsicElements {
      "huerto-del-mar": HTMLAttributes<HTMLElement> & { ref?: RefObject<HuertoElement | null>; "wheel-zoom"?: boolean; "no-controls"?: boolean };
      "sala-de-ensayo": HTMLAttributes<HTMLElement> & { ref?: RefObject<SalaElement | null>; "wheel-zoom"?: boolean; "no-controls"?: boolean };
    }
  }
}

const SPEEDS = [1, 2, 4];

const ESCENAS = {
  huerto: { label: "El Huerto del Mar", script: "/huerto-del-mar.js", ir: "Ir al huerto", todo: "Ver el barrio", descubre: "Descubre el huerto" },
  sala: { label: "La sala de ensayo", script: "/sala-de-ensayo.js", ir: "Ir a la sala", todo: "Ver la casa", descubre: "Descubre la sala" },
};

/** The hero's link down to whichever scene this visit shows */
export function DescubreEscena() {
  const [escena] = useStored("escena");
  return <>{ESCENAS[escena === "sala" ? "sala" : "huerto"].descubre}</>;
}

/** The pixel-art scene under the hero: the Huerto and the rehearsal room take turns, one per visit */
export function Huerto() {
  const ref = useRef<HuertoElement & SalaElement>(null);
  const [speed, setSpeed] = useState(1);
  const [escena, setEscena] = useState<Escena | null>(null);
  const [, store] = useStored("escena");
  const flipped = useRef(false);

  // Once per mount (StrictMode runs effects twice), so every visit to the home page flips it
  useEffect(() => {
    if (flipped.current) return;
    flipped.current = true;
    let prev: string | null = null;
    try {
      prev = localStorage.getItem("escena");
    } catch {}
    const next: Escena = prev === "huerto" ? "sala" : "huerto";
    store(next);
    setEscena(next);
  }, [store]);

  const e = ESCENAS[escena ?? "huerto"];

  const button = "rounded-full border border-accent px-4 py-2.5 text-sm uppercase";

  return (
    <section id="huerto" aria-label={e.label} className="scroll-mt-4 bg-black text-accent">
      {escena && <Script src={e.script} strategy="lazyOnload" />}
      <div className="relative">
        {/* Its own controls would sit under the fade, so these are drawn over it instead */}
        {escena === "sala" ? (
          <sala-de-ensayo ref={ref} wheel-zoom no-controls />
        ) : escena ? (
          <huerto-del-mar ref={ref} wheel-zoom no-controls />
        ) : (
          <div className="aspect-[960/536]" />
        )}
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,var(--color-black)_0,transparent_14%,transparent_93%,var(--color-black)_100%)]" />
        <div className="absolute bottom-6 left-1/2 flex -translate-x-1/2 flex-wrap justify-center gap-2 sm:bottom-16">
          <button type="button" onClick={() => (escena === "sala" ? ref.current?.goSala() : ref.current?.goHuerto())} className={`${button} bg-accent text-black`}>
            {e.ir}
          </button>
          <button type="button" onClick={() => ref.current?.showAll()} className={`${button} bg-black/70`}>
            {e.todo}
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
