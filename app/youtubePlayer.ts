import type { Player, Progress, RadioTrack } from "./RadioPlayer";

type YTPlayer = {
  loadVideoById(opts: { videoId: string; startSeconds: number }): void;
  playVideo(): void;
  pauseVideo(): void;
  stopVideo(): void;
  getPlayerState(): number;
  getCurrentTime(): number;
  getDuration(): number;
  // Not in the documented API, but it's what the player shows on its own title bar
  getVideoData(): { video_id: string; title: string } | undefined;
  setVolume(volume: number): void;
  mute(): void;
  unMute(): void;
  destroy(): void;
};

declare global {
  interface Window {
    YT?: { Player: new (el: HTMLElement, opts: object) => YTPlayer };
    onYouTubeIframeAPIReady?: () => void;
  }
}

const PLAYING = 1;
const BUFFERING = 3;

let youtubeApi: Promise<void> | undefined;

function loadYoutubeApi() {
  youtubeApi ??= new Promise((resolve) => {
    window.onYouTubeIframeAPIReady = resolve;
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    document.head.append(script);
  });
  return youtubeApi;
}

/** Same shape as the Spotify player, so the radio's scheduling doesn't care which one plays */
export async function createYoutubePlayer(el: HTMLElement, on: { ready(): void; progress(p: Progress): void; unavailable?(): void }): Promise<Player> {
  await loadYoutubeApi();
  let poll: ReturnType<typeof setInterval> | undefined;
  // The player only takes a volume, a mute or a song once ready, so hold on to them until then:
  // on a slow phone ▶ gets tapped before that
  let volume: number | null = null;
  let muted = false;
  let ready = false;
  let pending: (() => void) | undefined;
  let videoId: string | null | undefined;

  const report = () => {
    const video = player.getVideoData();
    on.progress({
      // Buffering counts as playing, or the ▶ button would flash on every song change
      isPaused: ![PLAYING, BUFFERING].includes(player.getPlayerState()),
      position: player.getCurrentTime() * 1000,
      duration: player.getDuration() * 1000,
      // Right after a song change the player still describes the previous video
      title: videoId && video?.video_id === videoId ? video.title : undefined,
    });
  };

  const player = new window.YT!.Player(el, {
    width: "100%",
    height: "100%",
    // Without playsinline an iPhone opens every song fullscreen
    playerVars: { playsinline: 1 },
    events: {
      onReady() {
        ready = true;
        if (volume !== null) player.setVolume(volume);
        if (muted) player.mute();
        pending?.();
        // This API has no progress event like Spotify's playback_update, so poll for one
        poll = setInterval(report, 1000);
        on.ready();
      },
      onStateChange: report,
      // Borrado, privado o sin permiso para verse incrustado
      onError: () => on.unavailable?.(),
    },
  });

  function load(track: RadioTrack, startAt: number) {
    if (!ready) return void (pending = () => load(track, startAt));
    videoId = track.youtubeId;
    if (track.youtubeId) player.loadVideoById({ videoId: track.youtubeId, startSeconds: startAt });
    else {
      player.stopVideo();
      // After load returns, so the radio has finished starting this song before skipping it
      if (on.unavailable) setTimeout(on.unavailable);
    }
  }

  return {
    load,
    play: () => ready && player.playVideo(),
    pause: () => (ready ? player.pauseVideo() : (pending = undefined)),
    setVolume(v: number) {
      volume = v;
      if (ready) player.setVolume(v);
    },
    setMuted(m: boolean) {
      muted = m;
      if (!ready) return;
      if (m) player.mute();
      else player.unMute();
    },
    destroy() {
      clearInterval(poll);
      player.destroy();
    },
  };
}
