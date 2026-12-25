export type AlertSoundKind = "order" | "status" | "payment" | "alert" | "info";

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  try {
    if (typeof window === "undefined") return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedAudioCtx || sharedAudioCtx.state === "closed") {
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === "suspended") {
      sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

/**
 * Unlock audio playback on the first user gesture so loud real-time alerts
 * can always ring immediately when a WebSocket event arrives.
 */
export function unlockAlertAudio(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
  } catch {
    // ignore
  }
}

const SOUND_PATTERNS: Record<AlertSoundKind, Array<{ freq: number; offset: number; duration: number; type: OscillatorType }>> = {
  // Loud, attention-grabbing 3-chime bell for new orders so the whole kitchen hears it
  order: [
    { freq: 880, offset: 0, duration: 0.22, type: "triangle" },
    { freq: 1174.66, offset: 0.24, duration: 0.22, type: "triangle" },
    { freq: 1396.91, offset: 0.48, duration: 0.4, type: "triangle" },
    { freq: 880, offset: 0.95, duration: 0.22, type: "triangle" },
    { freq: 1396.91, offset: 1.19, duration: 0.45, type: "triangle" },
  ],
  // Double bright chime for order status updates
  status: [
    { freq: 784, offset: 0, duration: 0.2, type: "triangle" },
    { freq: 1046.5, offset: 0.22, duration: 0.35, type: "triangle" },
  ],
  // Crisp coin-like ascending chime for payment updates
  payment: [
    { freq: 987.77, offset: 0, duration: 0.18, type: "sine" },
    { freq: 1318.51, offset: 0.19, duration: 0.38, type: "sine" },
  ],
  // Urgent repeating tone for rejections/cancellations
  alert: [
    { freq: 622.25, offset: 0, duration: 0.22, type: "sawtooth" },
    { freq: 466.16, offset: 0.26, duration: 0.28, type: "sawtooth" },
    { freq: 622.25, offset: 0.6, duration: 0.22, type: "sawtooth" },
    { freq: 466.16, offset: 0.86, duration: 0.32, type: "sawtooth" },
  ],
  // Clear single-double tone for general events
  info: [
    { freq: 740, offset: 0, duration: 0.18, type: "triangle" },
    { freq: 987.77, offset: 0.2, duration: 0.28, type: "triangle" },
  ],
};

/**
 * Plays a loud, clear multi-chime alert sound using Web Audio API.
 */
export function playLoudAlertSound(kind: AlertSoundKind = "info"): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const notes = SOUND_PATTERNS[kind] ?? SOUND_PATTERNS.info;

    // Dynamics compressor keeps volume loud & crisp without harsh clipping
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-12, now);
    compressor.knee.setValueAtTime(10, now);
    compressor.ratio.setValueAtTime(8, now);
    compressor.attack.setValueAtTime(0.003, now);
    compressor.release.setValueAtTime(0.15, now);

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(kind === "order" ? 0.7 : 0.55, now);

    compressor.connect(masterGain);
    masterGain.connect(ctx.destination);

    for (const note of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = note.type;
      osc.frequency.setValueAtTime(note.freq, now + note.offset);

      gain.gain.setValueAtTime(0.001, now + note.offset);
      gain.gain.linearRampToValueAtTime(0.95, now + note.offset + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + note.offset + note.duration);

      osc.connect(gain);
      gain.connect(compressor);

      osc.start(now + note.offset);
      osc.stop(now + note.offset + note.duration + 0.02);
    }

    // Trigger short vibration pattern on mobile devices if supported
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      navigator.vibrate(kind === "order" ? [200, 100, 200, 100, 250] : [180, 80, 180]);
    }
  } catch {
    // ignore browser audio restriction errors
  }
}

/**
 * Shows a native OS/device notification when permission is granted.
 */
export function showDeviceNotification(title: string, body?: string): void {
  if (typeof window === "undefined" || typeof Notification === "undefined") return;
  try {
    if (Notification.permission === "granted") {
      new Notification(title, {
        body: body || undefined,
        requireInteraction: false,
      });
    }
  } catch {
    // ignore notification errors on unsupported browsers
  }
}

export function requestDeviceNotificationPermission(): void {
  if (typeof window === "undefined" || typeof Notification === "undefined") return;
  try {
    if (Notification.permission === "default") {
      Notification.requestPermission().catch(() => {});
    }
  } catch {
    // ignore
  }
}
