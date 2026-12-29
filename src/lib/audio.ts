class DuneAudioEngine {
  private ctx: AudioContext | null = null;
  private droneOsc: OscillatorNode | null = null;
  private droneSub: OscillatorNode | null = null;
  private filter: BiquadFilterNode | null = null;
  private masterGain: GainNode | null = null;
  private enabled = false;

  public isEnabled() {
    return this.enabled;
  }

  public async toggle(initialBits: number): Promise<boolean> {
    if (!this.enabled) {
      await this.start(initialBits);
      return true;
    } else {
      this.stop();
      return false;
    }
  }

  private async start(bits: number) {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    if (this.ctx.state === "suspended") await this.ctx.resume();

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(0.001, this.ctx.currentTime);
    this.masterGain.gain.exponentialRampToValueAtTime(0.18, this.ctx.currentTime + 1.2);

    this.filter = this.ctx.createBiquadFilter();
    this.filter.type = "lowpass";
    this.filter.frequency.setValueAtTime(90 + bits * 14, this.ctx.currentTime);
    this.filter.Q.setValueAtTime(3.2, this.ctx.currentTime);

    this.droneOsc = this.ctx.createOscillator();
    this.droneOsc.type = "sawtooth";
    this.droneOsc.frequency.setValueAtTime(55, this.ctx.currentTime);

    this.droneSub = this.ctx.createOscillator();
    this.droneSub.type = "sine";
    this.droneSub.frequency.setValueAtTime(27.5, this.ctx.currentTime);

    this.droneOsc.connect(this.filter);
    this.droneSub.connect(this.filter);
    this.filter.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);

    this.droneOsc.start();
    this.droneSub.start();
    this.enabled = true;
  }

  public updateTension(bits: number) {
    if (!this.enabled || !this.ctx || !this.filter || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const cutoff = Math.max(55, 70 + bits * 16);
    const gain = bits <= 0.1 ? 0.02 : Math.min(0.22, 0.06 + bits * 0.005);
    this.filter.frequency.exponentialRampToValueAtTime(cutoff, now + 0.35);
    this.masterGain.gain.exponentialRampToValueAtTime(gain, now + 0.35);
  }

  public playLockTick(index: number) {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(180 + index * 55, now);
    osc.frequency.exponentialRampToValueAtTime(60, now + 0.08);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playSpoofDrop(climax = false) {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = climax ? "sawtooth" : "triangle";
    osc.frequency.setValueAtTime(climax ? 260 : 420, now);
    osc.frequency.exponentialRampToValueAtTime(32, now + (climax ? 0.55 : 0.22));
    gain.gain.setValueAtTime(climax ? 0.26 : 0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (climax ? 0.6 : 0.24));
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + (climax ? 0.65 : 0.26));
  }

  private stop() {
    try {
      this.droneOsc?.stop();
      this.droneSub?.stop();
      this.ctx?.close();
    } catch {
      // ignore close errors
    }
    this.ctx = null;
    this.droneOsc = null;
    this.droneSub = null;
    this.filter = null;
    this.masterGain = null;
    this.enabled = false;
  }
}

export const soundEngine = new DuneAudioEngine();
