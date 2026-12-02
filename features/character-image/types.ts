export interface CharacterImageConfig {
  provider: 'openai-compatible';
  baseUrl: string;
  apiKey: string;
  model: string;
  size: string;
  timeoutMs: number;
}

export interface GeneratedCharacterImage {
  url?: string;
  dataUrl?: string;
  mimeType: string;
}

export interface ImageModel {
  id: string;
  name: string;
}


export interface CharacterImageAutoSettings {
  autoEnabled: boolean;
  probability: number;
  cooldownMinutes: number;
  dailyLimit: number;
}

export interface CharacterImageAutoState {
  lastGeneratedAt: number;
  dailyDate: string;
  dailyCount: number;
}
