export type RetroSoundEffect =
  | "alien-hit"
  | "alien-shot"
  | "brawl-boss"
  | "brawl-boss-shot"
  | "brawl-hit"
  | "brawl-jump"
  | "brawl-ko"
  | "brawl-step"
  | "brawl-swing"
  | "capture"
  | "clear"
  | "cross-deploy"
  | "cross-hit"
  | "cross-home"
  | "cross-hop"
  | "defender-shot"
  | "invader-step"
  | "loss"
  | "meteor-fracture"
  | "meteor-hit"
  | "meteor-launch"
  | "meteor-ready"
  | "meteor-shot"
  | "pellet"
  | "power"
  | "queue"
  | "rescue"
  | "road-checkpoint"
  | "road-crash"
  | "road-curve"
  | "road-engine"
  | "road-traffic"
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
      case "brawl-step":
        this.tone(
          context,
          92 + (variant % 4) * 12,
          0.08,
          now,
          "square",
          0.06,
          68,
        );
        break;
      case "brawl-jump":
        this.tone(context, 210, 0.12, now, "triangle", 0.08, 520);
        break;
      case "brawl-swing":
        this.tone(context, 185, 0.065, now, "sawtooth", 0.045, 88);
        break;
      case "brawl-hit":
        this.tone(
          context,
          135 + (variant % 7) * 9,
          0.095,
          now,
          "square",
          0.12,
          48,
        );
        this.tone(context, 720, 0.04, now, "sawtooth", 0.045, 240);
        break;
      case "brawl-ko":
        this.tone(context, 150, 0.22, now, "sawtooth", 0.13, 38);
        this.tone(context, 82, 0.16, now + 0.055, "square", 0.08, 42);
        break;
      case "brawl-boss":
        [92, 78, 62].forEach((frequency, index) =>
          this.tone(
            context,
            frequency,
            0.2,
            now + index * 0.12,
            "sawtooth",
            0.11,
            frequency * 0.72,
          ),
        );
        break;
      case "brawl-boss-shot":
        this.tone(context, 96, 0.18, now, "sawtooth", 0.12, 42);
        this.tone(context, 410, 0.11, now + 0.025, "square", 0.075, 155);
        this.tone(context, 760, 0.055, now + 0.06, "triangle", 0.045, 280);
        break;
      case "alien-shot":
        this.tone(
          context,
          240 + (variant % 10) * 18,
          0.09,
          now,
          "sawtooth",
          0.11,
          125,
        );
        break;
      case "defender-shot":
        this.tone(context, 920, 0.065, now, "square", 0.08, 1320);
        break;
      case "alien-hit":
        this.tone(
          context,
          520 + (variant % 6) * 45,
          0.1,
          now,
          "square",
          0.11,
          180,
        );
        break;
      case "invader-step":
        this.tone(
          context,
          variant % 2 === 0 ? 92 : 112,
          0.075,
          now,
          "square",
          0.07,
        );
        break;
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
      case "road-curve":
        this.tone(
          context,
          [330, 470, 620][Math.max(0, Math.min(2, variant))] ?? 470,
          0.07,
          now,
          "triangle",
          0.1,
          760,
        );
        break;
      case "road-traffic":
        this.tone(
          context,
          190 + (variant % 3) * 55,
          0.085,
          now,
          "square",
          0.08,
          120,
        );
        break;
      case "road-engine":
        this.tone(
          context,
          62 + Math.max(0, variant) * 5,
          0.055,
          now,
          "sawtooth",
          0.025,
          68 + Math.max(0, variant) * 5,
        );
        break;
      case "road-crash":
        this.tone(context, 180, 0.24, now, "sawtooth", 0.14, 38);
        this.tone(context, 95, 0.18, now + 0.08, "square", 0.09, 45);
        break;
      case "road-checkpoint":
        [440, 660, 880, 1_100].forEach((frequency, index) =>
          this.tone(
            context,
            frequency,
            0.12,
            now + index * 0.07,
            "square",
            0.11,
          ),
        );
        break;
      case "cross-deploy":
        this.tone(
          context,
          155 + (variant % 9) * 24,
          0.11,
          now,
          "square",
          0.09,
          82,
        );
        break;
      case "cross-hop":
        this.tone(context, 310, 0.09, now, "triangle", 0.09, 720);
        break;
      case "cross-hit":
        this.tone(context, 210, 0.2, now, "sawtooth", 0.13, 48);
        this.tone(context, 105, 0.14, now + 0.07, "square", 0.08, 42);
        break;
      case "cross-home":
        [410, 615, 820].forEach((frequency, index) =>
          this.tone(
            context,
            frequency,
            0.11,
            now + index * 0.07,
            "square",
            0.1,
          ),
        );
        break;
      case "meteor-ready":
        this.tone(
          context,
          610 + (variant % 4) * 55,
          0.09,
          now,
          "sine",
          0.065,
          940,
        );
        break;
      case "meteor-launch":
        this.tone(context, 145, 0.2, now, "sawtooth", 0.1, 54);
        this.tone(context, 390, 0.12, now + 0.035, "triangle", 0.07, 210);
        break;
      case "meteor-shot":
        this.tone(context, 1_180, 0.045, now, "square", 0.045, 710);
        break;
      case "meteor-fracture":
        this.tone(
          context,
          260 + variant * 95,
          0.11,
          now,
          "sawtooth",
          0.075,
          72,
        );
        this.tone(context, 840, 0.055, now + 0.025, "square", 0.04, 360);
        break;
      case "meteor-hit":
        this.tone(context, 720, 0.18, now, "sawtooth", 0.12, 82);
        this.tone(context, 115, 0.24, now + 0.05, "square", 0.09, 42);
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
