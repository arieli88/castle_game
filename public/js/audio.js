// Sound effects and chiptune music, synthesized with Web Audio (no audio files).
let ac = null, master = null, sfxGain = null, musicGain = null, noiseBuf = null;
let muted = localStorage.getItem('castle-muted') === '1';
let timer = null, song = null, step = 0, nextTime = 0;

export function initAudio() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ac = new AC();
  master = ac.createGain(); master.gain.value = muted ? 0 : 0.7; master.connect(ac.destination);
  sfxGain = ac.createGain(); sfxGain.gain.value = 0.55; sfxGain.connect(master);
  musicGain = ac.createGain(); musicGain.gain.value = 0.13; musicGain.connect(master);
  noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
export const isMuted = () => muted;
export function toggleMute() {
  muted = !muted;
  localStorage.setItem('castle-muted', muted ? '1' : '0');
  if (master) master.gain.setTargetAtTime(muted ? 0 : 0.7, ac.currentTime, 0.02);
  return muted;
}

const midi = (n) => 440 * 2 ** ((n - 69) / 12);
function tone(f, dur, type = 'square', vol = 0.3, f2 = null, delay = 0, dest = sfxGain) {
  if (!ac) return;
  const t0 = ac.currentTime + Math.max(0, delay);
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t0);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
  g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  o.connect(g); g.connect(dest); o.start(t0); o.stop(t0 + dur + 0.02);
}
function noise(dur, vol = 0.4, freq = 1000, delay = 0, dest = sfxGain) {
  if (!ac) return;
  const t0 = ac.currentTime + Math.max(0, delay);
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noiseBuf; f.type = 'lowpass'; f.frequency.value = freq;
  g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  s.connect(f); f.connect(g); g.connect(dest); s.start(t0); s.stop(t0 + dur + 0.02);
}
const arp = (base, notes, gap, type = 'square', vol = 0.13, len = 0.12) => notes.forEach((n, i) => tone(base * 2 ** (n / 12), len, type, vol, null, i * gap));

export function sfx(name) {
  if (!ac || muted) return;
  switch (name) {
    case 'jump': tone(300, 0.18, 'square', 0.13, 720); break;
    case 'shoot': tone(1100, 0.08, 'square', 0.06, 380); tone(1650, 0.06, 'triangle', 0.05, 900); break;
    case 'hit': tone(220, 0.1, 'sawtooth', 0.12, 90); noise(0.07, 0.15, 2500); break;
    case 'kill': tone(500, 0.08, 'square', 0.13, 900); tone(900, 0.12, 'square', 0.11, 1500, 0.07); break;
    case 'coin': tone(988, 0.07, 'square', 0.1); tone(1319, 0.16, 'square', 0.1, null, 0.07); break;
    case 'gem': arp(660, [0, 4, 7, 12], 0.05, 'triangle', 0.15); break;
    case 'power': arp(440, [0, 4, 7, 12, 16, 19], 0.05, 'square', 0.1); break;
    case 'hurt': tone(420, 0.3, 'sawtooth', 0.18, 90); noise(0.2, 0.2, 900); break;
    case 'shield': tone(1200, 0.25, 'sine', 0.2, 300); break;
    case 'explode': noise(0.7, 0.55, 700); tone(130, 0.6, 'sine', 0.4, 35); break;
    case 'throw': tone(240, 0.16, 'triangle', 0.13, 520); break;
    case 'thunder': noise(1.4, 0.45, 260); break;
    case 'land': noise(0.06, 0.1, 500); break;
    case 'thud': noise(0.12, 0.16, 320); break;
    case 'paper': noise(0.06, 0.08, 4000); break;
    case 'door': arp(392, [0, 7, 12, 19, 24], 0.08, 'triangle', 0.15, 0.25); break;
    case 'win': arp(523, [0, 4, 7, 12, 7, 12, 16, 19, 24], 0.11, 'square', 0.12, 0.2); break;
    case 'over': arp(330, [7, 4, 0, -5, -12], 0.22, 'square', 0.12, 0.3); break;
    case 'shout': noise(0.6, 0.1, 700); tone(250, 0.22, 'sawtooth', 0.05, 215); tone(330, 0.4, 'sawtooth', 0.05, 230, 0.2); break; // "גוו-עלד" from the crowd
    case 'moo': tone(150, 0.8, 'sawtooth', 0.06, 98); tone(152, 0.8, 'triangle', 0.1, 100); break;
    case 'note': tone(523 * 2 ** ([0, 2, 4, 7, 9][Math.floor(Math.random() * 5)] / 12), 0.3, 'triangle', 0.18); break;
    case 'whip': noise(0.07, 0.35, 7000); tone(1800, 0.06, 'square', 0.06, 500); break;
    case 'start': arp(523, [0, 7, 12], 0.07, 'square', 0.12); break;
  }
}

// original melodies: lead in eighth notes (0 = rest), bass in quarter notes
const SONGS = {
  menu: { bpm: 112, lead: [69, 0, 72, 76, 74, 0, 72, 69, 67, 0, 71, 74, 72, 71, 69, 0], bass: [45, 45, 40, 40, 43, 43, 40, 40] },
  campus: { bpm: 136, lead: [74, 0, 77, 74, 79, 77, 74, 72, 74, 0, 81, 79, 77, 76, 74, 0], bass: [50, 50, 57, 57, 55, 55, 57, 52] },
  night: { bpm: 100, lead: [69, 0, 72, 0, 68, 0, 71, 0, 69, 72, 76, 75, 74, 0, 68, 0], bass: [45, 45, 44, 44, 45, 45, 41, 40] },
  petah: { bpm: 150, lead: [72, 72, 76, 72, 79, 0, 76, 0, 74, 74, 77, 74, 81, 0, 79, 0], bass: [48, 48, 43, 43, 50, 50, 43, 43] },
  road4: { bpm: 140, lead: [64, 65, 68, 65, 64, 0, 68, 69, 71, 69, 68, 65, 64, 0, 64, 0], bass: [40, 40, 45, 45, 44, 44, 40, 40] },
  farm: { bpm: 132, lead: [67, 71, 74, 71, 76, 74, 71, 67, 72, 76, 79, 76, 74, 71, 69, 0], bass: [43, 50, 43, 50, 48, 55, 50, 50] },
  castle: { bpm: 144, lead: [69, 72, 76, 80, 81, 80, 76, 72, 74, 77, 81, 77, 76, 72, 71, 68], bass: [45, 45, 41, 41, 38, 38, 40, 40] },
};
function schedule() {
  const spb = 60 / song.bpm / 2;
  while (nextTime < ac.currentTime + 0.15) {
    const d = nextTime - ac.currentTime, ln = song.lead[step % song.lead.length];
    if (ln) tone(midi(ln), spb * 0.85, 'square', 0.16, null, d, musicGain);
    if (step % 2 === 0) tone(midi(song.bass[(step / 2) % song.bass.length]), spb * 1.8, 'triangle', 0.5, null, d, musicGain);
    if (step % 4 === 0) tone(150, 0.12, 'sine', 0.6, 45, d, musicGain);
    if (step % 4 === 2) noise(0.05, 0.25, 6000, d, musicGain);
    nextTime += spb; step++;
  }
}
export function playMusic(name) {
  stopMusic();
  if (!ac || !SONGS[name]) return;
  song = SONGS[name]; step = 0; nextTime = ac.currentTime + 0.08;
  timer = setInterval(schedule, 30);
}
export function stopMusic() { clearInterval(timer); timer = null; }
