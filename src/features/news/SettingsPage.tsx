import { useEffect, useState } from 'react';

interface AiStatus { mode: string; configured: boolean; model: string | null }

export function SettingsPage() {
  const [ai, setAi] = useState<AiStatus | null>(null);
  useEffect(() => { void fetch('/api/health').then((response) => response.json()).then((body) => setAi(body.ai)).catch(() => setAi(null)); }, []);
  return <section><div className="page-heading"><div><p className="eyebrow">更多功能</p><h1>设置</h1><p>RSS 与 AI 的高级配置暂时通过部署环境管理。</p></div></div><div className="panel feature-disabled"><span className="feature-badge">更多功能开发中</span><h2>RSS / 内容设置</h2><p>原有设置逻辑已保留，RSSHub、关键词和其他高级选项将在后续版本开放。</p></div><div className="panel ai-config-panel"><div className="ai-config-heading"><div><span className="feature-badge">AI 配置</span><h2>LLM 连接状态</h2></div><strong className={ai?.configured ? 'ai-status ready' : 'ai-status'}>{ai?.configured ? '已配置' : '未配置'}</strong></div><p>API Key 只允许放在服务端环境变量，不会保存到浏览器或数据库。</p><pre><code>{`LLM_BASE_URL=https://api.openai.com/v1\nLLM_API_KEY=你的密钥\nLLM_MODEL=你的模型`}</code></pre><p className="ai-runtime">当前模式：{ai?.mode ?? '读取中…'}{ai?.model ? ` · ${ai.model}` : ''}</p></div></section>;
}
