import type {
  CharacterImageConfig,
  GeneratedCharacterImage,
  ImageModel,
} from './types';
import { normalizeCharacterImageConfig } from './config';

function getBaseUrl(config: CharacterImageConfig): string {
  const baseUrl = config.baseUrl.trim().replace(/\/+$/, '');
  if (!/^https?:\/\//i.test(baseUrl)) {
    throw new Error('图片 API 地址必须以 http:// 或 https:// 开头');
  }
  return baseUrl;
}

async function requestJson(
  url: string,
  config: CharacterImageConfig,
  init: RequestInit,
): Promise<any> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), config.timeoutMs);

  try {
    const response = await fetch(url, {
      ...init,
      signal: controller.signal,
    });

    const text = await response.text();
    let data: any;

    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      throw new Error(`图片服务返回了无法识别的数据（HTTP ${response.status}）`);
    }

    if (!response.ok) {
      const message = data?.error?.message || data?.message || `HTTP ${response.status}`;
      throw new Error(`图片 API 请求失败：${String(message).slice(0, 500)}`);
    }

    return data;
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error('图片生成请求超时，请检查服务状态');
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

function authHeaders(config: CharacterImageConfig): HeadersInit {
  return {
    Authorization: `Bearer ${config.apiKey}`,
    'Content-Type': 'application/json',
  };
}

export async function fetchCharacterImageModels(
  input: Partial<CharacterImageConfig>,
): Promise<ImageModel[]> {
  const config = normalizeCharacterImageConfig(input);

  if (!config.baseUrl || !config.apiKey) {
    throw new Error('请先填写图片 API 地址和 API Key');
  }

  const data = await requestJson(
    `${getBaseUrl(config)}/models`,
    config,
    {
      method: 'GET',
      headers: { Authorization: `Bearer ${config.apiKey}` },
    },
  );

  if (!Array.isArray(data?.data)) {
    throw new Error('服务没有返回标准模型列表 data 数组');
  }

  return data.data
    .filter((item: any) => typeof item?.id === 'string' && item.id.trim())
    .map((item: any) => ({
      id: item.id,
      name: typeof item.name === 'string' ? item.name : item.id,
    }));
}

export async function generateCharacterImage(
  input: Partial<CharacterImageConfig>,
  prompt: string,
): Promise<GeneratedCharacterImage> {
  const config = normalizeCharacterImageConfig(input);

  if (!config.baseUrl || !config.apiKey || !config.model) {
    throw new Error('请先配置图片 API 地址、API Key 和模型');
  }

  if (!prompt.trim()) {
    throw new Error('图片提示词不能为空');
  }

  const data = await requestJson(
    `${getBaseUrl(config)}/images/generations`,
    config,
    {
      method: 'POST',
      headers: authHeaders(config),
      body: JSON.stringify({
        model: config.model,
        prompt: prompt.trim(),
        size: config.size,
        n: 1,
      }),
    },
  );

  const item = data?.data?.[0];

  if (typeof item?.url === 'string' && item.url.trim()) {
    return {
      url: item.url,
      mimeType: 'image/png',
    };
  }

  if (typeof item?.b64_json === 'string' && item.b64_json.trim()) {
    return {
      dataUrl: `data:image/png;base64,${item.b64_json}`,
      mimeType: 'image/png',
    };
  }

  throw new Error('图片 API 没有返回可用的图片 URL 或 Base64 数据');
}
