import type { CreateSourceInput } from './types';

// 首次启动预置：默认停用，用户确认后再启用，避免首次拉取产生大量外部请求。
export const DEFAULT_SOURCES: CreateSourceInput[] = [
  { name: '少数派', type: 'rss', source: 'https://sspai.com/feed', enabled: false, pullLimit: 20 },
  { name: 'TW93 潮流周刊', type: 'rss', source: 'https://weekly.tw93.fun/rss.xml', enabled: false, pullLimit: 20 },
  { name: 'HelloGitHub', type: 'rss', source: 'http://hellogithub.com/rss', enabled: false, pullLimit: 20 },
  { name: '阮一峰的网络日志', type: 'rss', source: 'https://www.ruanyifeng.com/blog/atom.xml', enabled: false, pullLimit: 20 },
  { name: '美团技术团队', type: 'rss', source: 'https://tech.meituan.com/feed', enabled: false, pullLimit: 20 },
  { name: 'V2EX', type: 'rss', source: 'https://www.v2ex.com/index.xml', enabled: false, pullLimit: 20 },
  { name: '极客公园', type: 'rss', source: 'http://www.geekpark.net/rss', enabled: false, pullLimit: 20 },
  { name: 'GitHub Trending（周榜）', type: 'rsshub', source: '/github/trending/weekly/any', enabled: false, pullLimit: 20 },
  { name: '知乎热榜', type: 'rsshub', source: '/zhihu/hotlist', enabled: false, pullLimit: 20 },
  { name: '掘金前端', type: 'rsshub', source: '/juejin/category/frontend', enabled: false, pullLimit: 20 },
];
