
export type MemeTone = 'Savage' | 'Gen-Z' | 'Wholesome' | 'Bozo' | 'Academic' | 'Passive-Aggressive' | 'Chill';

export interface GeneratedComment {
  id: string;
  text: string;
  tone: MemeTone;
  timestamp: number;
}

export interface ToneConfig {
  id: MemeTone;
  label: string;
  emoji: string;
  description: string;
  color: string;
}
