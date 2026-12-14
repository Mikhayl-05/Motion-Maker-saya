export const BRAND_PALETTE = {
  deepIndigo: '#2D1B69',
  amethyst: '#4A2C8A',
  electricPlum: '#6B3FA0',
  luminousViolet: '#845CBC',
  lavenderMist: '#B99AE1',
  silkWhite: '#F5F0FC',
  obsidian: '#09070F',
} as const;

export const VIDEO_SPEC = {
  id: 'OijiStudioPromo',
  width: 1080,
  height: 1920,
  fps: 30,
  durationInSeconds: 20,
  durationInFrames: 600,
  outputPath: 'out/OijiStudio_Promo_9x16.mp4',
} as const;

export const SCENE_FRAMES = {
  intro: {from: 0, duration: 120}, // 0s - 4s
  brandReveal: {from: 120, duration: 120}, // 4s - 8s
  services: {from: 240, duration: 150}, // 8s - 13s
  brandStatement: {from: 390, duration: 120}, // 13s - 17s
  outro: {from: 510, duration: 90}, // 17s - 20s
} as const;

export interface AudioConfig {
  /**
   * Relative path inside /public (resolved with Remotion staticFile())
   * or an absolute local file path / data URI for custom local music.
   */
  localTrackPath: string;
  volume: number;
  fadeInFrames: number;
  fadeOutFrames: number;
}

export const DEFAULT_AUDIO_CONFIG: AudioConfig = {
  localTrackPath: 'audio/oijistudio_soundtrack.wav',
  volume: 0.92,
  fadeInFrames: 12,
  fadeOutFrames: 36,
};
