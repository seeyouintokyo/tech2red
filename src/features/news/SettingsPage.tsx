import { type FormEvent, useEffect, useState } from 'react';
import { getRssSettings, saveRssSettings } from './api';

export function SettingsPage() {
  const [url, setUrl] = useState('');
  const [keywords, setKeywords] = useState('');
  const [message, setMessage] = useState('');
  // 原设置逻辑保留，但当前页面按产品要求暂时禁用。
  const submit = async (event: FormEvent) => { event.preventDefault(); await saveRssSettings({ rssHubBaseUrl: url.trim(), blockedKeywords: keywords.split('\n').map((value) => value.trim()).filter(Boolean) }); setMessage('设置已保存'); };
  return <section><div className="page-heading"><div><p className="eyebrow">更多功能</p><h1>开发中</h1><p>系统设置暂时关闭，RSS 与 AI 配置将通过部署环境管理。</p></div></div><div className="panel feature-disabled"><span className="feature-badge">更多功能开发中</span><h2>设置中心</h2><p>该功能暂不开放。原有设置逻辑已保留，后续将支持 RSSHub、关键词和 AI 配置的可视化管理。</p></div></section>;
}
