import { Constants } from '../util/Constants';
import type { Music, Sfx } from './Feedback';

type SfxName = 'jump' | 'land' | 'fail' | 'level_up' | 'size_increase' | 'size_decrease';
const SFX_FILES: readonly SfxName[] = ['jump', 'land', 'fail', 'level_up', 'size_increase', 'size_decrease'];

type AudioContextCtor = typeof AudioContext;

/**
 * Web Audio backend for SFX and looping music. The AudioContext is created on the first user
 * gesture ([unlock]) as browsers require; everything is a silent no-op until then or if
 * decoding fails.
 */
export class AudioEngine {
  private ctx: AudioContext | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private readonly buffers = new Map<SfxName, AudioBuffer>();
  private musicBuffer: AudioBuffer | null = null;
  private musicSource: AudioBufferSourceNode | null = null;
  private loading = false;

  private musicEnabled = true;
  private musicStarted = false;
  private hidden = false;

  readonly sfx: Sfx;
  readonly music: Music;

  constructor(private readonly baseUrl: string) {
    const self = this;
    this.sfx = {
      enabled: true,
      playJump: () => self.play('jump'),
      playLand: () => self.play('land'),
      playFail: () => self.play('fail'),
      playLevelUp: () => self.play('level_up'),
      playSizeIncrease: () => self.play('size_increase'),
      playSizeDecrease: () => self.play('size_decrease'),
      // Land sound pitched up for a perfect landing; level-up pitched up for a coin.
      playPerfect: () => self.play('land', 1.25),
      playCoin: () => self.play('level_up', 1.5),
    };
    this.music = {
      setEnabled(v: boolean) {
        self.musicEnabled = v;
        if (!v) self.stopMusic();
        else if (self.musicStarted) self.startMusic();
      },
      start() {
        self.musicStarted = true;
        self.startMusic();
      },
      pause() {
        self.stopMusic();
      },
      resume() {
        if (self.musicStarted) self.startMusic();
      },
    };
  }

  /** Call from a user-gesture handler; creates/resumes the context and starts loading. */
  unlock(): void {
    if (!this.ctx) {
      const Ctor: AudioContextCtor | undefined =
        window.AudioContext ?? (window as unknown as { webkitAudioContext?: AudioContextCtor }).webkitAudioContext;
      if (!Ctor) return;
      try {
        this.ctx = new Ctor();
      } catch {
        return;
      }
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = Constants.SFX_VOLUME;
      this.sfxGain.connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = Constants.MUSIC_VOLUME;
      this.musicGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended' && !this.hidden) void this.ctx.resume().catch(() => {});
    if (!this.loading) {
      this.loading = true;
      void this.loadAll();
    }
    if (!this.musicStarted) this.music.start();
  }

  /** Page visibility: suspend all audio while hidden. */
  setHidden(hidden: boolean): void {
    this.hidden = hidden;
    if (!this.ctx) return;
    if (hidden) void this.ctx.suspend().catch(() => {});
    else void this.ctx.resume().catch(() => {});
  }

  private async loadAll(): Promise<void> {
    const ctx = this.ctx!;
    await Promise.all(
      SFX_FILES.map(async (name) => {
        const buf = await this.decode(ctx, `${this.baseUrl}audio/${name}.wav`);
        if (buf) this.buffers.set(name, buf);
      }),
    );
    const ogg = document.createElement('audio').canPlayType('audio/ogg; codecs="vorbis"');
    const musicUrl = `${this.baseUrl}audio/music_bg.${ogg ? 'ogg' : 'm4a'}`;
    this.musicBuffer = (await this.decode(ctx, musicUrl)) ?? (ogg ? await this.decode(ctx, `${this.baseUrl}audio/music_bg.m4a`) : null);
    if (this.musicStarted) this.startMusic();
  }

  private async decode(ctx: AudioContext, url: string): Promise<AudioBuffer | null> {
    try {
      const res = await fetch(url);
      if (!res.ok) return null;
      const data = await res.arrayBuffer();
      return await ctx.decodeAudioData(data);
    } catch {
      return null;
    }
  }

  private play(name: SfxName, rate = 1): void {
    if (!this.sfx.enabled || !this.ctx || !this.sfxGain) return;
    const buf = this.buffers.get(name);
    if (!buf) return;
    try {
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = rate;
      src.connect(this.sfxGain);
      src.start();
    } catch {
      /* ignore */
    }
  }

  private startMusic(): void {
    if (!this.musicEnabled || this.musicSource || !this.ctx || !this.musicGain || !this.musicBuffer) return;
    try {
      const src = this.ctx.createBufferSource();
      src.buffer = this.musicBuffer;
      src.loop = true;
      src.connect(this.musicGain);
      src.start();
      this.musicSource = src;
    } catch {
      /* ignore */
    }
  }

  private stopMusic(): void {
    if (!this.musicSource) return;
    try {
      this.musicSource.stop();
      this.musicSource.disconnect();
    } catch {
      /* ignore */
    }
    this.musicSource = null;
  }
}
