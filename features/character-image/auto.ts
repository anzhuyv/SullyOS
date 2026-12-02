import { resolveDialogueApi } from '../../utils/characterApi';
import type { APIConfig, CharacterProfile, Message } from '../../types';

export interface CharacterImageDecision {
  shouldGenerate: boolean;
  imagePrompt: string;
  reason: string;
}

function extractText(value: any): string {
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) {
    return value.map(item => typeof item?.text === 'string' ? item.text : '').join('');
  }
  return '';
}

export async function evaluateCharacterImageNeed(
  globalApi: APIConfig,
  character: CharacterProfile,
  contextMessages: Message[],
    latestReply: string,
): Promise<CharacterImageDecision> {
  const api = resolveDialogueApi(globalApi, character);
  if (!api.baseUrl || !api.apiKey || !api.model) {
    throw new Error('当前角色的聊天 API 尚未配置完整');
  }

  // system 消息通常承载已整理的记忆、世界书和场景上下文。
  const systemContext = contextMessages
    .filter(message => message.role === 'system')
    .slice(-4)
    .map(message => String(message.content || '').slice(0, 1800))
    .filter(Boolean)
    .join('\n\n');

  const history = contextMessages
    .filter(message => message.role === 'user' || message.role === 'assistant')
    .slice(-14)
    .map(message => {
      const role = message.role === 'user' ? '用户' : character.name;
      const content = message.type === 'image' || message.type === 'emoji'
        ? '[图片消息]'
        : String(message.content || '').slice(0, 700);
      return `${role}：${content}`;
    })
    .join('\n');

  const systemPrompt = [
    '你是角色图片生成时机判断器。你不是聊天助手，不要回复用户。',
    '判断角色是否应该在刚刚结束的对话情境中，自然地生成一张自己的图片。',
    '只在出现值得视觉呈现的具体情境、用户明确希望看到画面，或角色自然适合分享自拍/现场画面时才判断为 true。',
    '普通闲聊、单纯情绪表达、没有明确视觉内容的对话应判断为 false。',
    '不要因为某个关键词出现就触发。必须结合上下文判断。',
    '如果判断为 true，imagePrompt 必须是一段可直接交给图片生成模型的完整画面描述，包含角色外貌一致性、服装、动作、表情、环境、构图和画风；不要包含解释或聊天文字。',
    '只输出 JSON：{"shouldGenerate":false,"imagePrompt":"","reason":""}',
  ].join('\n');

  const userPrompt = [
    `角色名称：${character.name}`,
    `角色简介：${character.description || ''}`,
    `角色设定：${character.systemPrompt || ''}`,
    `世界观：${character.worldview || ''}`,
    '角色上下文（可能包含相关记忆、世界书和当前场景信息）：',
    systemContext || '没有额外的系统上下文。',
    '最近的对话：',
    history,
    '本轮角色刚刚发出的最新回复：',
        latestReply || '（没有获取到本轮回复）',
        '请结合这条最新回复和前面的对话，判断本轮回复之后是否适合生成角色图片。',
  ].join('\n\n');

  const baseUrl = api.baseUrl.trim().replace(/\/+$/, '');
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  let url = '';
  let body: Record<string, unknown>;

  if (api.apiType === 'anthropic') {
    url = `${baseUrl}/messages`;
    headers['x-api-key'] = api.apiKey;
    headers['anthropic-version'] = '2023-06-01';
    body = {
      model: api.model,
      max_tokens: 500,
      temperature: 0.2,
      system: systemPrompt,
      messages: [{ role: 'user', content: userPrompt }],
    };
  } else {
    url = `${baseUrl}/chat/completions`;
    headers.Authorization = `Bearer ${api.apiKey}`;
    body = {
      model: api.model,
      max_tokens: 500,
      temperature: 0.2,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 45000);
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const raw = await response.text();
    let data: any;
    try { data = JSON.parse(raw); }
    catch { throw new Error(`自动感知返回格式无法识别（HTTP ${response.status}）`); }
    if (!response.ok) {
      throw new Error(data?.error?.message || data?.message || `自动感知请求失败：HTTP ${response.status}`);
    }

    const content = api.apiType === 'anthropic'
      ? extractText(data?.content)
      : extractText(data?.choices?.[0]?.message?.content);

    const jsonText = content.match(/\{[\s\S]*\}/)?.[0];
    if (!jsonText) throw new Error('自动感知没有返回有效判断结果');
    const result = JSON.parse(jsonText);

    return {
      shouldGenerate: result.shouldGenerate === true,
      imagePrompt: typeof result.imagePrompt === 'string' ? result.imagePrompt.trim() : '',
      reason: typeof result.reason === 'string' ? result.reason.slice(0, 200) : '',
    };
  } finally {
    clearTimeout(timer);
  }
}
