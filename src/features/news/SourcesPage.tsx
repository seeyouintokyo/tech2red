import { type FormEvent, useEffect, useState } from 'react';
import { createSource, deleteSource, listSources, updateSource, type Source, type SourceInput } from './api';

const empty: SourceInput = { name: '', type: 'rss', source: '', enabled: true, pullLimit: 20 };

export function SourcesPage() {
  const [sources, setSources] = useState<Source[]>([]);
  const [form, setForm] = useState<SourceInput>(empty);
  const [editing, setEditing] = useState<number | null>(null);
  const [error, setError] = useState('');
  const load = async () => setSources(await listSources());
  useEffect(() => { void load().catch((cause) => setError(cause.message)); }, []);
  const submit = async (event: FormEvent) => { event.preventDefault(); try { if (editing) await updateSource(editing, form); else await createSource(form); setForm(empty); setEditing(null); await load(); } catch (cause) { setError(cause instanceof Error ? cause.message : '保存失败'); } };
  return (
    <section><div className="page-heading"><div><p className="eyebrow">管理</p><h1>信源</h1><p>支持标准 RSS URL 和 RSSHub 路由。</p></div></div>
      {error && <p className="notice error">{error}</p>}
      <form className="panel source-form" onSubmit={submit}>
        <label>名称<input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
        <label>类型<select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as Source['type'] })}><option value="rss">RSS</option><option value="rsshub">RSSHub</option></select></label>
        <label className="wide">{form.type === 'rss' ? 'RSS URL' : 'RSSHub 路由'}<input required placeholder={form.type === 'rss' ? 'https://example.com/feed.xml' : '/github/trending/daily'} value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} /></label>
        <label>拉取数量<input type="number" min="1" max="100" value={form.pullLimit} onChange={(e) => setForm({ ...form, pullLimit: Number(e.target.value) })} /></label>
        <label className="checkbox"><input type="checkbox" checked={form.enabled} onChange={(e) => setForm({ ...form, enabled: e.target.checked })} />启用</label>
        <button className="button primary" type="submit">{editing ? '保存修改' : '添加信源'}</button>
      </form>
      <div className="source-list">{sources.map((source) => <article className="panel source-row" key={source.id}><div><strong>{source.name}</strong><small>{source.type.toUpperCase()} · {source.enabled ? '已启用' : '已停用'} · 每次 {source.pullLimit} 条</small><code>{source.source}</code></div><div className="card-actions"><button className="button secondary" onClick={() => { setEditing(source.id); setForm({ name: source.name, type: source.type, source: source.source, enabled: source.enabled, pullLimit: source.pullLimit }); }}>编辑</button><button className="button secondary" onClick={() => void deleteSource(source.id).then(load)}>删除</button></div></article>)}</div>
    </section>
  );
}
