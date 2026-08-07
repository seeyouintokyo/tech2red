import type { NewsItem } from './api';

export function NewsItemCard({ item, busy, onCreateDraft, onRemove }: { item: NewsItem; busy: boolean; onCreateDraft(): void; onRemove(): void }) {
  return (
    <article className="news-card">
      <div className="news-meta"><span>{item.sourceName}</span>{item.pubDate && <time dateTime={item.pubDate}>{new Date(item.pubDate).toLocaleDateString('zh-CN')}</time>}</div>
      <h2>{item.title}</h2>
      <p>{item.summary || '该资讯未提供摘要。'}</p>
      <div className="card-actions">
        {item.link && <a href={item.link} target="_blank" rel="noreferrer">查看原文</a>}
        <button className="button secondary" onClick={onRemove}>移除</button>
        <button className="button primary" disabled={busy} onClick={onCreateDraft}>{busy ? '创建中…' : '做卡片'}</button>
      </div>
    </article>
  );
}
