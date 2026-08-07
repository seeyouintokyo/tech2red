import type { CardStyle, ThemeId } from './types';

export const THEMES: Array<{ id: ThemeId; name: string; caption: string }> = [
  { id: 'tech', name: '科技蓝', caption: '光栅与数据感' },
  { id: 'minimal', name: '极简白', caption: '克制留白' },
  { id: 'memo', name: '备忘录', caption: '纸张与手写感' },
  { id: 'poster', name: '大字报', caption: '强烈排版' },
  { id: 'geek', name: '极客黑', caption: '终端与代码感' },
];

export const DEFAULT_STYLE: CardStyle = { fontFamily: 'system-ui, -apple-system, "PingFang SC", sans-serif', titleSize: 38, bodySize: 18, lineHeight: 1.75, background: '#edf4ff', text: '#12213d', accent: '#2563eb', backgroundImage: '', overlay: .18, watermark: '@ News to Card', showWatermark: true };
