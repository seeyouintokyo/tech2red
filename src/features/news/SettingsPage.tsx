import { type FormEvent, useEffect, useState } from 'react';
import { getRssSettings, saveRssSettings } from './api';

export function SettingsPage() {
  const [url, setUrl] = useState('');
  const [keywords, setKeywords] = useState('');
  const [message, setMessage] = useState('');
  useEffect(() => { void getRssSettings().then((settings) => { setUrl(settings.rssHubBaseUrl); setKeywords(settings.blockedKeywords.join('\n')); }); }, []);
  const submit = async (event: FormEvent) => { event.preventDefault(); await saveRssSettings({ rssHubBaseUrl: url.trim(), blockedKeywords: keywords.split('\n').map((value) => value.trim()).filter(Boolean) }); setMessage('设置已保存'); };
  return <section><div className="page-heading"><div><p className="eyebrow">RSS</p><h1>设置</h1></div></div><form className="panel settings-form" onSubmit={submit}><label>RSSHub 地址<input type="url" required value={url} onChange={(e) => setUrl(e.target.value)} /></label><label>屏蔽关键词<textarea rows={7} value={keywords} onChange={(e) => setKeywords(e.target.value)} placeholder="每行一个关键词" /></label><button className="button primary">保存设置</button>{message && <p className="success" role="status">{message}</p>}</form></section>;
}
