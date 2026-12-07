// Zero-asset Web Audio API synthesizer + offline SpeechSynthesis helper

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (Ctx) {
      audioCtx = new Ctx();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  durationSec: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.08,
  delaySec = 0
) {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  } catch {
    // Ignore audio errors on locked devices
  }
}

export const soundEffects = {
  lockIn(enabled: boolean) {
    if (!enabled) return;
    playTone(520, 0.08, 'triangle', 0.07);
  },
  correct(enabled: boolean) {
    if (!enabled) return;
    playTone(587.33, 0.11, 'sine', 0.09, 0);
    playTone(880, 0.18, 'sine', 0.1, 0.09);
  },
  wrong(enabled: boolean) {
    if (!enabled) return;
    playTone(300, 0.12, 'triangle', 0.07, 0);
    playTone(230, 0.18, 'triangle', 0.07, 0.1);
  },
  tickWarning(enabled: boolean) {
    if (!enabled) return;
    playTone(740, 0.05, 'sine', 0.045);
  },
  timeout(enabled: boolean) {
    if (!enabled) return;
    playTone(260, 0.25, 'sawtooth', 0.05);
  },
  fanfare(enabled: boolean) {
    if (!enabled) return;
    playTone(523.25, 0.12, 'sine', 0.08, 0);
    playTone(659.25, 0.12, 'sine', 0.08, 0.11);
    playTone(783.99, 0.14, 'sine', 0.09, 0.22);
    playTone(1046.5, 0.28, 'sine', 0.1, 0.34);
  },
};

export function speakQuestionText(
  question: string,
  choices?: string[]
): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return false;
  }
  window.speechSynthesis.cancel();
  const labels = ['A', 'B', 'C', 'D'];
  let fullText = question;
  if (choices && choices.length === 4) {
    const choiceSpeech = choices
      .map((c, idx) => `${labels[idx]}: ${c}`)
      .join('. ');
    fullText = `${question} ... ${choiceSpeech}`;
  }
  const utterance = new SpeechSynthesisUtterance(fullText);
  utterance.rate = 0.98;
  // Prefer a British English voice if available on the device
  const voices = window.speechSynthesis.getVoices();
  const gbVoice =
    voices.find((v) => v.lang.toLowerCase().startsWith('en-gb')) ||
    voices.find((v) => v.lang.toLowerCase().startsWith('en'));
  if (gbVoice) {
    utterance.voice = gbVoice;
  }
  window.speechSynthesis.speak(utterance);
  return true;
}

export function stopSpeaking() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}
