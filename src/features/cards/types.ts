export type BlockType = 'heading' | 'paragraph' | 'list';
export interface ArticleBlock { id: string; type: BlockType; text: string }
export interface Article { title: string; subtitle: string; blocks: ArticleBlock[] }
export type ThemeId = 'tech' | 'minimal' | 'memo' | 'poster' | 'geek';
export interface CardStyle { fontFamily: string; titleSize: number; bodySize: number; lineHeight: number; background: string; text: string; accent: string; backgroundImage: string; overlay: number; watermark: string; showWatermark: boolean }
export interface ApiDraft { id: string; article: { title: string; subtitle: string; blocks: Array<{ type: string; text: string }> }; sourceName: string; sourceUrl: string; theme: string; style: Partial<CardStyle>; createdAt: string; updatedAt: string }
export interface EditorState { source: string; article: Article; sourceName: string; sourceUrl: string; theme: ThemeId; style: CardStyle }
