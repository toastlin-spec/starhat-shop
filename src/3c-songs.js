// ============================================================
//  這一篇新的音效和音樂（原創曲）
// ============================================================
const addSfx = (k, gap, fn) => { SOUNDS[k] = [gap, fn]; SFX[k] = () => { const n = performance.now(); if (n - (sfxLast[k] || 0) < gap) return; sfxLast[k] = n; fn(); }; };
addSfx('key', 20, () => tone(780, 0.05, 'triangle', 0.06, 1.1)); addSfx('del', 30, () => tone(420, 0.07, 'triangle', 0.06, 0.8));
addSfx('door', 200, () => { [1568, 2093].forEach((f, i) => tone(f, 0.5, 'sine', 0.05, 0, i * 0.09)); }); addSfx('take', 50, () => { tone(520, 0.1, 'triangle', 0.08, 1.5); noise(0.06, 0.04, 3000); });
addSfx('ding', 200, () => { tone(1760, 0.7, 'sine', 0.09); tone(2637, 0.5, 'sine', 0.04, 0, 0.02); }); addSfx('oven', 100, () => { noise(0.18, 0.12, 700); tone(180, 0.14, 'triangle', 0.08, 0.7); });
addSfx('right', 100, () => [784, 988, 1319].forEach((f, i) => tone(f, 0.2, 'triangle', 0.09, 0, i * 0.07))); addSfx('hmm', 150, () => { tone(392, 0.16, 'sine', 0.09, 0.9); tone(330, 0.24, 'sine', 0.09, 0.9, 0.14); });
addSfx('cash', 100, () => { noise(0.05, 0.06, 6000); [1319, 1568, 2093].forEach((f, i) => tone(f, 0.12, 'square', 0.03, 0, 0.04 + i * 0.05)); }); addSfx('harvest', 40, () => { noise(0.12, 0.08, 1800); tone(440, 0.14, 'triangle', 0.08, 1.8); }); addSfx('seed', 40, () => { tone(300, 0.08, 'sine', 0.1, 0.7); noise(0.05, 0.05, 900); });
addSfx('hoot', 260, () => { tone(620, 0.12, 'sine', 0.05, 0.9); tone(520, 0.16, 'sine', 0.05, 0.9, 0.13); }); addSfx('magic', 200, () => { for (let i = 0; i < 7; i++) tone(700 + i * 170, 0.16, 'sine', 0.045, 1.3, i * 0.05); }); addSfx('clear', 800, () => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, 0.3, 'triangle', 0.1, 0, i * 0.11)));
const PAT = [0, 2, 4, 6];
Object.assign(TRACKS, {
  // 早上：慢慢醒來的花園
  morning: { bpm: 104, lead: 'triangle', leadVol: 0.07, len: 1.7, padVol: 0.018, bassType: 'sine', bassVol: 0.085, bassPat: [0, 3, 4, 6], chords: [[60, 64, 67], [57, 60, 64], [65, 69, 72], [67, 71, 74]], bass: [36, 45, 41, 43], mel: [76, 0, 79, 0, 84, 83, 79, 0, 81, 0, 79, 76, 72, 0, 0, 0, 77, 0, 81, 0, 84, 0, 81, 77, 79, 0, 74, 76, 79, 0, 0, 0], kick: [0, 4], hat: [2, 6] },
  // 開店：蹦蹦跳跳的
  shop: { bpm: 132, lead: 'triangle', leadVol: 0.068, len: 1.1, padVol: 0.014, bassType: 'triangle', bassVol: 0.085, bassPat: PAT, bassOct: true, chords: [[65, 69, 72], [62, 65, 69], [58, 62, 65], [60, 64, 67]], bass: [41, 38, 46, 36], mel: [81, 0, 84, 81, 77, 0, 81, 0, 79, 81, 79, 77, 74, 0, 77, 0, 82, 0, 81, 79, 77, 0, 74, 0, 76, 77, 79, 0, 84, 0, 79, 0], kick: [0, 4], snare: [2, 6], hat: ALL8 },
  // 故事：安靜的
  tale: { bpm: 88, lead: 'sine', leadVol: 0.075, len: 2.4, padVol: 0.02, bassType: 'sine', bassVol: 0.08, bassPat: [0, 4], chords: [[60, 64, 67], [64, 67, 71], [65, 69, 72], [62, 67, 71]], bass: [36, 40, 41, 43], mel: [79, 0, 0, 76, 0, 0, 72, 0, 74, 0, 0, 71, 67, 0, 0, 0, 77, 0, 0, 76, 0, 0, 72, 0, 74, 0, 76, 0, 74, 0, 0, 0], kick: [0], hat: [4] },
});
