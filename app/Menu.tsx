"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import type { CadenaPublica } from "@/lib/cadenas";
import { CambiaCadena } from "./CambiaCadena";

const LINKS = [
  { href: "/pon-un-tema", label: "Pon un tema" },
  { href: "/artistas", label: "Artistas" },
  { href: "/lo-mejor-2026", label: "The best of 2026" },
  { href: "/live", label: "Live" },
  { href: "/madera-tools", label: "Madera Tools" },
  // Fuera del menú: el archivo, al que se llega desde la portada, y /programas, solo por su dirección
];

export const cerrarMenu = () => document.getElementById("menu")?.hidePopover();

const Casa = () => (
  <svg viewBox="0 0 24 24" className="size-7" fill="currentColor" aria-hidden>
    <path d="M12 3 1.5 12.5H5V21h5v-6h4v6h5v-8.5h3.5z" />
  </svg>
);

const Flecha = ({ className = "w-8" }: { className?: string }) => (
  <svg viewBox="0 0 32 16" className={`shrink-0 ${className}`} fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden>
    <path d="M0 8h30M22 1l8 7-8 7" />
  </svg>
);

/**
 * The menu down the left side: folded it's a narrow column (on a phone, a bar along the bottom,
 * within reach of the thumb, whose pages scroll sideways), always there, and its arrow unfolds
 * the whole panel, with what's playing, the pages and the ticker. The panel is a browser popover,
 * so Esc or a click outside folds it back; globals.css slides it out of the column or bar and, on a wide
 * screen, makes the page step aside instead of being covered.
 */
export function Menu({ title, artist, controles, ticker, cadenas }: { title: string; artist: string; controles: ReactNode; ticker: ReactNode; cadenas: CadenaPublica[] }) {
  const pathname = usePathname();

  return (
    <>
      <div id="menu-plegado" className="fixed inset-x-0 bottom-0 z-30 h-(--rail-h) border-t-2 border-black bg-accent text-black sm:inset-y-0 sm:right-auto sm:h-svh sm:w-(--rail-w) sm:overflow-y-auto sm:border-t-0 sm:border-r-2 sm:p-2">
        <div className="flex h-full divide-x-2 divide-black sm:h-auto sm:min-h-full sm:flex-col sm:divide-x-0 sm:divide-y-2 sm:border-2 sm:border-black">
          <button popoverTarget="menu" aria-label="Desplegar el menú" className="grid w-12 shrink-0 sm:h-12 sm:w-auto place-items-center hover:bg-black hover:text-accent">
            <Flecha className="w-6 max-sm:-rotate-90 sm:w-8" />
          </button>
          <Link href="/" aria-label="Portada" className="grid w-12 shrink-0 sm:h-12 sm:w-auto place-items-center hover:bg-black hover:text-accent">
            <Casa />
          </Link>
          <div className="flex shrink-0 divide-x-2 divide-black empty:hidden sm:block sm:divide-x-0 sm:divide-y-2 sm:*:h-12 sm:*:w-full">{controles}</div>
          <nav aria-label="Páginas" className="flex min-w-0 flex-1 divide-x-2 divide-black max-sm:overflow-x-auto max-sm:[scrollbar-width:none] sm:flex-col sm:divide-x-0 sm:divide-y-2">
            {LINKS.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                aria-current={pathname === href ? "page" : undefined}
                className="grid flex-auto place-items-center px-5 font-display text-base sm:px-0 sm:py-2 sm:text-[clamp(0.8rem,1.85svh,1.4rem)] uppercase leading-none whitespace-nowrap hover:bg-black hover:text-accent aria-[current=page]:bg-black aria-[current=page]:text-accent"
              >
                <span className="sm:rotate-180 sm:[writing-mode:vertical-rl]">{label}</span>
              </Link>
            ))}
          </nav>
        </div>
      </div>
      <div id="menu" popover="auto" className="fixed inset-y-0 right-auto left-0 m-0 h-dvh max-h-none w-(--menu-w) max-w-none overflow-y-auto border-r-2 border-black bg-accent p-3 text-black sm:p-5">
        <div className="flex min-h-full flex-col border-2 border-black">
          <div className="flex h-16 shrink-0 divide-x-2 divide-black border-b-2 border-black">
            <Link href="/" onClick={cerrarMenu} aria-label="Portada" className="grid w-12 shrink-0 place-items-center hover:bg-black hover:text-accent">
              <Casa />
            </Link>
            <div className="flex min-w-0 flex-1 flex-col justify-center px-3">
              <p className="truncate font-bold">{title}</p>
              <p className="truncate text-xs">{artist}</p>
            </div>
            {controles}
            <button onClick={cerrarMenu} aria-label="Cerrar el menú" className="grid w-12 shrink-0 place-items-center text-3xl leading-none hover:bg-black hover:text-accent">
              ×
            </button>
          </div>
          <nav aria-label="Páginas" className="flex flex-1 flex-col">
            {LINKS.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                onClick={cerrarMenu}
                aria-current={pathname === href ? "page" : undefined}
                className="menu-fila flex min-h-16 flex-1 items-center justify-between gap-4 border-t-2 border-black bg-accent px-4 first:border-t-0 font-display text-3xl uppercase leading-none aria-[current=page]:bg-black aria-[current=page]:text-accent"
              >
                {label}
                <Flecha />
              </Link>
            ))}
          </nav>
          {/* On a phone the ticker has no room for the channel switch, so it comes in here */}
          <CambiaCadena cadenas={cadenas} className="border-t-2 border-black bg-black p-3 text-base text-accent *:py-2 sm:hidden" />
          <div aria-hidden className="shrink-0 overflow-hidden whitespace-nowrap bg-black py-3 text-sm uppercase text-accent">
            {ticker}
          </div>
        </div>
      </div>
    </>
  );
}
