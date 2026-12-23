"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { CadenaPublica } from "@/lib/cadenas";
import type { Energy } from "@/lib/franjas";
import { PITIDO, tienes } from "@/lib/buzon-reglas";
import { BUZON_INTRO, JINGLE_EVERY, JINGLES } from "@/lib/jingles";
import { nowPlaying } from "@/lib/schedule";
import { BUZON_NUEVO, cambiarBuzon, ESCUCHAR, OIR_ENTRADILLA, type PideEntradilla } from "./buzonEstado";
import { CambiaCadena } from "./CambiaCadena";
import { Microfono } from "./Grabadora";
import { cerrarMenu, Menu } from "./Menu";
import { useStored } from "./useStored";
import { createYoutubePlayer } from "./youtubePlayer";

export type RadioTrack = {
  id: string;
  spotifyUri: string;
  youtubeId?: string | null;
  title: string;
  artist: string;
  durationSec: number;
  // When the radio first saw it, so new songs come up more often; live sets have none
  firstSeenAt?: string;
  energy?: Energy | null;
  nocturna?: boolean;
};

// position and duration in ms; title only from YouTube, the video's own
export type Progress = { isPaused: boolean; position: number; duration: number; title?: string };

// setVolume takes 0–100. Spotify's embed has no volume or mute, so its player leaves both out.
export type Player = {
  load(track: RadioTrack, startAt: number): void;
  play(): void;
  /** For the buzón, heard in the middle of a song */
  pause(): void;
  setVolume?(volume: number): void;
  setMuted?(muted: boolean): void;
  destroy(): void;
};

type EmbedController = {
  loadUri(uri: string, preferVideo: boolean, startAt: number): void;
  play(): void;
  pause(): void;
  // playback_started is the only way to know the browser actually let us play:
  // the API has no autoplay-blocked event, and play() reports nothing back
  addListener(event: "ready" | "playback_started", handler: () => void): void;
  // The API wraps every payload as { data }, and playback_update is the only event
  // that reports pausing, including a pause done from Spotify's own controls
  addListener(event: "playback_update", handler: (e: { data: Progress }) => void): void;
  destroy(): void;
};

type IFrameAPI = {
  createController(
    el: HTMLElement,
    // theme dark is the only look the API exposes: flat dark instead of a background
    // tinted from the cover art. There is no compact or hide-controls option.
    opts: { uri: string; width: string; height: number; theme?: "dark" },
    callback: (controller: EmbedController) => void,
  ): void;
};

declare global {
  interface Window {
    onSpotifyIframeApiReady?: (api: IFrameAPI) => void;
  }
}

const SOURCE_KEY = "radio-source";
const VOLUME_KEY = "radio-volume";
const JINGLE_KEY = "radio-cortinilla";
const ANIM_KEY = "radio-animacion";
// Cada cuánto se mira si hay mensajes nuevos en el buzón
const BUZON_POLL_MS = 2 * 60_000;
// Los mensajes del buzón que este navegador ya ha oído, para no repetirlos en antena
const OIDOS_KEY = "radio-buzon-oidos";
// The logo's animations while a jingle plays, one per jingle in this order; globals.css has each one
const LOGO_ANIMS = ["baile", "ondas", "cinta", "neon", "glitch", "dibujo", "dibus"];
// La canción baja a esto mientras un mensaje del buzón suena por encima (solo YouTube tiene volumen)
const BAJO_MENSAJE = 0.3;
// Y a esto bajo una entradilla, que habla justo encima del arranque de la canción
const BAJO_ENTRADILLA = 0.15;

let spotifyApi: Promise<IFrameAPI> | undefined;

function loadSpotifyApi() {
  spotifyApi ??= new Promise((resolve) => {
    window.onSpotifyIframeApiReady = resolve;
    const script = document.createElement("script");
    script.src = "https://open.spotify.com/embed/iframe-api/v1";
    document.head.append(script);
  });
  return spotifyApi;
}

function Altavoz({ muted, className }: { muted: boolean; className: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />
      {muted ? <path d="M16 9l6 6M22 9l-6 6" /> : <path d="M16 8.5a5 5 0 0 1 0 7M19 5.5a9 9 0 0 1 0 13" />}
    </svg>
  );
}

