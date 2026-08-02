export type RetroSoundEffect =
  | "capture"
  | "clear"
  | "loss"
  | "pellet"
  | "power"
  | "queue"
  | "rescue"
  | "select"
  | "start"
  | "win";

type Waveform = OscillatorType;

export class RetroAudio {
  private audioUnlocked = false;
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private pelletHigh = false;
  private soundMuted = false;

  get muted() {
    return this.soundMuted;
  }

  unlock() {
    this.audioUnlocked = true;
    if (this.soundMuted) return;
    const context = this.ensureContext();
    if (context?.state === "suspended") void context.resume();
  }

  toggleMuted() {
    this.soundMuted = !this.soundMuted;
    if (!this.soundMuted) {
      this.unlock();
      this.play("select", 0);
    }
    return this.soundMuted;
  }

  play(effect: RetroSoundEffect, variant = 0) {
    if (this.soundMuted || !this.audioUnlocked) return;
    const context = this.ensureContext();
    if (!context) return;

    const emit = () => {
      if (!this.soundMuted && context.state === "running") {
        this.emitEffect(context, effect, variant);
      }
    };

    if (context.state === "suspended") {
      void context.resume().then(emit).catch(() => undefined);
    } else {
      emit();
    }
  }

  close() {
    const context = this.context;
    this.context = null;
    this.master = null;
    if (context && context.state !== "closed") void context.close();
  }

  private ensureContext() {
    if (this.context?.state === "closed") {
      this.context = null;
      this.master = null;
    }
    if (this.context) return this.context;

    try {
      this.context = new AudioContext();
      this.master = this.context.createGain();
      this.master.gain.value = 0.22;
      this.master.connect(this.context.destination);
      return this.context;
    } catch {
      return null;
    }
  }

  private emitEffect(
    context: AudioContext,
    effect: RetroSoundEffect,
    variant: number,
  ) {
    const now = context.currentTime;

    switch (effect) {
      case "pellet": {
        this.pelletHigh = !this.pelletHigh;
        this.tone(context, this.pelletHigh ? 610 : 520, 0.035, now, "square", 0.1);
        break;
      }
      case "power":
        [220, 330, 440, 660].forEach((frequency, index) =>
          this.tone(context, frequency, 0.085, now + index * 0.055, "square", 0.13),
        );
        break;
      case "select":
        this.tone(
          context,
          [350, 440, 550, 690][variant % 4] ?? 440,
          0.055,
          now,
          "triangle",
          0.13,
          ([350, 440, 550, 690][variant % 4] ?? 440) * 1.12,
        );
        break;
      case "queue":
        this.tone(
          context,
          [740, 830, 930, 1040][variant % 4] ?? 830,
          0.045,
          now,
          "square",
          0.1,
        );
        break;
      case "clear":
        this.tone(context, 520, 0.07, now, "sawtooth", 0.09, 300);
        break;
      case "capture":
        this.tone(context, 720, 0.13, now, "square", 0.13, 1240);
        this.tone(context, 980, 0.09, now + 0.08, "triangle", 0.1, 1450);
        break;
      case "rescue":
        [280, 420, 630].forEach((frequency, index) =>
          this.tone(context, frequency, 0.11, now + index * 0.07, "triangle", 0.12),
        );
        break;
      case "win":
        [330, 440, 660, 880].forEach((frequency, index) =>
          this.tone(context, frequency, 0.16, now + index * 0.1, "square", 0.14),
        );
        break;
      case "loss":
        [660, 520, 390, 220].forEach((frequency, index) =>
          this.tone(context, frequency, 0.18, now + index * 0.12, "sawtooth", 0.1),
        );
        break;
      case "start":
        [260, 390, 520].forEach((frequency, index) =>
          this.tone(context, frequency, 0.08, now + index * 0.055, "square", 0.1),
        );
        break;
    }
  }

  private tone(
    context: AudioContext,
    frequency: number,
    duration: number,
    startAt: number,
    waveform: Waveform,
    volume: number,
    endFrequency = frequency,
  ) {
    if (!this.master) return;
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    const stopAt = startAt + duration;

    oscillator.type = waveform;
    oscillator.frequency.setValueAtTime(Math.max(1, frequency), startAt);
    oscillator.frequency.exponentialRampToValueAtTime(
      Math.max(1, endFrequency),
      stopAt,
    );
    envelope.gain.setValueAtTime(0.0001, startAt);
    envelope.gain.exponentialRampToValueAtTime(volume, startAt + 0.006);
    envelope.gain.exponentialRampToValueAtTime(0.0001, stopAt);

    oscillator.connect(envelope);
    envelope.connect(this.master);
    oscillator.start(startAt);
    oscillator.stop(stopAt + 0.015);
  }
}
