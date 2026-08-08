import type { CardDraft } from '../../repositories/types';
import { getAiConfig } from './config';

export interface PolishedDraft {
  cardTitle: string;
  cardSubtitle: string;
  noteTitle: string;
  summary: string;
  body: string;
  tags: string[];
  sourceNote: string;
}

function inputText(draft: CardDraft) {
  return draft.article.blocks.map((block) => block.text).join('\n\n').trim();
}

function limit(value: string, length: number) { return value.trim().slice(0, length); }

function mockPolish(draft: CardDraft): PolishedDraft {
  const source = inputText(draft) || draft.article.title;
  const title = limit(draft.article.title, 36);
  const summary = limit(`这条资讯介绍了「${title}」。${source}`, 140);
  return { cardTitle: title, cardSubtitle: limit(draft.sourceName || '资讯摘要', 24), noteTitle: limit(`${title}：值得关注的变化`, 45), summary, body: `${summary}\n\n适合关注 AI、开发工具和效率提升的读者。`, tags: ['AI', '资讯'], sourceNote: `来源：${draft.sourceName}` };
}

function endpoint(baseUrl: string) { const base = baseUrl.replace(/\/+$/, ''); return base.endsWith('/chat/completions') ? base : `${base.endsWith('/v1') ? base : `${base}/v1`}/chat/completions`; }

export async function polishDraft(draft: CardDraft, style = '专业简洁'): Promise<PolishedDraft> {
  if (process.env.AI_MODE === 'mock') return mockPolish(draft);
  const config = getAiConfig();
  const baseUrl = config.baseUrl;
  const apiKey = config.apiKey;
  const model = config.model;
  if (!baseUrl || !apiKey || !model) throw new Error('AI 未配置：请设置 LLM_BASE_URL、LLM_API_KEY 和 LLM_MODEL');
  const response = await fetch(endpoint(baseUrl), { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${apiKey}` }, body: JSON.stringify({ model, temperature: .5, response_format: { type: 'json_object' }, messages: [{ role: 'system', content: '你是严谨的中文内容编辑。根据资讯标题和摘要生成小红书草稿。不得编造事实，必须保留来源。只输出 JSON，字段为 cardTitle、cardSubtitle、noteTitle、summary、body、tags、sourceNote。cardTitle 不超过 36 字符，cardSubtitle 不超过 24 字符，noteTitle 不超过 45 字符，summary 不超过 140 字。' }, { role: 'user', content: JSON.stringify({ title: draft.article.title, subtitle: draft.article.subtitle, summary: inputText(draft), source: draft.sourceName, sourceUrl: draft.sourceUrl, style }) }] }), signal: AbortSignal.timeout(60_000) });
  if (!response.ok) throw new Error(`AI 请求失败：HTTP ${response.status}`);
  const payload = await response.json() as { choices?: Array<{ message?: { content?: string } }> };
  const content = payload.choices?.[0]?.message?.content ?? '';
  const parsed = JSON.parse(content.replace(/^```json\s*/, '').replace(/\s*```$/, '')) as Partial<PolishedDraft>;
  return { cardTitle: limit(String(parsed.cardTitle || draft.article.title), 36), cardSubtitle: limit(String(parsed.cardSubtitle || draft.article.subtitle), 24), noteTitle: limit(String(parsed.noteTitle || draft.article.title), 45), summary: limit(String(parsed.summary || inputText(draft)), 140), body: String(parsed.body || parsed.summary || inputText(draft)), tags: Array.isArray(parsed.tags) ? parsed.tags.map(String).slice(0, 5) : [], sourceNote: String(parsed.sourceNote || `来源：${draft.sourceName}`) };
}