/** `cadena` is the channel the server picked these tracks from: a switch rebuilds the player on the new list */
export function RadioPlayer({ tracks, thanks, cadena, cadenas }: { tracks: RadioTrack[]; thanks: string[]; cadena: string; cadenas: CadenaPublica[] }) {
  const container = useRef<HTMLDivElement>(null);
  const controller = useRef<Player>(null);
  const [source, setSource] = useState<"spotify" | "youtube">("youtube");
  // Mientras suena un mensaje del buzón, que el ticker lo diga
  const [buzon, setBuzon] = useState<boolean | "entradilla">(false);
  // Bumped by the Spotify/YouTube switch, so the player is rebuilt with the new choice
  const [choice, setChoice] = useState(0);
  // On a phone the player docks at the bottom of every page but the front one, and folds away
  const [folded, setFolded] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const progress = useRef<Progress>(null);
  // By id, not position: the list can change under the player when a song is added or removed
  const [current, setCurrent] = useState<string | null>(null);
  // Separate from `current`: the browser may refuse to play what we just loaded
  const [playing, setPlaying] = useState(false);
  const [videoTitle, setVideoTitle] = useState<string>();
  // /live plays its own sets, and two things sounding at once would be noise
  const pathname = usePathname();
  const live = pathname === "/live";

  // Held in a ref so the ▶ button can reach the scheduler that lives inside the effect
  const tuneIn = useRef<() => void>(() => {});
  const [storedVolume, setStoredVolume] = useStored(VOLUME_KEY);
  const volume = storedVolume !== null && /^\d+$/.test(storedVolume) ? Math.min(100, Number(storedVolume)) : 100;
  // The effect builds the players once, so it reads the latest volume from here
  const volumeRef = useRef(volume);
  const applyVolume = useRef<(volume: number) => void>(() => {});
  // Not remembered: coming back to a silent radio would look broken
  const [muted, setMuted] = useState(false);
  const mutedRef = useRef(false);
  const applyMute = useRef<(muted: boolean) => void>(() => {});

  function toggleMute() {
    mutedRef.current = !muted;
    setMuted(!muted);
    applyMute.current(!muted);
    // For the page's own sounds, like the snail's (Paseo.tsx)
    document.documentElement.toggleAttribute("data-silencio", !muted);
  }
  useEffect(() => {
    volumeRef.current = volume;
    applyVolume.current(volume);
  }, [volume]);

  // The player is built once and reads the latest list from here: the layout hands over a new
  // one whenever the server re-renders it, and rebuilding on that would cut the music mid-song
  const tracksRef = useRef(tracks);
  useEffect(() => {
    tracksRef.current = tracks;
  }, [tracks]);
  const hasTracks = tracks.length > 0;
  // Asks the server for the list again, so a song added meanwhile reaches every listener at the
  // next change of song, and everyone moves on to the same draw (lib/schedule.ts)
  const router = useRouter();
  const refreshList = useRef(() => router.refresh());
  useEffect(() => {
    refreshList.current = () => router.refresh();
  }, [router]);

  // Build the player up front so the radio can try to start on its own, and so the
  // button is instant when it can't: browsers only grant autoplay to origins the
  // visitor has already interacted with, so a first-timer still has to press play.
  useEffect(() => {
    if (!hasTracks || live) return;
    let cancelled = false;

    const jingle = new Audio();
    // globals.css makes the logo dance while this is on; the logo lives in the header, out of reach
    const showJingle = (on: boolean) => {
      const root = document.documentElement;
      if (on) {
        // How far the logo has to travel to sit in the middle of the screen, wherever the page is scrolled
        const logo = document.querySelector('header a[href="/"]')?.getBoundingClientRect();
        if (logo) {
          // The middle of what the menu's column leaves free
          const menu = parseFloat(getComputedStyle(document.body).paddingLeft);
          root.style.setProperty("--logo-dx", `${(menu + innerWidth) / 2 - (logo.left + logo.width / 2)}px`);
          root.style.setProperty("--logo-dy", `${innerHeight / 2 - (logo.top + logo.height / 2)}px`);
        }
      }
      root.toggleAttribute("data-cortinilla", on);
      if (!on) return root.removeAttribute("data-anim");
      // One of the logo's animations for the whole jingle, taking turns; remembered like the
      // jingles' order, so a new visit carries on with the next one
      root.style.setProperty("--fase", `${Number.isFinite(jingle.duration) ? jingle.duration : 16}s`);
      // ?cortinilla=<name> picks that animation, to try it out
      const tryOut = new URLSearchParams(location.search).get("cortinilla");
      if (tryOut && LOGO_ANIMS.includes(tryOut)) return void (root.dataset.anim = tryOut);
      let turn = 0;
      try {
        turn = Number(localStorage.getItem(ANIM_KEY)) || 0;
      } catch {}
      root.dataset.anim = LOGO_ANIMS[turn % LOGO_ANIMS.length];
      try {
        localStorage.setItem(ANIM_KEY, String((turn + 1) % LOGO_ANIMS.length));
      } catch {}
    };
    jingle.volume = volumeRef.current / 100;
    applyVolume.current = (v) => {
      jingle.volume = v / 100;
      controller.current?.setVolume?.(v);
    };
    // A tab only lets an <audio> start while hidden once it has played; until then a jingle
    // there would wait for the visitor to come back, and the radio with it
    let jingleReady = false;
    let songsSinceJingle = 0;
    // Remembered in the browser, so the order carries on across visits instead of starting
    // over with the first one every time
    let jinglesPlayed = 0;
    try {
      jinglesPlayed = Number(localStorage.getItem(JINGLE_KEY)) || 0;
    } catch {}
    let playingId: string | null = null;
    // Only YouTube has a mute; with Spotify the button isn't shown
    let usingYoutube = false;
    // Las que YouTube no ha podido poner en esta visita
    const sinVideo = new Set<string>();
    const sinVideoAqui = () => {
      if (playingId) sinVideo.add(playingId);
      next();
    };
    applyMute.current = (m) => {
      jingle.muted = m;
      controller.current?.setMuted?.(m);
    };

    // Declarations, not consts, so they can schedule each other
    // encima: un mensaje del buzón va a sonar sobre esta canción, y no hay que cortarlo
    // entradilla: la que debe sonar sobre su arranque, en vez de una al azar (para oír cómo queda)
    function playAt(index: number, startAt: number, encima = false, entradilla?: string) {
      // Re-tuning after a blocked autoplay would otherwise leave two chains running
      clearTimeout(timer.current);
      if (!encima) {
        buzonRun++;
        setBuzon(false);
        cambiarBuzon({ escuchando: false });
        jingle.pause();
        showJingle(false);
        controller.current?.setVolume?.(volumeRef.current);
      }
      // So the new song's first "paused at 0" report isn't taken for the end of the old one
      progress.current = null;
      const track = tracksRef.current[index];
      playingId = track.id;
      setCurrent(track.id);
      controller.current?.load(track, startAt);
      controller.current?.play();
      // Solo si la canción empieza desde el principio, y no encima de un mensaje del buzón
      if (startAt === 0 && !encima) ponEntradilla(track.id, entradilla);

      // Backup for when the player never reports an end, like a 30s preview that waits out
      // the full length. Every song starts a second or two after loading, so this timer
      // alone would cut its ending; it re-arms until the player stops reporting progress.
      let lastPosition = -1;
      function waitForEnd() {
        const p = progress.current;
        if (p && !p.isPaused && p.position < p.duration && p.position !== lastPosition) {
          lastPosition = p.position;
          timer.current = setTimeout(waitForEnd, p.duration - p.position + 250);
          return;
        }
        next();
      }
      timer.current = setTimeout(waitForEnd, (track.durationSec - startAt) * 1000);
      refreshList.current();
    }

    function next() {
      clearTimeout(timer.current);
      progress.current = null;
      // Spotify no arranca la siguiente con la pestaña oculta: desde aquí sigue YouTube, sin
      // guardarlo como elección (volver a Spotify pediría otro clic dentro de su reproductor)
      if (!usingYoutube && document.hidden && tracksRef.current.some((t) => t.youtubeId)) {
        controller.current?.destroy();
        controller.current = null;
        const target = document.createElement("div");
        container.current!.append(target);
        return void ponYoutube(target, next);
      }
      // The clock picks the next song in the shuffle, but from the top: by now the clock is a
      // few seconds into it. Each song and jingle adds that delay, so a long session drifts
      // from other listeners; a reload re-syncs.
      const playNext = (encima = false) => {
        const tracks = tracksRef.current;
        let at = Date.now();
        let np = nowPlaying(tracks, at)!;
        // A song that ends a moment before the clock does would otherwise play again; with
        // YouTube, the ones it can't play are skipped too
        for (let i = 0; i < tracks.length; i++) {
          const t = tracks[np.index];
          if (t.id !== playingId && !(usingYoutube && sinVideo.has(t.id))) break;
          at += (t.durationSec - np.offsetSec) * 1000 + 1;
          np = nowPlaying(tracks, at)!;
        }
        playAt(np.index, 0, encima);
      };
      if (++songsSinceJingle < JINGLE_EVERY || (document.hidden && !jingleReady)) return playNext();
      // Detrás de la cortinilla, sobre la canción que empieza, un mensaje del buzón: primero los que
      // aquí aún no se han oído, y luego cualquiera menos el de la vez anterior. Los personajes
      // de la portada cruzan al acabar (Paseo.tsx)
      const otros = buzonList.filter((m) => m.id !== ultimoEnAntena);
      const nuevo = buzonList.find((m) => !oidos.has(m.id)) ?? otros[Math.floor(Math.random() * otros.length)] ?? buzonList[0];
      ultimoEnAntena = nuevo?.id;
      const cruzan = () => window.dispatchEvent(new Event("radio:cortinilla"));
      const despues = () => {
        if (!nuevo) {
          cruzan();
          return playNext();
        }
        playNext(true);
        controller.current?.setVolume?.(volumeRef.current * BAJO_MENSAJE);
        ponMensajes([nuevo], () => {
          controller.current?.setVolume?.(volumeRef.current);
          cruzan();
        }, true, false);
      };
      if (!JINGLES.length) {
        if (nuevo) songsSinceJingle = 0;
        return despues();
      }
      songsSinceJingle = 0;
      jingle.src = JINGLES[jinglesPlayed++ % JINGLES.length];
      try {
        localStorage.setItem(JINGLE_KEY, String(jinglesPlayed % JINGLES.length));
      } catch {}
      jingle.onended = () => {
        jingleReady = true;
        despues();
      };
      // A jingle that can't play must not stop the radio
      const forced = jingleForced;
      jingleForced = false;
      jingle.play().then(
        () => showJingle(true),
        () => {
          // Autoplay said no to a forced one; the ▶ button tries it again
          if (forced) forceJingle = true;
          playNext();
        },
      );
      // The song player is paused now, which would bring back the ▶ button mid-jingle
      setPlaying(true);
    }

    // El buzón de la portada (MensajeBuzon.tsx). Después de cada cortinilla suena uno en antena,
    // y todos se pueden escuchar cuando uno quiera
    let buzonList: { id: string; at: string }[] = [];
    let ultimoEnAntena: string | undefined;
    let oidos = new Set<string>();
    try {
      oidos = new Set(JSON.parse(localStorage.getItem(OIDOS_KEY) ?? "[]"));
    } catch {}
    const oido = (id: string) => {
      oidos.add(id);
      try {
        // Solo los que siguen en el buzón: los demás ya se han borrado
        localStorage.setItem(OIDOS_KEY, JSON.stringify([...oidos].filter((o) => buzonList.some((m) => m.id === o))));
      } catch {}
    };
    const refreshBuzon = () =>
      fetch("/api/buzon")
        .then((r) => (r.ok ? r.json() : null))
        .then((d: { audios: typeof buzonList } | null) => {
          if (!d || cancelled) return;
          buzonList = d.audios;
          cambiarBuzon({ mensajes: buzonList.length });
        })
        .catch(() => {});
    // Las entradillas (lib/entradillas.ts): la voz de alguien presentando la canción que empieza
    let entradillas: { id: string; track: string }[] = [];
    const refreshEntradillas = () =>
      fetch("/api/entradillas")
        .then((r) => (r.ok ? r.json() : null))
        .then((d: { entradillas: typeof entradillas } | null) => {
          if (d && !cancelled) entradillas = d.entradillas;
        })
        .catch(() => {});
    const refreshAudios = () => (refreshBuzon(), refreshEntradillas());
    refreshAudios();
    const buzonPoll = setInterval(refreshAudios, BUZON_POLL_MS);
    let buzonRun = 0;
    let escuchando = false;

    /**
     * Los mensajes como en un contestador: la cortinilla del buzón si la hay, "Tienes N mensajes"
     * (sin aviso, se lo salta) y un pitido antes de cada uno; luego alAcabar
     */
    function ponMensajes(mensajes: { id: string }[], alAcabar: () => void, radioSonando = true, aviso = true) {
      const clips = [...(BUZON_INTRO ? [BUZON_INTRO] : []), ...(aviso ? [tienes(mensajes.length)] : []), ...mensajes.flatMap((m) => [PITIDO, `/api/buzon/${m.id}`])];
      const run = ++buzonRun;
      escuchando = true;
      setBuzon(true);
      cambiarBuzon({ escuchando: true });
      // The song player is paused now, which would bring back the ▶ button mid-message
      if (radioSonando) setPlaying(true);
      let i = 0;
      // Detrás de una cortinilla, su animación sigue en bucle en vez de cambiar por otra
      let shown = document.documentElement.hasAttribute("data-cortinilla");
      const done = () => {
        if (run !== buzonRun) return;
        jingle.onended = jingle.onerror = null;
        jingleReady = true;
        escuchando = false;
        setBuzon(false);
        cambiarBuzon({ escuchando: false });
        showJingle(false);
        alAcabar();
      };
      const play = () => {
        if (run !== buzonRun || cancelled) return;
        if (i >= clips.length) return done();
        const n = ++i;
        const src = clips[n - 1];
        jingle.src = src;
        // Uno que no carga no para la radio: pasa al siguiente. Un fallo llega a la vez por
        // onerror y por play(), y solo debe avanzar uno
        const siguiente = () => i === n && play();
        jingle.onended = jingle.onerror = siguiente;
        jingle.play().then(
          () => {
            // El logo baila con una sola animación por todos los mensajes
            if (!shown) showJingle(true);
            shown = true;
            const m = mensajes.find((x) => src.endsWith(x.id));
            if (m) oido(m.id);
          },
          // Si el navegador no deja sonar el primero, tampoco dejará los demás
          (e: DOMException) => (n === 1 && e.name === "NotAllowedError" ? done() : siguiente()),
        );
      };
      play();
    }

    // El botón de escuchar de la portada: todos los mensajes, del más nuevo al más viejo. Si la
    // radio sonaba la pausa, y al acabar vuelve a sintonizarla con el reloj; pulsado otra vez, para
    const escucharBuzon = () => {
      const sintonizada = playingId !== null;
      // Spotify tarda un par de segundos en volver, y entretanto el ticker no debe pedir ▶
      const volver = () => {
        setPlaying(true);
        playScheduled();
      };
      if (escuchando) {
        buzonRun++;
        escuchando = false;
        jingle.pause();
        jingle.onended = jingle.onerror = null;
        showJingle(false);
        setBuzon(false);
        cambiarBuzon({ escuchando: false });
        if (sintonizada) volver();
        return;
      }
      if (!buzonList.length) return;
      // Pausada desde los controles de Spotify o YouTube cuenta como apagada
      const sonaba = sintonizada && (!jingle.paused || !progress.current?.isPaused);
      if (sonaba) {
        clearTimeout(timer.current);
        controller.current?.pause();
      }
      ponMensajes(buzonList.toReversed(), () => (sonaba ? volver() : setPlaying(false)), sonaba);
    };
    window.addEventListener(ESCUCHAR, escucharBuzon);
    window.addEventListener(BUZON_NUEVO, refreshAudios);

    /** Una entradilla de esa canción, si tiene, encima de su arranque y con la canción más baja */
    function ponEntradilla(trackId: string, cual?: string) {
      const de = cual ? [{ id: cual }] : entradillas.filter((e) => e.track === trackId);
      if (!de.length) return;
      const run = ++buzonRun;
      setBuzon("entradilla");
      controller.current?.setVolume?.(volumeRef.current * BAJO_ENTRADILLA);
      const fin = () => {
        if (run !== buzonRun) return;
        jingle.onended = jingle.onerror = null;
        setBuzon(false);
        // La canción vuelve a su volumen poco a poco, en vez de de golpe
        let nivel = BAJO_MENSAJE;
        const sube = setInterval(() => {
          nivel = Math.min(1, nivel + 0.05);
          if (run === buzonRun) controller.current?.setVolume?.(volumeRef.current * nivel);
          if (nivel === 1 || run !== buzonRun) clearInterval(sube);
        }, 100);
      };
      jingle.src = `/api/entradillas/${de[Math.floor(Math.random() * de.length)].id}`;
      jingle.onended = jingle.onerror = fin;
      jingle.play().catch(fin);
    }

    // Oír una entradilla con su canción (oirEntradilla en buzonEstado.ts): la canción desde el
    // principio y la entradilla encima; al acabar, la radio sigue con el reloj
    let pendiente: { index: number; id: string } | null = null;
    const pideEntradilla = (e: Event) => {
      const pide = (e as CustomEvent<PideEntradilla>).detail;
      const index = tracksRef.current.findIndex((t) => t.id === pide.track);
      if (index < 0) return;
      pide.ok = true;
      // Sin reproductor aún, en cuanto esté listo
      if (!controller.current) return void (pendiente = { index, id: pide.id });
      tuned = true;
      playAt(index, 0, false, pide.id);
    };
    window.addEventListener(OIR_ENTRADILLA, pideEntradilla);
    // ?entradilla=<id> hace lo mismo al sintonizar, para probarla
    let entradillaUrl = new URLSearchParams(location.search).get("entradilla");

    function playScheduled() {
      const np = nowPlaying(tracksRef.current, Date.now())!;
      playAt(np.index, Math.floor(np.offsetSec));
    }
    // ?cortinilla in the address plays a jingle right away instead of waiting for it, to try them out
    let forceJingle = JINGLES.length > 0 && new URLSearchParams(location.search).has("cortinilla");
    let jingleForced = false;
    // ?buzon pone al sintonizar el último mensaje del buzón, como en antena, para probarlo
    let forceBuzon = new URLSearchParams(location.search).has("buzon");
    function start() {
      if (pendiente) {
        const { index, id } = pendiente;
        pendiente = null;
        return playAt(index, 0, false, id);
      }
      if (entradillaUrl) {
        const id = entradillaUrl;
        entradillaUrl = null;
        return void refreshEntradillas().then(() => {
          const e = entradillas.find((x) => x.id === id);
          const index = e ? tracksRef.current.findIndex((t) => t.id === e.track) : -1;
          if (index >= 0) playAt(index, 0, false, e!.id);
          else playScheduled();
        });
      }
      if (forceBuzon) {
        forceBuzon = false;
        return void refreshBuzon().then(() => {
          const ultimo = buzonList.at(-1);
          if (ultimo) ponMensajes([ultimo], playScheduled);
          else playScheduled();
        });
      }
      if (!forceJingle) return playScheduled();
      forceJingle = false;
      jingleForced = true;
      songsSinceJingle = JINGLE_EVERY - 1;
      next();
    }

    tuneIn.current = () => {
      // Phones only let an <audio> play from a tap, so unlock the jingle player on this one
      if (JINGLES.length && !forceJingle) {
        jingle.src = JINGLES[0];
        jingle.muted = true;
        jingle.play().then(() => {
          jingle.pause();
          jingle.muted = usingYoutube && mutedRef.current;
          jingleReady = true;
        }, () => {});
      }
      start();
    };

    let tuned = false;
    const onReady = () => {
      if (tuned) return;
      tuned = true;
      start();
    };
    const onProgress = (p: Progress) => {
      // The ended song keeps reporting "paused" for a while; during a jingle that's noise
      if (!jingle.paused) return;
      const prev = progress.current;
      progress.current = p;
      setPlaying(!p.isPaused);
      setVideoTitle(p.title);
      // Move on the moment the player says the song ended. Its messages arrive even in a
      // background tab, where Chrome slows timers down so much that the next song never came.
      // Spotify reports the end as paused at 0, YouTube as paused at the full length. Previews
      // last 30s and are left to the timer, or they'd race through the playlist.
      const ended = p.isPaused && (p.position === 0 || p.position >= p.duration - 500);
      if (ended && prev && !prev.isPaused && prev.duration > 35_000 && prev.duration - prev.position < 2000) next();
    };

    async function ponYoutube(target: HTMLElement, alListo: () => void) {
      const player = await createYoutubePlayer(target, { ready: alListo, progress: onProgress, unavailable: sinVideoAqui });
      if (cancelled) return player.destroy();
      controller.current = player;
      usingYoutube = true;
      applyVolume.current(volumeRef.current);
      applyMute.current(mutedRef.current);
      setSource("youtube");
    }

    (async () => {
      // Spotify has no ads, but its embed needs the visitor signed in to open.spotify.com in
      // that browser, which on a phone nobody is, and it can't start the next song in a hidden
      // tab. YouTube plays for anyone and carries on hidden, with the odd ad. So YouTube is the
      // default, and phones (a touch screen, or one as narrow as the mobile layout) always play
      // it; elsewhere the switch in the ticker can pick Spotify.
      let stored: string | null = null;
      try {
        stored = localStorage.getItem(SOURCE_KEY);
      } catch {}
      const youtube = tracksRef.current.some((t) => t.youtubeId) && (matchMedia("(pointer: coarse), (max-width: 639px)").matches || stored !== "spotify");
      // Both players replace the target node with their iframe, so give them one React doesn't own
      const target = document.createElement("div");
      // Always here, never in the page: moving an iframe reloads it and cuts the music,
      // so globals.css lays this box over the front page's slot instead
      container.current!.append(target);
      if (youtube) await ponYoutube(target, onReady);
      else {
        const api = await loadSpotifyApi();
        if (cancelled) return;
        setSource("spotify");
        const first = nowPlaying(tracksRef.current, Date.now())!;
        api.createController(target, { uri: tracksRef.current[first.index].spotifyUri, width: "100%", height: 80, theme: "dark" }, (c) => {
          controller.current = { load: (t, startAt) => c.loadUri(t.spotifyUri, false, startAt), play: () => c.play(), pause: () => c.pause(), destroy: () => c.destroy() };
          // The only signal the browser actually let us play; play() itself reports nothing
          c.addListener("playback_started", () => setPlaying(true));
          c.addListener("playback_update", (e) => onProgress(e.data));
          c.addListener("ready", onReady);
        });
      }
    })();

    return () => {
      cancelled = true;
      buzonRun++;
      clearInterval(buzonPoll);
      window.removeEventListener(OIR_ENTRADILLA, pideEntradilla);
      window.removeEventListener(ESCUCHAR, escucharBuzon);
      window.removeEventListener(BUZON_NUEVO, refreshAudios);
      cambiarBuzon({ escuchando: false });
      clearTimeout(timer.current);
      jingle.pause();
      showJingle(false);
      controller.current?.destroy();
      setPlaying(false);
      setCurrent(null);
    };
    // A new channel brings a whole new list (CambiaCadena's refresh), so the player starts
    // over on it instead of finishing the song first; tracksRef is up to date by now
  }, [hasTracks, choice, live, cadena]);

  const track = tracks.find((t) => t.id === current) ?? null;
  const gracias = thanks.length ? ` · Gracias a ${thanks.join(", ")}` : "";
  const ticker = live
    ? "Live · Directos del colectivo Discos Madera"
    : buzon === "entradilla" && track
      ? `Entradilla · Ahora suena: ${track.title} — ${track.artist} · Graba la tuya en /entradillas`
    : buzon
      ? "El buzón de Discos Madera · Mensajes de voz de los oyentes · Deja el tuyo con el micro de la portada"
    : !tracks.length
      ? "Todavía no suena nada · Añade la primera canción a la playlist"
      : playing && track
        ? `Ahora suena: ${(source === "youtube" && videoTitle) || `${track.title} — ${track.artist}`}${source === "spotify" ? " · ¿Solo oyes 30 segundos? Inicia sesión en open.spotify.com" : ""}${gracias}`
        : `Discos Madera Radio · ${tracks.length} canciones en antena · Pulsa ▶ para sintonizar, o dale al play del reproductor${gracias}`;

  const marquee = (
    <div className="marquee flex w-max">
      {[0, 1].map((half) => (
        <span key={half} className="flex">
          {[0, 1, 2].map((i) => (
            <span key={i} className="px-4">
              {ticker}
            </span>
          ))}
        </span>
      ))}
    </div>
  );
  // Play, or the volume once it sounds, and the mic: they live in the menu (Menu.tsx)
  const enMenu = "grid w-12 shrink-0 place-items-center hover:bg-black hover:text-accent";
  const controles = (
    <>
      {!live && tracks.length > 0 && !playing && (
        <button onClick={() => tuneIn.current()} aria-label="Sintonizar la radio" className={enMenu}>
          <svg viewBox="0 0 24 24" className="size-7" fill="currentColor" aria-hidden>
            <path d="M5 2l16 10L5 22z" />
          </svg>
        </button>
      )}
      {/* Spotify's embed can't be turned down or muted from outside, so only YouTube gets it */}
      {playing && source === "youtube" && (
        <div className="group/vol relative flex w-12 shrink-0">
          <button onClick={toggleMute} aria-pressed={muted} aria-label={muted ? "Activar el sonido" : "Silenciar"} className="grid w-full place-items-center hover:bg-black hover:text-accent">
            <Altavoz muted={muted} className="size-7" />
          </button>
          {/* Comes out on hover: to the right of the folded column (fixed, or the column's scroll
              would clip it), over the song's name in the open panel. A phone has its own buttons. */}
          <label className="fixed left-[calc(var(--rail-w)-0.75rem)] hidden h-12 pl-3 group-hover/vol:flex group-has-focus-visible/vol:flex group-active/vol:flex pointer-coarse:hidden! max-sm:in-[#menu-plegado]:hidden! in-[#menu]:absolute in-[#menu]:right-full in-[#menu]:left-auto in-[#menu]:h-full in-[#menu]:pl-0">
            <span className="flex items-center border-2 border-black bg-accent px-3 in-[#menu]:border-y-0 in-[#menu]:border-r-0">
              <input type="range" min={0} max={100} value={volume} onChange={(e) => setStoredVolume(e.target.value)} aria-label="Volumen" className="w-28 accent-black" />
            </span>
          </label>
        </div>
      )}
      {playing && track && (
        <Link href={`/entradillas?tema=${track.id}`} onClick={cerrarMenu} aria-label={`Grabar una entradilla para ${track.title}`} title="Graba una entradilla para esta canción" className={enMenu}>
          <Microfono className="size-6" />
        </Link>
      )}
    </>
  );

  return (
    <>
      <Menu title={live ? "Live" : (track?.title ?? "Discos Madera Radio")} artist={live ? "Directos del colectivo" : (track?.artist ?? `${tracks.length} canciones en antena`)} controles={controles} ticker={marquee} cadenas={cadenas} />
      <div className="ticker flex items-center bg-black font-mono text-sm uppercase text-accent">
        <p className="sr-only" aria-live="polite">
          {ticker}
        </p>
        <div className="min-w-0 flex-1 overflow-hidden whitespace-nowrap py-2" aria-hidden>
          {marquee}
        </div>
        {/* The channel switch rides here beside the source one; a phone has no room, so its
            menu carries it instead (Menu.tsx) */}
        {/* A hairline sets it apart from the Spotify / YouTube pills beside it */}
        <CambiaCadena cadenas={cadenas} className="ml-4 border-r border-accent/30 pr-3 text-xs max-sm:hidden" />
        {/* Phones always play YouTube, so they get no switch */}
        {!live && tracks.some((t) => t.youtubeId) && (
          <div role="group" aria-label="Escuchar con" className="flex gap-1 pl-4 text-xs pointer-coarse:hidden max-sm:hidden">
            {(["spotify", "youtube"] as const).map((s) => (
              <button
                key={s}
                aria-pressed={source === s}
                onClick={() => {
                  if (source === s) return;
                  try {
                    localStorage.setItem(SOURCE_KEY, s);
                  } catch {}
                  setChoice((c) => c + 1);
                }}
                className="px-1.5 py-0.5 hover:text-white aria-pressed:bg-accent aria-pressed:text-black"
              >
                {s === "spotify" ? "Spotify" : "YouTube"}
              </button>
            ))}
          </div>
        )}
        {!live && tracks.length > 0 && !playing && (
          <button onClick={() => tuneIn.current()} aria-label="Sintonizar la radio" className="py-2 pl-4 pr-6 text-lg leading-none hover:text-white">
            ▶
          </button>
        )}
        {playing && (
          <span className="flex items-center gap-2 pl-4 pr-6 text-xs font-bold">
            <span className="size-2 rounded-full bg-accent motion-safe:animate-pulse" /> Live
          </span>
        )}
      </div>
      <div
        ref={container}
        id="radio"
        data-source={source}
        data-on={current !== null || undefined}
        data-folded={folded || undefined}
        // Visible as soon as a track is loaded, never gated on `playing`: on iOS and Android
        // the gesture has to happen inside Spotify's own iframe, so hiding it until playback
        // is confirmed leaves a phone with no way to ever start the radio.
        // YouTube needs a video-shaped box; Spotify's iframe sets its own 80px height
        className={`fixed right-4 bottom-4 z-10 w-[min(360px,calc(100%-2rem))] overflow-hidden rounded-xl shadow-xl empty:hidden ${source === "youtube" ? "aspect-video" : ""} ${current === null ? "invisible" : ""}`}
      />
      {/* Only shown by globals.css, on a phone and away from the front page */}
      <button onClick={() => setFolded(!folded)} aria-expanded={!folded} aria-controls="radio" className="radio-toggle fixed right-3 z-10 hidden items-center rounded-t-md bg-black px-3 py-2.5 font-mono text-xs uppercase text-accent">
        {folded ? "▴ Reproductor" : "▾ Ocultar"}
      </button>
    </>
  );
}
