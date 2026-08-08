import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createDraft, fetchNews, listItems, removeItem, type FetchResult, type NewsItem } from './api';
import { FetchSummary } from './FetchSummary';
import { NewsItemCard } from './NewsItemCard';

export function NewsPage() {
  const [items, setItems] = useState<NewsItem[]>([]);
  const [summary, setSummary] = useState<FetchResult | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);
  const navigate = useNavigate();
  const load = useCallback(async () => { try { setItems(await listItems()); setError(''); } catch (cause) { setError(cause instanceof Error ? cause.message : '加载失败'); } finally { setLoading(false); } }, []);
  useEffect(() => { void load(); }, [load]);
  const handleFetch = async () => { try { setLoading(true); setSummary(await fetchNews()); await load(); } catch (cause) { setError(cause instanceof Error ? cause.message : '拉取失败'); setLoading(false); } };
  const handleDraft = async (id: number) => { try { setBusyId(id); const draft = await createDraft(id); navigate(`/cards/${draft.id}`); } catch (cause) { setError(cause instanceof Error ? cause.message : '草稿创建失败'); setBusyId(null); } };
  const handleRemove = async (id: number) => { await removeItem(id); setItems((current) => current.filter((item) => item.id !== id)); };
  return (
    <section>
      <div className="page-heading"><div><p className="eyebrow">RSS / RSSHub</p><h1>资讯</h1><p>聚合值得阅读的内容，一键进入卡片编辑器。</p></div><button className="button primary" disabled={loading} onClick={handleFetch}>{loading ? '处理中…' : '立即拉取'}</button></div>
      {error && <p className="notice error" role="alert">{error}</p>}
      {summary && <FetchSummary summary={summary} />}
      {!loading && items.length === 0 && <div className="empty">暂无资讯。请先在“信源”页启用预置源或添加信源，再执行拉取。</div>}
      <div className="news-grid">{items.map((item) => <NewsItemCard key={item.id} item={item} busy={busyId === item.id} onCreateDraft={() => void handleDraft(item.id)} onRemove={() => void handleRemove(item.id)} />)}</div>
    </section>
  );
}
