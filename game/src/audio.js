// Audio: bunyi-bunyian kecil dari WebAudio (tanpa file suara).
// Dinyalakan saat pemain pertama kali berinteraksi; gagal diam-diam bila diblokir.
export function createAudio() {
  let ctx = null;
  let enabled = false;

  function ensure() {
    if (!ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        ctx = new AC();
      } catch {
        return null;
      }
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function beep(freq, duration, type = 'sine', gain = 0.06) {
    if (!enabled) return;
    const ac = ensure();
    if (!ac) return;
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain, ac.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + duration);
    osc.connect(amp);
    amp.connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + duration);
  }

  return {
    enable() {
      enabled = true;
      ensure();
    },
    thrust() { beep(90, 0.08, 'sawtooth', 0.015); },
    mine() { beep(520 + Math.random() * 120, 0.07, 'triangle', 0.04); },
    discover() { beep(660, 0.16, 'sine', 0.07); setTimeout(() => beep(880, 0.22, 'sine', 0.07), 120); },
    mission() { [523, 659, 784].forEach((f, i) => setTimeout(() => beep(f, 0.18, 'sine', 0.07), i * 110)); },
    error() { beep(160, 0.18, 'square', 0.04); },
  };
}
