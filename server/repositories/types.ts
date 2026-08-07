export type SourceType = 'rss' | 'rsshub';

export interface Source {
  id: number;
  name: string;
  type: SourceType;
  source: string;
  enabled: boolean;
  pullLimit: number;
  createdAt: string;
}

export type CreateSourceInput = Omit<Source, 'id' | 'createdAt'>;

export interface NewsItemInput {
  sourceId: number;
  guid: string;
  title: string;
  summary: string;
  link: string;
  pubDate: string | null;
}

export interface NewsItem extends NewsItemInput {
  id: number;
  sourceName: string;
  createdAt: string;
}

export interface ArticleBlock { type: 'paragraph' | 'heading' | 'quote'; text: string }
export interface DraftArticle { title: string; subtitle: string; blocks: ArticleBlock[] }

export interface CardDraftInput {
  article: DraftArticle;
  sourceName: string;
  sourceUrl: string;
  theme: string;
  style: Record<string, unknown>;
}

export interface CardDraft extends CardDraftInput {
  id: string;
  createdAt: string;
  updatedAt: string;
}

export interface RssSettings {
  rssHubBaseUrl: string;
  blockedKeywords: string[];
}

export interface Repository {
  listSources(): Promise<Source[]>;
  getSource(id: number): Promise<Source | null>;
  createSource(input: CreateSourceInput): Promise<Source>;
  updateSource(id: number, input: CreateSourceInput): Promise<Source | null>;
  deleteSource(id: number): Promise<boolean>;
  listItems(): Promise<NewsItem[]>;
  getItem(id: number): Promise<NewsItem | null>;
  removeItem(id: number): Promise<boolean>;
  upsertItems(items: NewsItemInput[]): Promise<{ added: number; skipped: number }>;
  createDraft(input: CardDraftInput): Promise<CardDraft>;
  getDraft(id: string): Promise<CardDraft | null>;
  getRssSettings(): Promise<RssSettings>;
  saveRssSettings(settings: RssSettings): Promise<RssSettings>;
  close(): Promise<void>;
}
