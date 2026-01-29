
export interface Note {
  note: string;
  time: string; // "0:0:0" format
  duration: string; // "8n", "4n", etc.
  velocity?: number;
}

export interface Track {
  instrument: 'lead' | 'bass' | 'drums' | 'pad';
  notes: Note[];
}

export interface Composition {
  name: string;
  bpm: number;
  key: string;
  genre: string;
  tracks: Track[];
}

export interface SavedComposition extends Composition {
  id: string;
  timestamp: number;
}

export interface MixerTrackSettings {
  volume: number; // decibels (-60 to 0)
  pan: number; // -1 (left) to 1 (right)
  muted: boolean;
  soloed: boolean;
  detune: number; // cents (-1200 to 1200)
}

export type MixerState = Record<number, MixerTrackSettings>;

export interface EffectsState {
  reverb: {
    enabled: boolean;
    wet: number; // 0 to 1
    decay: number; // 1 to 10
  };
  delay: {
    enabled: boolean;
    wet: number; // 0 to 1
    feedback: number; // 0 to 1
    delayTime: string; // e.g., "4n", "8n"
  };
}

export enum AppStatus {
  IDLE = 'IDLE',
  COMPOSING = 'COMPOSING',
  PLAYING = 'PLAYING',
  STOPPED = 'STOPPED',
  ERROR = 'ERROR'
}
