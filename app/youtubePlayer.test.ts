import { expect, test, vi } from "vitest";
import { createYoutubePlayer } from "./youtubePlayer";

test("▶ antes de que YouTube esté listo no falla: la canción se carga en cuanto lo está", async () => {
  // Como el de verdad: antes de onReady el reproductor aún no tiene sus métodos
  const real: Record<string, unknown> = {};
  const loadVideoById = vi.fn();
  let onReady = () => {};
  function Player(_: unknown, opts: { events: { onReady(): void } }) {
    onReady = opts.events.onReady;
    return real;
  }
  vi.stubGlobal("window", { YT: { Player } });
  vi.stubGlobal("document", {
    createElement: () => ({}),
    head: { append: () => (window.onYouTubeIframeAPIReady as () => void)() },
  });
  const ready = vi.fn();
  const player = await createYoutubePlayer({} as HTMLElement, { ready, progress() {} });

  player.load({ youtubeId: "abc" } as Parameters<typeof player.load>[0], 12);
  player.play();
  Object.assign(real, { loadVideoById, playVideo() {}, destroy() {} });
  onReady();

  expect(loadVideoById).toHaveBeenCalledWith({ videoId: "abc", startSeconds: 12 });
  expect(ready).toHaveBeenCalledOnce();
  player.destroy();
  vi.unstubAllGlobals();
});
