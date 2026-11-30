import type { SimEvent } from './types';

export class HorrorAudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private ambienceGain: GainNode | null = null;
  private ambienceStarted = false;
  private lastHeartbeatTime = 0;

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.ambienceGain && this.ctx) {
      this.ambienceGain.gain.setTargetAtTime(
        muted ? 0 : 0.045,
        this.ctx.currentTime,
        0.08,
      );
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.ambienceStarted && this.ctx) {
      this.startAmbience();
    }
  }

  private startAmbience(): void {
    if (!this.ctx || this.ambienceStarted) return;
    this.ambienceStarted = true;
    const now = this.ctx.currentTime;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(this.muted ? 0 : 0.045, now);
    gain.connect(this.ctx.destination);
    this.ambienceGain = gain;

    // Low eerie sub-drone
    const osc1 = this.ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(46, now);

    const osc2 = this.ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(69.5, now);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(160, now);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);

    osc1.start();
    osc2.start();
  }

  public handleEvent(ev: SimEvent): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    switch (ev.type) {
      case 'footstep':
        this.playFootstep();
        break;
      case 'pickup':
        this.playPickup();
        break;
      case 'drop':
        this.playDrop();
        break;
      case 'swap':
        this.playClick(640, 0.06);
        break;
      case 'door':
        this.playDoorCreak();
        break;
      case 'unlock':
        this.playUnlock(ev.lockId);
        break;
      case 'lock_rattle':
        this.playRattle();
        break;
      case 'trap_snap':
        this.playTrapSnap();
        break;
      case 'trap_place':
        this.playClick(260, 0.14);
        break;
      case 'granny_alert':
        this.playGrannyAlert();
        break;
      case 'granny_stun':
        this.playGrannyStun();
        break;
      case 'bow_shot':
        this.playBowShot();
        break;
      case 'mission_step':
        this.playMissionStep();
        break;
      case 'easter_bell':
        this.playEasterBell();
        break;
      case 'car_step':
        this.playCarStep(ev.carStepId);
        break;
      case 'caged':
        this.playCageSlam();
        break;
      case 'rescue':
        this.playMissionStep();
        break;
      case 'lore_open':
        this.playLoreOpen();
        break;
      case 'jumpscare':
        this.playJumpscare();
        break;
      case 'escape':
        this.playEscape();
        break;
      case 'flashlight':
        this.playClick(950, 0.035);
        break;
      case 'hide_enter':
      case 'hide_exit':
        this.playClick(320, 0.08);
        break;
    }
  }

  public playPingCue(urgent: boolean): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const notes = urgent ? [698.46, 523.25, 698.46] : [587.33, 880];
    notes.forEach((freq, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = urgent ? 'sawtooth' : 'sine';
      osc.frequency.setValueAtTime(freq, t + i * 0.08);
      g.gain.setValueAtTime(urgent ? 0.11 : 0.13, t + i * 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.08 + 0.16);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t + i * 0.08);
      osc.stop(t + i * 0.08 + 0.18);
    });
  }

  public updateProximityHeartbeat(distance: number, nowSec: number, active: boolean): void {
    if (!active || this.muted || !this.ctx || this.ctx.state !== 'running') return;
    if (distance > 11) return;
    const interval = Math.max(0.32, (distance / 11) * 0.95);
    if (nowSec - this.lastHeartbeatTime >= interval) {
      this.lastHeartbeatTime = nowSec;
      const vol = Math.min(0.28, (1 - distance / 11) * 0.3);
      this.playThump(58, 0.11, vol);
      setTimeout(() => {
        if (!this.muted && this.ctx && this.ctx.state === 'running') {
          this.playThump(48, 0.13, vol * 0.75);
        }
      }, 130);
    }
  }

  private playThump(freq: number, dur: number, vol: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 1.4, t);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.5, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + dur);
  }

  private playFootstep(): void {
    const jitter = 0.92 + Math.random() * 0.16;
    this.playThump(95 * jitter, 0.075, 0.07);
  }

  private playClick(freq: number, dur: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.5, t + dur);
    g.gain.setValueAtTime(0.1, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + dur);
  }

  private playPickup(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const notes = [440, 587];
    notes.forEach((f, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t + idx * 0.055);
      g.gain.setValueAtTime(0.11, t + idx * 0.055);
      g.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.055 + 0.16);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t + idx * 0.055);
      osc.stop(t + idx * 0.055 + 0.17);
    });
  }

  private playDrop(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [220, 310, 145].forEach((f, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(f * (0.94 + Math.random() * 0.12), t + i * 0.04);
      osc.frequency.exponentialRampToValueAtTime(75, t + i * 0.04 + 0.14);
      g.gain.setValueAtTime(0.12, t + i * 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.04 + 0.15);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t + i * 0.04);
      osc.stop(t + i * 0.04 + 0.16);
    });
  }

  private playDoorCreak(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, t);
    osc.frequency.linearRampToValueAtTime(240, t + 0.18);
    osc.frequency.linearRampToValueAtTime(125, t + 0.42);
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(520, t);
    filter.Q.setValueAtTime(5, t);
    g.gain.setValueAtTime(0.09, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
    osc.connect(filter);
    filter.connect(g);
    g.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.46);
  }

  private playUnlock(lockId?: string): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const base = lockId === 'wire' ? 680 : lockId === 'plank' ? 180 : 520;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = lockId === 'wire' ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(base, t);
    osc.frequency.exponentialRampToValueAtTime(base * 1.6, t + 0.18);
    g.gain.setValueAtTime(0.18, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.26);
  }

  private playRattle(): void {
    this.playThump(130, 0.09, 0.14);
    setTimeout(() => this.playThump(110, 0.08, 0.12), 90);
  }

  private playTrapSnap(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(920, t);
    osc.frequency.exponentialRampToValueAtTime(95, t + 0.22);
    g.gain.setValueAtTime(0.28, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.25);
  }

  private playGrannyAlert(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [523.25, 554.37].forEach((freq) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.linearRampToValueAtTime(freq * 1.12, t + 0.35);
      g.gain.setValueAtTime(0.12, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.46);
    });
  }

  private playJumpscare(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [110, 155, 415, 440, 830].forEach((freq) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.65, t + 0.55);
      g.gain.setValueAtTime(0.16, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.62);
    });
  }

  private playEscape(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [392, 493.88, 587.33, 783.99].forEach((freq, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t + i * 0.11);
      g.gain.setValueAtTime(0.15, t + i * 0.11);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.11 + 0.5);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t + i * 0.11);
      osc.stop(t + i * 0.11 + 0.52);
    });
  }

  private playBowShot(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(620, t);
    osc.frequency.exponentialRampToValueAtTime(140, t + 0.14);
    g.gain.setValueAtTime(0.18, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.16);
  }

  private playGrannyStun(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.playThump(75, 0.22, 0.25);
    [420, 280, 175].forEach((freq, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t + i * 0.08);
      g.gain.setValueAtTime(0.14, t + i * 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.08 + 0.28);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t + i * 0.08);
      osc.stop(t + i * 0.08 + 0.3);
    });
  }

  private playMissionStep(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [330, 440, 659.25].forEach((freq, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t + i * 0.075);
      g.gain.setValueAtTime(0.14, t + i * 0.075);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.075 + 0.32);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t + i * 0.075);
      osc.stop(t + i * 0.075 + 0.34);
    });
  }

  private playLoreOpen(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [293.66, 349.23, 440, 277.18].forEach((freq, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t + i * 0.12);
      g.gain.setValueAtTime(0.09, t + i * 0.12);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.12 + 0.55);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t + i * 0.12);
      osc.stop(t + i * 0.12 + 0.57);
    });
  }

  private playCarStep(stepId?: string): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (stepId === 'garage_door') {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(92, t);
      osc.frequency.linearRampToValueAtTime(140, t + 0.55);
      g.gain.setValueAtTime(0.16, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.62);
    } else if (stepId === 'key') {
      [110, 145, 220].forEach((freq, i) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, t + i * 0.12);
        g.gain.setValueAtTime(0.15, t + i * 0.12);
        g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.12 + 0.25);
        osc.connect(g);
        g.connect(this.ctx.destination);
        osc.start(t + i * 0.12);
        osc.stop(t + i * 0.12 + 0.27);
      });
    } else {
      this.playMissionStep();
    }
  }

  private playCageSlam(): void {
    if (!this.ctx) return;
    this.playThump(68, 0.28, 0.28);
    this.playClick(410, 0.18);
  }

  private playEasterBell(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [220, 440, 659.25, 880].forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(idx === 0 ? 0.18 : 0.09 / idx, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 1.1);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 1.15);
    });
  }

  public dispose(): void {
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
