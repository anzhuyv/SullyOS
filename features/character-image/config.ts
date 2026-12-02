import type { CharacterImageConfig } from './types';

export const CHARACTER_IMAGE_CONFIG_KEY = 'os_character_image_config';

export const DEFAULT_CHARACTER_IMAGE_CONFIG: CharacterImageConfig = {
  provider: 'openai-compatible',
  baseUrl: '',
  apiKey: '',
  model: '',
  size: '1024x1024',
  timeoutMs: 120000,
};

export function normalizeCharacterImageConfig(
  value?: Partial<CharacterImageConfig> | null,
): CharacterImageConfig {
  return {
    ...DEFAULT_CHARACTER_IMAGE_CONFIG,
    ...(value || {}),
    provider: 'openai-compatible',
    baseUrl: typeof value?.baseUrl === 'string' ? value.baseUrl.trim() : '',
    apiKey: typeof value?.apiKey === 'string' ? value.apiKey : '',
    model: typeof value?.model === 'string' ? value.model.trim() : '',
    size: typeof value?.size === 'string' && value.size.trim()
      ? value.size.trim()
      : '1024x1024',
    timeoutMs: Number.isFinite(value?.timeoutMs)
      ? Math.min(300000, Math.max(10000, Number(value?.timeoutMs)))
      : 120000,
  };
}

export function loadCharacterImageConfig(): CharacterImageConfig {
  try {
    const raw = localStorage.getItem(CHARACTER_IMAGE_CONFIG_KEY);
    return normalizeCharacterImageConfig(raw ? JSON.parse(raw) : undefined);
  } catch {
    return { ...DEFAULT_CHARACTER_IMAGE_CONFIG };
  }
}

export function saveCharacterImageConfig(
  config: Partial<CharacterImageConfig>,
): CharacterImageConfig {
  const normalized = normalizeCharacterImageConfig(config);
  localStorage.setItem(CHARACTER_IMAGE_CONFIG_KEY, JSON.stringify(normalized));
  return normalized;
}


export const CHARACTER_IMAGE_AUTO_SETTINGS_KEY = 'os_character_image_auto_settings';

export const DEFAULT_CHARACTER_IMAGE_AUTO_SETTINGS = {
  autoEnabled: false,
  probability: 35,
  cooldownMinutes: 60,
  dailyLimit: 3,
};

export function loadCharacterImageAutoSettings() {
  try {
    const raw = localStorage.getItem(CHARACTER_IMAGE_AUTO_SETTINGS_KEY);
    const value = raw ? JSON.parse(raw) : {};
    return {
      autoEnabled: value.autoEnabled === true,
      probability: Math.min(100, Math.max(0, Number(value.probability ?? 35))),
      cooldownMinutes: Math.min(1440, Math.max(0, Number(value.cooldownMinutes ?? 60))),
      dailyLimit: Math.min(20, Math.max(0, Number(value.dailyLimit ?? 3))),
    };
  } catch {
    return { ...DEFAULT_CHARACTER_IMAGE_AUTO_SETTINGS };
  }
}

export function saveCharacterImageAutoSettings(value: {
  autoEnabled: boolean;
  probability: number;
  cooldownMinutes: number;
  dailyLimit: number;
}) {
  const normalized = {
    autoEnabled: value.autoEnabled === true,
    probability: Math.min(100, Math.max(0, Number(value.probability) || 0)),
    cooldownMinutes: Math.min(1440, Math.max(0, Number(value.cooldownMinutes) || 0)),
    dailyLimit: Math.min(20, Math.max(0, Number(value.dailyLimit) || 0)),
  };
  localStorage.setItem(CHARACTER_IMAGE_AUTO_SETTINGS_KEY, JSON.stringify(normalized));
  return normalized;
}
