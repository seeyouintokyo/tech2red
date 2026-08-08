import { FormEvent, useEffect, useState } from 'react';

interface AiConfigResponse { baseUrl: string; model: string; configured: boolean }

export function SettingsPage() {
  const [baseUrl, setBaseUrl] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [model, setModel] = useState('');
  const [configured, setConfigured] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void fetch('/api/settings/ai')
      .then(async (response) => {
        if (!response.ok) throw new Error('读取 AI 配置失败');
        return response.json() as Promise<AiConfigResponse>;
      })
      .then((config) => {
        setBaseUrl(config.baseUrl);
        setModel(config.model);
        setConfigured(config.configured);
      })
      .catch((cause) => setError(cause instanceof Error ? cause.message : '读取 AI 配置失败'));
  }, []);

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setMessage('');
    setError('');
    try {
      const response = await fetch('/api/settings/ai', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ baseUrl, apiKey, model }),
      });
      const result = await response.json() as { error?: { message?: string }; configured?: boolean };
      if (!response.ok) throw new Error(result.error?.message ?? '保存 AI 配置失败');
      setConfigured(Boolean(result.configured));
      setApiKey('');
      setMessage('AI 配置已保存。API Key 仅保存在当前服务进程内。');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : '保存 AI 配置失败');
    } finally {
      setSaving(false);
    }
  };

  return <section>
    <div className="page-heading"><div><p className="eyebrow">更多功能</p><h1>设置</h1><p>配置用于翻译和润色资讯的 OpenAI 兼容 LLM。</p></div></div>
    <div className="panel feature-disabled"><span className="feature-badge">更多功能开发中</span><h2>RSS / 内容设置</h2><p>原有设置逻辑已保留，RSSHub、关键词和其他高级选项将在后续版本开放。</p></div>
    <div className="panel ai-config-panel">
      <div className="ai-config-heading"><div><span className="feature-badge">AI 配置</span><h2>LLM 连接</h2></div><strong className={configured ? 'ai-status ready' : 'ai-status'}>{configured ? '已配置' : '未配置'}</strong></div>
      <p>支持 OpenAI 兼容接口。API Key 不会返回给浏览器；重启服务后请重新填写，生产环境建议使用服务端环境变量。</p>
      <form className="ai-config-form" onSubmit={save}>
        <label>Base URL<input value={baseUrl} onChange={(event) => setBaseUrl(event.target.value)} placeholder="https://api.openai.com/v1" required /></label>
        <label>API Key<input type="password" value={apiKey} onChange={(event) => setApiKey(event.target.value)} placeholder={configured ? '已配置，重新填写以更新' : '输入 API Key'} required /></label>
        <label>模型名称<input value={model} onChange={(event) => setModel(event.target.value)} placeholder="gpt-4o-mini" required /></label>
        <button className="button primary" type="submit" disabled={saving}>{saving ? '保存中…' : '保存 AI 配置'}</button>
      </form>
      {message && <p className="success" role="status">{message}</p>}
      {error && <p className="notice error" role="alert">{error}</p>}
    </div>
  </section>;
}
