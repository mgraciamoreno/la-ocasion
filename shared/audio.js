/** Sound starts disabled. Call enable and playback from a user gesture. */
export function createAudioControls() {
  let enabled = false;
  let volume = 0.6;
  const tracks = new Set();

  function refreshVolume() {
    for (const track of tracks) track.volume = volume;
  }

  return {
    enable() { enabled = true; },
    disable() {
      enabled = false;
      for (const track of tracks) track.pause();
      tracks.clear();
    },
    setVolume(value) {
      if (!Number.isFinite(value)) return;
      volume = Math.min(1, Math.max(0, value));
      refreshVolume();
    },
    async play(url, { loop = false } = {}) {
      if (!enabled) return;
      const track = new Audio(url);
      track.volume = volume;
      track.loop = loop;
      tracks.add(track);
      track.addEventListener("ended", () => tracks.delete(track), { once: true });
      try {
        await track.play();
      } catch (error) {
        tracks.delete(track);
        throw error;
      }
    },
  };
}
