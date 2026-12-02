/**
 * Procedural Web Audio API Sound Synthesizer for El Camino del Ingeniero 3D
 * Zero external audio file dependencies. Rich arcade synth SFX and ambient cyber bassline.
 */

import { BgmTrackId, WeaponType } from '../game/types';

class SoundManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private voiceGain: GainNode | null = null;
  private isMuted: boolean = false;
  private bgmInterval: number | null = null;
  private isBgmPlaying: boolean = false;
  private currentBgmTrack: BgmTrackId = 'ORBITAL';
  private unlockBound: boolean = false;
  private cachedSpeechVoices: SpeechSynthesisVoice[] = [];

  constructor() {
    if (typeof window !== 'undefined') {
      const unlockAudio = () => {
        this.initContext();
        if (this.ctx && this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
      };
      if (!this.unlockBound) {
        this.unlockBound = true;
        window.addEventListener('pointerdown', unlockAudio, { passive: true });
        window.addEventListener('keydown', unlockAudio, { passive: true });
        window.addEventListener('touchstart', unlockAudio, { passive: true });
      }
      if ('speechSynthesis' in window) {
        const refreshVoices = () => {
          try {
            this.cachedSpeechVoices = window.speechSynthesis.getVoices();
          } catch {
            // ignore voice lookup errors
          }
        };
        refreshVoices();
        window.speechSynthesis.addEventListener?.('voiceschanged', refreshVoices);
      }
    }
  }

  private initContext() {
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : 0.88, this.ctx.currentTime);
        this.masterGain.connect(this.ctx.destination);

        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.setValueAtTime(0.7, this.ctx.currentTime);
        this.sfxGain.connect(this.masterGain);

        this.musicGain = this.ctx.createGain();
        this.musicGain.gain.setValueAtTime(0.28, this.ctx.currentTime);
        this.musicGain.connect(this.masterGain);

        this.voiceGain = this.ctx.createGain();
        this.voiceGain.gain.setValueAtTime(1.45, this.ctx.currentTime);
        this.voiceGain.connect(this.masterGain);
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    } catch {
      // ignore audio init failures in restricted environments
    }
  }

  public toggleMute(): boolean {
    this.isMuted = !this.isMuted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : 0.85, this.ctx.currentTime);
    }
    if (this.isMuted) {
      this.stopNpcVoice();
    }
    return this.isMuted;
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  /** Player Blaster Laser Shoot */
  public playLaser(
    weapon:
      | 'PISTOL'
      | 'SMG'
      | 'BLASTER'
      | 'SPREAD'
      | 'RAIL'
      | 'ROCKET'
      | 'TESLA_BEAM'
      | 'PLASMA_CANNON'
      | 'ANTIMATTER'
      | 'GAMMA_RAY'
      | 'QUANTUM_DEVASTATOR'
      | 'CASINO_JACKPOT'
      | 'CASINO_ROYAL_FLUSH'
      | 'CASINO_MIDAS_OMEGA'
      | 'CASINO_NEON_DICE'
      | 'CASINO_VIPER_ACE'
      | 'CASINO_DIAMOND_STORM'
      | 'CASINO_ROULETTE_NOVA'
      | 'CHAIN_VOLT'
      | 'CRYO_SHARD'
      | 'GRAV_PULSE'
      | 'SOLAR_FLARE' = 'BLASTER'
  ) {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const now = this.ctx.currentTime;

    if (weapon === 'PISTOL') {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1050, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.08);

      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.09);
    } else if (weapon === 'SMG') {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(980 + Math.random() * 140, now);
      osc.frequency.exponentialRampToValueAtTime(180, now + 0.055);

      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.06);
    } else if (weapon === 'BLASTER') {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.12);

      gain.gain.setValueAtTime(0.3, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.13);
    } else if (weapon === 'SPREAD') {
      [-40, 0, 40].forEach((detune) => {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(650, now);
        osc.detune.setValueAtTime(detune, now);
        osc.frequency.exponentialRampToValueAtTime(90, now + 0.15);

        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

        osc.connect(gain);
        gain.connect(this.sfxGain!);
        osc.start(now);
        osc.stop(now + 0.16);
      });
    } else if (weapon === 'RAIL') {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1600, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.28);

      gain.gain.setValueAtTime(0.45, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.3);
    } else if (weapon === 'ROCKET') {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(45, now + 0.32);

      gain.gain.setValueAtTime(0.4, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.33);
    } else if (weapon === 'TESLA_BEAM') {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(1200 + Math.random() * 400, now);
      osc.frequency.exponentialRampToValueAtTime(300, now + 0.08);

      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.09);
    } else if (weapon === 'PLASMA_CANNON') {
      [480, 720].forEach((freq) => {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(120, now + 0.2);

        gain.gain.setValueAtTime(0.22, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

        osc.connect(gain);
        gain.connect(this.sfxGain!);
        osc.start(now);
        osc.stop(now + 0.22);
      });
    } else if (weapon === 'GAMMA_RAY') {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1950, now);
      osc.frequency.exponentialRampToValueAtTime(620, now + 0.14);

      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.15);
    } else if (weapon === 'QUANTUM_DEVASTATOR') {
      [140, 440, 1320].forEach((freq, idx) => {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        osc.type = idx === 0 ? 'sawtooth' : 'sine';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.28, now + 0.42);

        gain.gain.setValueAtTime(0.24, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);

        osc.connect(gain);
        gain.connect(this.sfxGain!);
        osc.start(now);
        osc.stop(now + 0.44);
      });
    } else if (weapon === 'CASINO_JACKPOT') {
      [880, 1318].forEach((freq, idx) => {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.02);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.4, now + 0.14);
        gain.gain.setValueAtTime(0.2, now + idx * 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        osc.connect(gain);
        gain.connect(this.sfxGain!);
        osc.start(now + idx * 0.02);
        osc.stop(now + 0.15);
      });
    } else if (weapon === 'CASINO_ROYAL_FLUSH') {
      [740, 988, 1480].forEach((freq) => {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(190, now + 0.16);
        gain.gain.setValueAtTime(0.16, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        osc.connect(gain);
        gain.connect(this.sfxGain!);
        osc.start(now);
        osc.stop(now + 0.17);
      });
    } else if (weapon === 'CASINO_MIDAS_OMEGA') {
      [180, 520, 1560].forEach((freq, idx) => {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        osc.type = idx === 0 ? 'sawtooth' : 'sine';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.35, now + 0.32);
        gain.gain.setValueAtTime(0.22, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
        osc.connect(gain);
        gain.connect(this.sfxGain!);
        osc.start(now);
        osc.stop(now + 0.34);
      });
    } else if (weapon === 'CASINO_NEON_DICE') {
      [760, 1140].forEach((freq, idx) => {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(freq, now + idx * 0.015);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.45, now + 0.11);
        gain.gain.setValueAtTime(0.16, now + idx * 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
        osc.connect(gain);
        gain.connect(this.sfxGain!);
        osc.start(now + idx * 0.015);
        osc.stop(now + 0.12);
      });
    } else if (weapon === 'CASINO_VIPER_ACE') {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(1480, now);
      osc.frequency.exponentialRampToValueAtTime(290, now + 0.22);
      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.23);
    } else if (weapon === 'CASINO_DIAMOND_STORM') {
      [540, 810, 1620].forEach((freq) => {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(180, now + 0.24);
        gain.gain.setValueAtTime(0.17, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
        osc.connect(gain);
        gain.connect(this.sfxGain!);
        osc.start(now);
        osc.stop(now + 0.25);
      });
    } else if (weapon === 'CASINO_ROULETTE_NOVA') {
      [150, 440, 1280, 1760].forEach((freq, idx) => {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        osc.type = idx === 0 ? 'sawtooth' : 'sine';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.32, now + 0.36);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
        osc.connect(gain);
        gain.connect(this.sfxGain!);
        osc.start(now);
        osc.stop(now + 0.38);
      });
    } else if (weapon === 'CHAIN_VOLT') {
      [980, 1420].forEach((freq, i) => {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now + i * 0.025);
        osc.frequency.exponentialRampToValueAtTime(340, now + 0.14);
        gain.gain.setValueAtTime(0.18, now + i * 0.025);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        osc.connect(gain);
        gain.connect(this.sfxGain!);
        osc.start(now + i * 0.025);
        osc.stop(now + 0.16);
      });
    } else if (weapon === 'CRYO_SHARD') {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1680, now);
      osc.frequency.exponentialRampToValueAtTime(640, now + 0.15);
      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.17);
    } else if (weapon === 'GRAV_PULSE') {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(210, now);
      osc.frequency.exponentialRampToValueAtTime(52, now + 0.28);
      gain.gain.setValueAtTime(0.36, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.29);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.3);
    } else if (weapon === 'SOLAR_FLARE') {
      [420, 720].forEach((freq, i) => {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        osc.type = i === 0 ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(140, now + 0.22);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.23);
        osc.connect(gain);
        gain.connect(this.sfxGain!);
        osc.start(now);
        osc.stop(now + 0.24);
      });
    } else {
      // ANTIMATTER
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(90, now);
      osc.frequency.exponentialRampToValueAtTime(35, now + 0.45);

      gain.gain.setValueAtTime(0.5, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.46);
    }
  }

  /** Sliding Storefront Door Whoosh + Store-Specific Welcome Chime */
  public playStoreEnter(storeId: 'SHOP_KIOSK' | 'SHOE_SHOP' | 'CASINO' | 'UPGRADE_LAB') {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const now = this.ctx.currentTime;

    // Pneumatic sliding glass door whoosh
    const doorOsc = this.ctx.createOscillator();
    const doorGain = this.ctx.createGain();
    doorOsc.type = 'triangle';
    doorOsc.frequency.setValueAtTime(220, now);
    doorOsc.frequency.exponentialRampToValueAtTime(520, now + 0.24);
    doorGain.gain.setValueAtTime(0.14, now);
    doorGain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    doorOsc.connect(doorGain);
    doorGain.connect(this.sfxGain);
    doorOsc.start(now);
    doorOsc.stop(now + 0.28);

    const chordMap: Record<typeof storeId, number[]> = {
      SHOP_KIOSK: [392.0, 523.25, 659.25],
      SHOE_SHOP: [523.25, 659.25, 987.77],
      CASINO: [523.25, 659.25, 783.99, 1046.5],
      UPGRADE_LAB: [440.0, 659.25, 880.0],
    };
    chordMap[storeId].forEach((freq, idx) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = storeId === 'CASINO' ? 'triangle' : 'sine';
      const t0 = now + 0.08 + idx * 0.065;
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.16, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.34);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t0);
      osc.stop(t0 + 0.36);
    });
  }

  /** Peaceful Sanctuary Safe Zone Chime */
  public playSafeZoneChime() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const now = this.ctx.currentTime;

    const notes = [523.25, 659.25, 783.99, 987.77, 1318.51];
    notes.forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.08);

      gain.gain.setValueAtTime(0.001, now + i * 0.08);
      gain.gain.linearRampToValueAtTime(0.18, now + i * 0.08 + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.65);

      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 0.7);
    });
  }

  /** Shield Recharged / Energy Forcefield Restored */
  public playShieldRecharge() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const now = this.ctx.currentTime;

    const freqs = [350, 520, 780, 1100];
    freqs.forEach((f, i) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + i * 0.04);
      osc.frequency.exponentialRampToValueAtTime(f * 1.25, now + i * 0.04 + 0.18);

      gain.gain.setValueAtTime(0.2, now + i * 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.04 + 0.22);

      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now + i * 0.04);
      osc.stop(now + i * 0.04 + 0.24);
    });
  }

  /** Player Jump Sound */
  public playJump(isDoubleJump: boolean = false) {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = isDoubleJump ? 'sine' : 'triangle';
    const startFreq = isDoubleJump ? 280 : 180;
    const endFreq = isDoubleJump ? 620 : 440;

    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.14);

    gain.gain.setValueAtTime(0.25, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  /** Quantum EMP Bomb Detonation */
  public playBombExplosion() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const now = this.ctx.currentTime;

    // Sub rumble
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.7);

    gain.gain.setValueAtTime(0.65, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.7);

    // Noise burst
    const bufferSize = this.ctx.sampleRate * 0.5;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.15));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(800, now);
    filter.frequency.exponentialRampToValueAtTime(120, now + 0.5);

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.7, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(this.sfxGain);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(now);
    noise.start(now);
    osc.stop(now + 0.75);
    noise.stop(now + 0.55);
  }

  /** Enemy Hit Impact Spark */
  public playEnemyHit() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(120, now + 0.06);

    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  /** Enemy Destroyed Explosion */
  public playEnemyDestroyed() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(260, now);
    osc.frequency.exponentialRampToValueAtTime(45, now + 0.25);

    gain.gain.setValueAtTime(0.4, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  /** Collect Coin / Nanite with dynamic pitch scaling based on combo */
  public playCoin(combo: number = 1) {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const now = this.ctx.currentTime;

    const pitchFactor = Math.min(2.2, 1.0 + (combo - 1) * 0.08);
    const notes = [987.77 * pitchFactor, 1318.51 * pitchFactor];
    notes.forEach((freq, idx) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.06);

      gain.gain.setValueAtTime(0.24, now + idx * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.16);

      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now + idx * 0.06);
      osc.stop(now + idx * 0.06 + 0.18);
    });
  }

  /** Metallic Shell Casing Clink on Platform */
  public playCasingClink() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(2400 + Math.random() * 800, now);
    osc.frequency.exponentialRampToValueAtTime(800, now + 0.04);

    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  /** Player Hurt */
  public playPlayerHurt() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(60, now + 0.2);

    gain.gain.setValueAtTime(0.4, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  /** Purchase / Equip Suit */
  public playEquip() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const now = this.ctx.currentTime;

    const freqs = [440, 554.37, 659.25, 880];
    freqs.forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.06);

      gain.gain.setValueAtTime(0.25, now + i * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.2);

      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.22);
    });
  }

  /** Sector Cleared / Victory */
  public playVictory() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const now = this.ctx.currentTime;

    const melody = [523.25, 659.25, 783.99, 1046.50];
    melody.forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now + i * 0.12);

      gain.gain.setValueAtTime(0.3, now + i * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.12 + 0.4);

      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now + i * 0.12);
      osc.stop(now + i * 0.12 + 0.45);
    });
  }

  /** UI Click / Switch Weapon */
  public playClick() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(740, now);
    osc.frequency.exponentialRampToValueAtTime(1200, now + 0.04);

    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  /** Casino Reel Step Tick */
  public playCasinoTick() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(920, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.032);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.032);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.036);
  }

  /** Casino Win / Jackpot Arpeggio */
  public playCasinoWin(isJackpot = false) {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const now = this.ctx.currentTime;
    const notes = isJackpot
      ? [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98]
      : [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = isJackpot ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.065);
      gain.gain.setValueAtTime(isJackpot ? 0.28 : 0.22, now + i * 0.065);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.065 + 0.28);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now + i * 0.065);
      osc.stop(now + i * 0.065 + 0.3);
    });
  }

  /** Sports Referee Whistle */
  public playWhistle() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(2850, now);
    lfo.frequency.setValueAtTime(38, now);
    lfoGain.gain.setValueAtTime(140, now);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.03);
    gain.gain.setValueAtTime(0.22, now + 0.19);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    lfo.start(now);
    osc.stop(now + 0.3);
    lfo.stop(now + 0.3);
  }

  /** Basketball Rim Metallic Clang */
  public playRimClang() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const now = this.ctx.currentTime;
    [420, 685].forEach((freq) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.72, now + 0.14);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now);
      osc.stop(now + 0.15);
    });
  }

  /** Bio-Forge Character Upgrade Fanfare */
  public playUpgradeLevelUp() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const now = this.ctx.currentTime;
    const notes = [440, 554.37, 659.25, 880, 1108.73];
    notes.forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.055);
      gain.gain.setValueAtTime(0.22, now + i * 0.055);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.24);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now + i * 0.055);
      osc.stop(now + i * 0.055 + 0.26);
    });
  }

  /** Tactical Cyber Dash Whoosh */
  public playDash() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.16);
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  /** Stadium Goal / Basket Cheer Chord */
  public playGoalCheer() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now + idx * 0.04);
      gain.gain.setValueAtTime(0.12, now + idx * 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now + idx * 0.04);
      osc.stop(now + 0.45);
    });
  }

  /** Goalkeeper Save / Miss Reaction */
  public playCrowdGroan() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(260, now);
    osc.frequency.exponentialRampToValueAtTime(135, now + 0.28);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.32);
  }

  /** Casino Bet Chip Clack */
  public playCasinoBet() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const now = this.ctx.currentTime;
    [980, 1420].forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.035);
      gain.gain.setValueAtTime(0.16, now + i * 0.035);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.035 + 0.07);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now + i * 0.035);
      osc.stop(now + i * 0.035 + 0.08);
    });
  }

  /** Visceral Critical Hit Spark Accent */
  public playCritHit() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const now = this.ctx.currentTime;
    [1320, 1980].forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = i === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.02);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.32, now + i * 0.02 + 0.09);
      gain.gain.setValueAtTime(0.2, now + i * 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.02 + 0.11);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now + i * 0.02);
      osc.stop(now + i * 0.02 + 0.12);
    });
  }

  /** Protocolo Apex Ultimate Nova Shockwave */
  public playApexUltimate() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const now = this.ctx.currentTime;
    const sub = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    sub.type = 'sawtooth';
    sub.frequency.setValueAtTime(160, now);
    sub.frequency.exponentialRampToValueAtTime(38, now + 0.55);
    subGain.gain.setValueAtTime(0.38, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
    sub.connect(subGain);
    subGain.connect(this.sfxGain);
    sub.start(now);
    sub.stop(now + 0.6);

    [440, 659.25, 880, 1318.5].forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.045);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.25, now + i * 0.045 + 0.36);
      gain.gain.setValueAtTime(0.18, now + i * 0.045);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.045 + 0.38);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now + i * 0.045);
      osc.stop(now + i * 0.045 + 0.4);
    });
  }

  /** Boss Kill-Cam Bullet-Time Dilation Whoosh */
  public playBossSlowMo() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.72);
    gain.gain.setValueAtTime(0.36, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.78);
  }

  /** Hoverbike Turbine Turbo Boost */
  public playHoverbikeTurbo() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(560, now + 0.24);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  /** Multi-Kill Streak Rising Cyber Accent */
  public playKillstreak(streak: number) {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const now = this.ctx.currentTime;
    const base = Math.min(1046.5, 440 + streak * 65);
    [base, base * 1.25, base * 1.5].forEach((freq, idx) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'triangle';
      const t0 = now + idx * 0.04;
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.15, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.16);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t0);
      osc.stop(t0 + 0.18);
    });
  }

  /** Boss Shockwave Telegraph Warning Pulse */
  public playBossShockwaveWarn() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.55);
    gain.gain.setValueAtTime(0.02, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.35);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.62);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.65);
  }

  /** Boss Shockwave Ground Detonation */
  public playBossShockwaveBlast() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(135, now);
    osc.frequency.exponentialRampToValueAtTime(32, now + 0.48);
    gain.gain.setValueAtTime(0.42, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.52);
  }

  /** Plaza Celebration Sky Firework Sparkle Pop */
  public playFireworkBurst() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const now = this.ctx.currentTime;
    [880, 1174.66, 1567.98, 2093.0].forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'sine';
      const t0 = now + i * 0.032;
      osc.frequency.setValueAtTime(freq, t0);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.65, t0 + 0.22);
      gain.gain.setValueAtTime(0.12, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.24);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t0);
      osc.stop(t0 + 0.26);
    });
  }

  /** Mission Rank S / A / B Fanfare */
  public playRankFanfare(rank: 'S' | 'A' | 'B') {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const now = this.ctx.currentTime;
    const notes =
      rank === 'S'
        ? [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98]
        : rank === 'A'
        ? [440, 554.37, 659.25, 880, 1108.73]
        : [392, 493.88, 587.33, 783.99];
    notes.forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = rank === 'S' ? 'triangle' : 'sine';
      const t0 = now + i * 0.065;
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.18, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.32);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t0);
      osc.stop(t0 + 0.34);
    });
  }

  /** Dash Parry Deflection Ring */
  public playParry() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const now = this.ctx.currentTime;
    [1046.5, 1567.98, 2093.0].forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.025);
      gain.gain.setValueAtTime(0.24, now + i * 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now + i * 0.025);
      osc.stop(now + 0.26);
    });
  }

  /** Combat Power-Up Pickup */
  public playPowerupPickup() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const now = this.ctx.currentTime;
    [523.25, 783.99, 1046.5, 1318.51].forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'sine';
      const t0 = now + i * 0.045;
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.22, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.2);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t0);
      osc.stop(t0 + 0.22);
    });
  }

  /** Capturable Ally Defense Turret Activated */
  public playTurretOnline() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const now = this.ctx.currentTime;
    [330, 440, 660, 880].forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'square';
      const t0 = now + i * 0.05;
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.14, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.16);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t0);
      osc.stop(t0 + 0.18);
    });
  }

  /** Plaza Stunt Ring Cleared */
  public playRingPass(stepCount: number = 1) {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const now = this.ctx.currentTime;
    const base = 587.33 * (1 + Math.min(6, stepCount) * 0.08);
    [base, base * 1.25, base * 1.5].forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'sine';
      const t0 = now + i * 0.04;
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.22, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.22);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t0);
      osc.stop(t0 + 0.24);
    });
  }

  /** Plaza Shooting Gallery Target Hit */
  public playTargetHit() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(920, now);
    osc.frequency.exponentialRampToValueAtTime(1480, now + 0.09);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  /** Plaza Tactile Emote Celebration Chirp */
  public playEmote() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 1046.5].forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'triangle';
      const t0 = now + i * 0.055;
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.2, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.2);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t0);
      osc.stop(t0 + 0.22);
    });
  }

  public getBgmTrack(): BgmTrackId {
    return this.currentBgmTrack;
  }

  public setBgmTrack(track: BgmTrackId) {
    this.currentBgmTrack = track;
    if (this.isBgmPlaying) {
      this.stopAmbientBGM();
      this.startAmbientBGM();
    }
  }

  public cycleBgmTrack(): BgmTrackId {
    const order: BgmTrackId[] = ['ORBITAL', 'COMBAT_SYNTH', 'CHILL_PLAZA', 'BOSS_HYPER'];
    const idx = order.indexOf(this.currentBgmTrack);
    const next = order[(idx + 1) % order.length];
    this.setBgmTrack(next);
    return next;
  }

  /** Procedural Multi-Track Synth Jukebox BGM loop */
  public startAmbientBGM() {
    if (this.isBgmPlaying) return;
    this.isBgmPlaying = true;
    this.initContext();

    const patterns: Record<BgmTrackId, { bass: number[]; lead: number[]; intervalMs: number; wave: OscillatorType }> = {
      ORBITAL: {
        bass: [65.41, 73.42, 82.41, 55.0],
        lead: [523.25, 659.25, 783.99, 659.25],
        intervalMs: 450,
        wave: 'sawtooth',
      },
      COMBAT_SYNTH: {
        bass: [55.0, 55.0, 73.42, 65.41, 82.41, 73.42, 65.41, 61.74],
        lead: [440, 523.25, 659.25, 880],
        intervalMs: 280,
        wave: 'sawtooth',
      },
      CHILL_PLAZA: {
        bass: [87.31, 98.0, 110.0, 98.0],
        lead: [349.23, 440.0, 523.25, 659.25],
        intervalMs: 520,
        wave: 'triangle',
      },
      BOSS_HYPER: {
        bass: [49.0, 49.0, 58.27, 49.0, 65.41, 61.74, 58.27, 49.0],
        lead: [392.0, 523.25, 587.33, 783.99],
        intervalMs: 220,
        wave: 'square',
      },
    };

    const active = patterns[this.currentBgmTrack] || patterns.ORBITAL;
    let step = 0;

    this.bgmInterval = window.setInterval(() => {
      if (!this.ctx || !this.musicGain || this.isMuted || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const freq = active.bass[step % active.bass.length];
      const leadFreq = active.lead[step % active.lead.length];
      step++;

      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = active.wave;
      osc.frequency.setValueAtTime(freq, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(this.currentBgmTrack === 'CHILL_PLAZA' ? 220 : 320, now);
      filter.frequency.exponentialRampToValueAtTime(95, now + 0.36);

      gain.gain.setValueAtTime(this.currentBgmTrack === 'CHILL_PLAZA' ? 0.16 : 0.21, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain);

      osc.start(now);
      osc.stop(now + 0.4);

      if (step % 2 === 0) {
        const ping = this.ctx.createOscillator();
        const pingGain = this.ctx.createGain();
        ping.type = this.currentBgmTrack === 'BOSS_HYPER' ? 'triangle' : 'sine';
        ping.frequency.setValueAtTime(leadFreq, now);
        pingGain.gain.setValueAtTime(0.075, now);
        pingGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

        ping.connect(pingGain);
        pingGain.connect(this.musicGain);

        ping.start(now);
        ping.stop(now + 0.3);
      }
    }, active.intervalMs);
  }

  public stopAmbientBGM() {
    if (this.bgmInterval) {
      clearInterval(this.bgmInterval);
      this.bgmInterval = null;
    }
    this.isBgmPlaying = false;
  }

  private activeVoiceAudio: HTMLAudioElement | null = null;
  private activeVoiceObjectUrl: string | null = null;
  private activeVoiceSource: AudioBufferSourceNode | null = null;
  private activeVoiceAbort: AbortController | null = null;
  private speechFallbackTimer: number | null = null;
  private voiceCache: Map<string, { bytes: Uint8Array; mime: string }> = new Map();
  private voiceRequestSeq: number = 0;

  /** Stops any active NPC or Story spoken voice line immediately */
  public stopNpcVoice() {
    this.voiceRequestSeq += 1;
    if (this.speechFallbackTimer !== null) {
      window.clearTimeout(this.speechFallbackTimer);
      this.speechFallbackTimer = null;
    }
    if (this.activeVoiceAbort) {
      try {
        this.activeVoiceAbort.abort();
      } catch {
        // ignore abort errors
      }
      this.activeVoiceAbort = null;
    }
    if (this.activeVoiceSource) {
      try {
        this.activeVoiceSource.onended = null;
        this.activeVoiceSource.stop();
        this.activeVoiceSource.disconnect();
      } catch {
        // ignore Web Audio stop errors
      }
      this.activeVoiceSource = null;
    }
    if (this.activeVoiceAudio) {
      try {
        this.activeVoiceAudio.onended = null;
        this.activeVoiceAudio.onerror = null;
        this.activeVoiceAudio.pause();
        this.activeVoiceAudio.src = '';
      } catch {
        // ignore audio stop errors
      }
      this.activeVoiceAudio = null;
    }
    if (this.activeVoiceObjectUrl) {
      try {
        URL.revokeObjectURL(this.activeVoiceObjectUrl);
      } catch {
        // ignore revoke errors
      }
      this.activeVoiceObjectUrl = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore speech cancellation errors in sandboxed browsers
      }
    }
  }

  /** Synthesized Commlink Radio Chirp / Voice Signature per NPC or Story speaker */
  public playNpcVoiceChirp(role: string) {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const now = this.ctx.currentTime;

    const profiles: Record<string, { freqs: number[]; type: OscillatorType; step: number }> = {
      NPC_COMMANDER: { freqs: [360, 480, 620], type: 'sawtooth', step: 0.055 },
      NPC_MEDIC: { freqs: [660, 880, 990], type: 'sine', step: 0.06 },
      NPC_COACH: { freqs: [780, 1040, 1240], type: 'triangle', step: 0.045 },
      NPC_DJ: { freqs: [523, 659, 784, 1046], type: 'triangle', step: 0.04 },
      NPC_MECHANIC: { freqs: [280, 420, 310, 520], type: 'square', step: 0.045 },
      STORY_WARDEN: { freqs: [180, 145, 220], type: 'sawtooth', step: 0.07 },
      STORY_ALLY: { freqs: [587, 784, 988], type: 'sine', step: 0.06 },
      INTRO_NARRATOR: { freqs: [440, 554, 659], type: 'sine', step: 0.07 },
    };
    const cfg = profiles[role] || profiles.NPC_COMMANDER;

    cfg.freqs.forEach((f, idx) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      const startAt = now + idx * cfg.step;
      osc.type = cfg.type;
      osc.frequency.setValueAtTime(f, startAt);
      gain.gain.setValueAtTime(0.06, startAt);
      gain.gain.exponentialRampToValueAtTime(0.001, startAt + 0.08);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(startAt);
      osc.stop(startAt + 0.09);
    });
  }

  /** Entry / Teleport Quantum Fanfare */
  public playEntrySweep() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const now = this.ctx.currentTime;
    const chord = [261.63, 392.0, 523.25, 659.25, 1046.5];
    chord.forEach((f, idx) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = idx < 2 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f * 0.72, now + idx * 0.07);
      osc.frequency.exponentialRampToValueAtTime(f, now + idx * 0.07 + 0.35);
      gain.gain.setValueAtTime(0.001, now + idx * 0.07);
      gain.gain.linearRampToValueAtTime(0.14, now + idx * 0.07 + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.65);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now + idx * 0.07);
      osc.stop(now + idx * 0.07 + 0.7);
    });
  }

  /** Dramatic 3D Portal Dive Hyperspace Warp */
  public playPortalWarp() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const now = this.ctx.currentTime;

    const sub = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    sub.type = 'sawtooth';
    sub.frequency.setValueAtTime(95, now);
    sub.frequency.exponentialRampToValueAtTime(640, now + 0.85);
    subGain.gain.setValueAtTime(0.01, now);
    subGain.gain.linearRampToValueAtTime(0.16, now + 0.3);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.92);
    sub.connect(subGain);
    subGain.connect(this.sfxGain);
    sub.start(now);
    sub.stop(now + 0.95);

    [330, 495, 660, 990, 1320].forEach((freq, idx) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * 0.6, now + idx * 0.11);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.45, now + idx * 0.11 + 0.45);
      gain.gain.setValueAtTime(0.001, now + idx * 0.11);
      gain.gain.linearRampToValueAtTime(0.11, now + idx * 0.11 + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.11 + 0.48);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now + idx * 0.11);
      osc.stop(now + idx * 0.11 + 0.5);
    });
  }

  /** Warm Triumphant Orbital Extraction Return to Plaza */
  public playExtractionReturn() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const now = this.ctx.currentTime;
    const notes = [392.0, 493.88, 587.33, 783.99, 987.77, 1174.66];
    notes.forEach((f, idx) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      const t0 = now + idx * 0.085;
      osc.frequency.setValueAtTime(f * 0.96, t0);
      osc.frequency.exponentialRampToValueAtTime(f, t0 + 0.22);
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(0.15, t0 + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.65);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t0);
      osc.stop(t0 + 0.7);
    });
  }

  private playLocalFallbackSpeech(cleaned: string, role: string, seq: number, onComplete?: () => void) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
      onComplete?.();
      return;
    }
    try {
      const synth = window.speechSynthesis;
      synth.cancel();

      const plainText = cleaned
        .replace(/<(breath|laugh|gasp)>/gi, ' ')
        .replace(/\s+/g, ' ')
        .trim();

      const voiceTuning: Record<string, { pitch: number; rate: number; preferFemale: boolean }> = {
        NPC_COMMANDER: { pitch: 0.88, rate: 0.96, preferFemale: false },
        NPC_MEDIC: { pitch: 1.12, rate: 0.97, preferFemale: true },
        NPC_COACH: { pitch: 1.05, rate: 1.07, preferFemale: false },
        NPC_DJ: { pitch: 1.18, rate: 1.04, preferFemale: true },
        NPC_MECHANIC: { pitch: 0.79, rate: 0.94, preferFemale: false },
        STORY_WARDEN: { pitch: 0.72, rate: 0.89, preferFemale: false },
        STORY_ALLY: { pitch: 1.13, rate: 0.95, preferFemale: true },
        INTRO_NARRATOR: { pitch: 1.04, rate: 0.93, preferFemale: true },
      };
      const tuning = voiceTuning[role] || { pitch: 1.0, rate: 1.0, preferFemale: false };

      const rawVoices = this.cachedSpeechVoices.length > 0 ? this.cachedSpeechVoices : synth.getVoices();
      const allVoices = rawVoices.filter((v) => v.lang.toLowerCase().startsWith('es'));
      let chosenVoice: SpeechSynthesisVoice | null = null;
      if (allVoices.length > 0) {
        const femalePattern = /elena|helena|sabina|monica|dalia|lucia|paulina|laura|maria|sofia|carmen|paloma|female/i;
        const malePattern = /pablo|raul|jorge|carlos|alvaro|diego|tomas|male/i;
        const naturalPattern = /natural|google|neural|online|microsoft/i;

        const genderPool = allVoices.filter((v) =>
          tuning.preferFemale ? femalePattern.test(v.name) : malePattern.test(v.name)
        );
        const naturalPool = (genderPool.length > 0 ? genderPool : allVoices).filter((v) => naturalPattern.test(v.name));
        const finalPool = naturalPool.length > 0 ? naturalPool : genderPool.length > 0 ? genderPool : allVoices;
        chosenVoice = finalPool[0] || allVoices[0];
      }

      const phrases = plainText
        .split(/(?<=[.!?…])\s+/)
        .map((p) => p.trim())
        .filter(Boolean);
      const segments = phrases.length > 0 ? phrases : [plainText];

      let segIdx = 0;
      const speakNext = () => {
        if (this.voiceRequestSeq !== seq || this.isMuted) {
          onComplete?.();
          return;
        }
        if (segIdx >= segments.length) {
          onComplete?.();
          return;
        }
        const phrase = segments[segIdx++];
        const utterance = new SpeechSynthesisUtterance(phrase);
        utterance.lang = chosenVoice?.lang || 'es-ES';
        if (chosenVoice) utterance.voice = chosenVoice;
        utterance.volume = 1.0;

        const isExclaim = phrase.includes('!') || phrase.includes('¡');
        const isQuestion = phrase.includes('?') || phrase.includes('¿');
        utterance.pitch = Math.max(0.6, Math.min(1.45, tuning.pitch + (isExclaim ? 0.06 : isQuestion ? 0.09 : 0)));
        utterance.rate = Math.max(0.8, Math.min(1.22, tuning.rate + (isExclaim ? 0.04 : 0)));

        utterance.onend = () => {
          if (this.voiceRequestSeq !== seq) return;
          if (segIdx < segments.length) {
            this.speechFallbackTimer = window.setTimeout(speakNext, 95);
          } else {
            onComplete?.();
          }
        };
        utterance.onerror = () => {
          if (this.voiceRequestSeq === seq) onComplete?.();
        };
        try {
          synth.resume?.();
          synth.speak(utterance);
        } catch {
          onComplete?.();
        }
      };

      // Defer 75ms after synth.cancel() so Chromium Web Speech does not drop the newly queued utterance
      this.speechFallbackTimer = window.setTimeout(speakNext, 75);
    } catch {
      onComplete?.();
    }
  }

  private decodeBase64ToBytes(base64: string): Uint8Array {
    const clean = base64.replace(/^data:[^;]+;base64,/, '');
    const binary = window.atob(clean);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }

  /**
   * Generates and plays expressive, emotional human speech in Spanish for each character
   * via server-side Gemini TTS (/api/tts), decoding via Web Audio API so async responses
   * play reliably inside iframes without HTMLAudio autoplay drops.
   */
  public speakNpcLine(
    text: string,
    role: string,
    onComplete?: () => void,
    emotionHint?: string,
    onStatus?: (mode: 'HUMAN_AI' | 'FALLBACK', err?: string) => void
  ): boolean {
    if (this.isMuted) {
      this.stopNpcVoice();
      onComplete?.();
      return false;
    }

    this.initContext();
    this.stopNpcVoice();
    const seq = this.voiceRequestSeq;
    this.playNpcVoiceChirp(role);

    const cleaned = text
      .replace(/🪙/g, ' créditos ')
      .replace(/[⚽🏀⚡🧤⚠🏆🔒]/g, '')
      .replace(/\s+/g, ' ')
      .trim();

    if (!cleaned) {
      onComplete?.();
      return false;
    }

    const cacheKey = `${role}::${emotionHint || ''}::${cleaned}`;

    const playAudioBytes = async (bytes: Uint8Array, mime: string) => {
      if (this.isMuted || this.voiceRequestSeq !== seq) {
        onComplete?.();
        return;
      }

      const exactBuffer = new ArrayBuffer(bytes.byteLength);
      new Uint8Array(exactBuffer).set(bytes);

      // 1) Primary path: Web Audio decodeAudioData + AudioBufferSourceNode (immune to async autoplay expiration once ctx is unlocked)
      this.initContext();
      if (this.ctx && this.voiceGain) {
        try {
          if (this.ctx.state === 'suspended') {
            await this.ctx.resume();
          }
          const audioBuffer = await this.ctx.decodeAudioData(exactBuffer.slice(0));
          if (this.voiceRequestSeq !== seq || this.isMuted) {
            onComplete?.();
            return;
          }
          const source = this.ctx.createBufferSource();
          source.buffer = audioBuffer;
          source.connect(this.voiceGain);
          source.onended = () => {
            if (this.voiceRequestSeq === seq) {
              this.activeVoiceSource = null;
              onComplete?.();
            }
          };
          this.activeVoiceSource = source;
          source.start(0);
          return;
        } catch {
          // Fall through to Blob HTMLAudioElement fallback
        }
      }

      // 2) Secondary path: Blob ObjectURL via HTMLAudioElement
      if (this.voiceRequestSeq !== seq || this.isMuted) {
        onComplete?.();
        return;
      }
      try {
        const blob = new Blob([exactBuffer], { type: mime || 'audio/wav' });
        const objectUrl = URL.createObjectURL(blob);
        this.activeVoiceObjectUrl = objectUrl;
        const audio = new Audio(objectUrl);
        audio.volume = 1.0;
        this.activeVoiceAudio = audio;
        audio.onended = () => {
          if (this.voiceRequestSeq === seq) {
            this.activeVoiceAudio = null;
            if (this.activeVoiceObjectUrl) {
              URL.revokeObjectURL(this.activeVoiceObjectUrl);
              this.activeVoiceObjectUrl = null;
            }
            onComplete?.();
          }
        };
        audio.onerror = () => {
          if (this.voiceRequestSeq === seq) {
            this.activeVoiceAudio = null;
            this.playLocalFallbackSpeech(cleaned, role, seq, onComplete);
          }
        };
        await audio.play();
      } catch {
        if (this.voiceRequestSeq === seq) {
          this.activeVoiceAudio = null;
          this.playLocalFallbackSpeech(cleaned, role, seq, onComplete);
        }
      }
    };

    const cached = this.voiceCache.get(cacheKey);
    if (cached) {
      onStatus?.('HUMAN_AI');
      void playAudioBytes(cached.bytes, cached.mime);
      return true;
    }

    const controller = new AbortController();
    this.activeVoiceAbort = controller;

    fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: cleaned, role, emotionHint }),
      signal: controller.signal,
    })
      .then(async (res) => {
        const payload = await res.json().catch(() => ({}));
        if (!res.ok || !payload?.audioBase64) {
          throw new Error(payload?.error || `TTS HTTP ${res.status}`);
        }
        if (this.voiceRequestSeq !== seq || this.isMuted) return;
        const mime = payload.mimeType || 'audio/wav';
        const bytes = this.decodeBase64ToBytes(payload.audioBase64);
        if (this.voiceCache.size > 40) {
          const oldestKey = this.voiceCache.keys().next().value;
          if (oldestKey) this.voiceCache.delete(oldestKey);
        }
        this.voiceCache.set(cacheKey, { bytes, mime });
        onStatus?.('HUMAN_AI');
        await playAudioBytes(bytes, mime);
      })
      .catch((err) => {
        if (controller.signal.aborted || this.voiceRequestSeq !== seq) return;
        const errMsg = err instanceof Error ? err.message : 'Voz local activa';
        onStatus?.('FALLBACK', errMsg);
        this.playLocalFallbackSpeech(cleaned, role, seq, onComplete);
      });

    return true;
  }

  /** RC Race Countdown Beep / GO Horn */
  public playRcCountdown(isGo = false) {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const now = this.ctx.currentTime;
    const freqs = isGo ? [523.25, 659.25, 1046.5] : [440];
    freqs.forEach((f, idx) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = isGo ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.03);
      gain.gain.setValueAtTime(isGo ? 0.24 : 0.18, now + idx * 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + (isGo ? 0.36 : 0.16));
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now + idx * 0.03);
      osc.stop(now + (isGo ? 0.38 : 0.18));
    });
  }

  /** RC Car Turbo Boost Pad / Nitro */
  public playRcBoost() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.18);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  /** Tactical Arena / Hub Teleporter Quantum Warp */
  public playTeleportWarp() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const now = this.ctx.currentTime;
    [320, 640, 1280].forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'sine';
      const t0 = now + i * 0.035;
      osc.frequency.setValueAtTime(freq, t0);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.4, t0 + 0.14);
      gain.gain.setValueAtTime(0.16, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.16);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t0);
      osc.stop(t0 + 0.18);
    });
  }

  /** Supply Crate Shatter Impact */
  public playCrateBreak() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(65, now + 0.14);
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  /** Weapon-specific Deploy / Unholster Mechanical + Plasma Prime Audio */
  public playWeaponDeploy(weaponType: WeaponType) {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const now = this.ctx.currentTime;

    const clickFreq =
      weaponType === 'PISTOL' || weaponType === 'SMG'
        ? 680
        : weaponType === 'SPREAD'
        ? 310
        : weaponType === 'RAIL' || weaponType === 'GAMMA_RAY' || weaponType === 'CASINO_ROYAL_FLUSH'
        ? 520
        : weaponType === 'TESLA_BEAM' || weaponType === 'CHAIN_VOLT'
        ? 790
        : 390;

    // Metallic slide/latch clack
    const latchOsc = this.ctx.createOscillator();
    const latchGain = this.ctx.createGain();
    latchOsc.type = weaponType === 'SPREAD' ? 'sawtooth' : 'triangle';
    latchOsc.frequency.setValueAtTime(clickFreq, now);
    latchOsc.frequency.exponentialRampToValueAtTime(clickFreq * 1.45, now + 0.065);
    latchGain.gain.setValueAtTime(0.14, now);
    latchGain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    latchOsc.connect(latchGain);
    latchGain.connect(this.sfxGain);
    latchOsc.start(now);
    latchOsc.stop(now + 0.09);

    // Plasma coil prime shimmer
    const primeOsc = this.ctx.createOscillator();
    const primeGain = this.ctx.createGain();
    primeOsc.type = 'sine';
    const basePrime =
      weaponType === 'ANTIMATTER' || weaponType === 'QUANTUM_DEVASTATOR' || weaponType === 'GRAV_PULSE'
        ? 180
        : weaponType === 'SOLAR_FLARE' || weaponType === 'PLASMA_CANNON'
        ? 260
        : 420;
    primeOsc.frequency.setValueAtTime(basePrime, now + 0.04);
    primeOsc.frequency.exponentialRampToValueAtTime(basePrime * 2.1, now + 0.19);
    primeGain.gain.setValueAtTime(0.09, now + 0.04);
    primeGain.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
    primeOsc.connect(primeGain);
    primeGain.connect(this.sfxGain);
    primeOsc.start(now + 0.04);
    primeOsc.stop(now + 0.22);
  }

  /** Weapon-specific Plasma Cell Reload, Thermal Vent Hiss & Lock-In Audio */
  public playWeaponReload(weaponType: WeaponType) {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const now = this.ctx.currentTime;

    // 1. Cell Eject Click
    const ejectOsc = this.ctx.createOscillator();
    const ejectGain = this.ctx.createGain();
    ejectOsc.type = 'square';
    ejectOsc.frequency.setValueAtTime(480, now);
    ejectOsc.frequency.exponentialRampToValueAtTime(210, now + 0.075);
    ejectGain.gain.setValueAtTime(0.13, now);
    ejectGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    ejectOsc.connect(ejectGain);
    ejectGain.connect(this.sfxGain);
    ejectOsc.start(now);
    ejectOsc.stop(now + 0.1);

    // 2. Thermal Vent Hiss (filtered noise burst)
    const bufSize = Math.floor(this.ctx.sampleRate * 0.24);
    const noiseBuf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufSize);
    }
    const noiseSrc = this.ctx.createBufferSource();
    noiseSrc.buffer = noiseBuf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(weaponType === 'CRYO_SHARD' ? 3200 : 1900, now + 0.06);
    filter.Q.setValueAtTime(1.8, now + 0.06);
    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.12, now + 0.06);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.30);
    noiseSrc.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(this.sfxGain);
    noiseSrc.start(now + 0.06);

    // 3. New Energy Cell Lock-In + Charge Ready Chime
    const lockTime =
      weaponType === 'ROCKET' || weaponType === 'PLASMA_CANNON' || weaponType === 'ANTIMATTER'
        ? 0.42
        : weaponType === 'PISTOL' || weaponType === 'SMG'
        ? 0.25
        : 0.33;
    const lockOsc = this.ctx.createOscillator();
    const lockGain = this.ctx.createGain();
    lockOsc.type = 'triangle';
    lockOsc.frequency.setValueAtTime(340, now + lockTime);
    lockOsc.frequency.exponentialRampToValueAtTime(920, now + lockTime + 0.11);
    lockGain.gain.setValueAtTime(0.15, now + lockTime);
    lockGain.gain.exponentialRampToValueAtTime(0.001, now + lockTime + 0.14);
    lockOsc.connect(lockGain);
    lockGain.connect(this.sfxGain);
    lockOsc.start(now + lockTime);
    lockOsc.stop(now + lockTime + 0.15);
  }
}

export const soundManager = new SoundManager();


