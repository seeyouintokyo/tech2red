import type { FetchResult } from './api';

export function FetchSummary({ summary }: { summary: FetchResult }) {
  return (
    <aside className="fetch-summary" aria-live="polite">
      <strong>拉取完成</strong>
      <span>信源 {summary.sources} · 新增 {summary.added} · 跳过 {summary.skipped} · 失败 {summary.failed}</span>
      {summary.failures.map((failure) => <p key={failure.sourceId}><b>{failure.sourceName}</b>：{failure.message}</p>)}
    </aside>
  );
}
