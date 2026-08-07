import type { CSSProperties } from 'react';
import type { Article, ArticleBlock, CardStyle, ThemeId } from './types';

export function BlockList({ blocks }: { blocks: ArticleBlock[] }) { return <div className="card-copy">{blocks.map((item) => item.type === 'heading' ? <h3 key={item.id}>{item.text}</h3> : item.type === 'list' ? <div className="card-list" key={item.id}><span>✦</span><p>{item.text}</p></div> : <p key={item.id}>{item.text}</p>)}</div>; }

export function Card({ article, blocks = [], theme, style, index, total }: { article: Article; blocks?: ArticleBlock[]; theme: ThemeId; style: CardStyle; index: number; total: number }) {
  const variables = { '--card-bg': style.background, '--card-text': style.text, '--card-accent': style.accent, '--title-size': `${style.titleSize}px`, '--body-size': `${style.bodySize}px`, '--body-leading': style.lineHeight, '--card-font': style.fontFamily, '--overlay': style.overlay, backgroundImage: style.backgroundImage ? `url(${style.backgroundImage})` : undefined } as CSSProperties;
  return <article className={`card-canvas theme-${theme} ${index === 0 ? 'is-cover' : 'is-content'}`} style={variables}>
    <div className="card-image-overlay" /><div className="theme-grid" />
    {index === 0 ? <div className="cover-inner"><div className="cover-kicker"><span /> NEWS TO CARD</div><h2>{article.title}</h2><p>{article.subtitle}</p><div className="cover-mark">N</div></div> : <div className="content-inner"><header><span>READING NOTES</span><strong>{String(index).padStart(2, '0')}</strong></header><div className="card-body"><BlockList blocks={blocks} /></div></div>}
    <footer className="card-footer"><span>{style.showWatermark ? style.watermark : ''}</span><span>{String(index + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}</span></footer>
  </article>;
}
