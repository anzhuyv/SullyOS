import React, { useState } from 'react';
import {
  loadCharacterImageConfig,
  saveCharacterImageConfig,
  loadCharacterImageAutoSettings,
  saveCharacterImageAutoSettings,
} from '../../features/character-image/config';
import {
  fetchCharacterImageModels,
} from '../../features/character-image/imageApi';
import type {
  CharacterImageConfig,
  ImageModel,
} from '../../features/character-image/types';

export default function CharacterImageSettings() {
  const [config, setConfig] = useState<CharacterImageConfig>(() => loadCharacterImageConfig());
  const [models, setModels] = useState<ImageModel[]>([]);
  const [autoSettings, setAutoSettings] = useState(() => loadCharacterImageAutoSettings());
  const [loadingModels, setLoadingModels] = useState(false);
  const [message, setMessage] = useState('');

  const update = (patch: Partial<CharacterImageConfig>) => {
    setConfig(current => ({ ...current, ...patch }));
    setMessage('');
  };

  const handleSave = () => {
    try {
      const saved = saveCharacterImageConfig(config);
      setConfig(saved);
      setMessage('角色生图配置已保存');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '保存失败');
    }
  };

  const handleRefreshModels = async () => {
    setLoadingModels(true);
    setMessage('');
    try {
      const result = await fetchCharacterImageModels(config);
      setModels(result);
      setMessage(result.length ? `已获取 ${result.length} 个模型` : '服务返回的模型列表为空');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '获取模型列表失败，也可以手动填写模型名称');
    } finally {
      setLoadingModels(false);
    }
  };

  const fieldClass = 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100';
  const labelClass = 'mb-1.5 block text-xs font-semibold text-slate-600';

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-violet-100 bg-violet-50/60 p-3.5">
        <div className="text-xs font-bold text-violet-700">独立图片生成 API</div>
        <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
          这里只负责角色图片生成，与主对话 API、识图 API 分开保存。当前适配 OpenAI 图片生成接口。
        </p>
      </div>

      <div>
        <label className={labelClass}>服务类型</label>
        <div className={`${fieldClass} bg-slate-50 text-slate-500`}>
          OpenAI Compatible（/images/generations）
        </div>
      </div>

      <div>
        <label className={labelClass}>Base URL</label>
        <input
          className={fieldClass}
          type="url"
          value={config.baseUrl}
          onChange={event => update({ baseUrl: event.target.value })}
          placeholder="https://example.com/v1"
          autoCapitalize="none"
          autoCorrect="off"
        />
        <p className="mt-1 text-[10px] text-slate-400">
          填写服务商提供的 API 根地址，不需要填写 /images/generations。
        </p>
      </div>

      <div>
        <label className={labelClass}>独立 API Key</label>
        <input
          className={fieldClass}
          type="password"
          value={config.apiKey}
          onChange={event => update({ apiKey: event.target.value })}
          placeholder="填写图片服务 API Key"
          autoCapitalize="none"
          autoCorrect="off"
        />
        <p className="mt-1 text-[10px] text-slate-400">
          不会读取或修改主对话 API Key。
        </p>
      </div>

      <div>
        <label className={labelClass}>图片模型</label>
        <div className="flex gap-2">
          <input
            className={`${fieldClass} min-w-0 flex-1`}
            list="character-image-model-options"
            value={config.model}
            onChange={event => update({ model: event.target.value })}
            placeholder="例如 gpt-image-2.5"
            autoCapitalize="none"
            autoCorrect="off"
          />
          <datalist id="character-image-model-options">
            {models.map(model => <option key={model.id} value={model.id}>{model.name}</option>)}
          </datalist>
          <button
            type="button"
            onClick={() => void handleRefreshModels()}
            disabled={loadingModels}
            className="shrink-0 rounded-xl border border-violet-200 bg-violet-50 px-3 text-xs font-semibold text-violet-700 disabled:opacity-50"
          >
            {loadingModels ? '获取中…' : '刷新'}
          </button>
        </div>
        <p className="mt-1 text-[10px] text-slate-400">
          如果服务商不支持模型列表接口，可以直接手动填写模型名称。
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelClass}>图片尺寸</label>
          <select
            className={fieldClass}
            value={config.size}
            onChange={event => update({ size: event.target.value })}
          >
            <option value="1024x1024">1024 × 1024</option>
            <option value="1536x1024">1536 × 1024</option>
            <option value="1024x1536">1024 × 1536</option>
          </select>
        </div>
        <div>
          <label className={labelClass}>超时时间</label>
          <select
            className={fieldClass}
            value={config.timeoutMs}
            onChange={event => update({ timeoutMs: Number(event.target.value) })}
          >
            <option value={60000}>60 秒</option>
            <option value={120000}>120 秒</option>
            <option value={180000}>180 秒</option>
            <option value={300000}>300 秒</option>
          </select>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 p-3.5 space-y-3">
        <div>
          <div className="text-xs font-bold text-slate-700">角色自动感知生图</div>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
            角色每次正常回复完成后，由当前角色的聊天模型结合对话情境判断是否值得生成图片。默认关闭。
          </p>
        </div>
        <label className="flex items-center justify-between gap-3 text-xs font-medium text-slate-700">
          启用自动感知
          <input type="checkbox" checked={autoSettings.autoEnabled}
            onChange={event => setAutoSettings(v => ({ ...v, autoEnabled: event.target.checked }))} />
        </label>
        <div className="grid grid-cols-3 gap-2">
          <label className="text-[11px] text-slate-500">
            触发概率（%）
            <input className={fieldClass} type="number" min="0" max="100"
              value={autoSettings.probability}
              onChange={event => setAutoSettings(v => ({ ...v, probability: Number(event.target.value) }))} />
          </label>
          <label className="text-[11px] text-slate-500">
            冷却（分钟）
            <input className={fieldClass} type="number" min="0" max="1440"
              value={autoSettings.cooldownMinutes}
              onChange={event => setAutoSettings(v => ({ ...v, cooldownMinutes: Number(event.target.value) }))} />
          </label>
          <label className="text-[11px] text-slate-500">
            每日上限
            <input className={fieldClass} type="number" min="0" max="20"
              value={autoSettings.dailyLimit}
              onChange={event => setAutoSettings(v => ({ ...v, dailyLimit: Number(event.target.value) }))} />
          </label>
        </div>
        <button type="button"
          onClick={() => {
            try {
              setAutoSettings(saveCharacterImageAutoSettings(autoSettings));
              setMessage('自动感知设置已保存');
            } catch (error) {
              setMessage(error instanceof Error ? error.message : '自动感知设置保存失败');
            }
          }}
          className="w-full rounded-xl border border-violet-200 bg-violet-50 py-2.5 text-xs font-semibold text-violet-700">
          保存自动感知设置
        </button>
      </div>

      {message && (
        <p role="status" className="rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600">
          {message}
        </p>
      )}

      <button
        type="button"
        onClick={handleSave}
        className="w-full rounded-xl bg-violet-600 py-3 text-xs font-bold text-white shadow-sm transition active:scale-[.98]"
      >
        保存角色生图配置
      </button>
    </div>
  );
}
