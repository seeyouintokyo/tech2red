// 飞书归档服务：tenant_access_token 缓存 + 知识库每日文档 + 追加块
// ==================== 适配说明 ====================
// 接口路径与块结构集中在下方常量处，若你的飞书租户/文档 API 版本不同，
// 请按 add_feishu_docs.md 等真实文档微调 API 与 BLOCK_TYPE。
// docx 块类型参考：2=text, 3=heading1, 4=heading2, 5=heading3, 15=quote
// ==================================================
const API = {
  base: 'https://open.feishu.cn/open-apis',
  token: '/auth/v3/tenant_access_token/internal',
  wikiNodes: (spaceId) => `/wiki/v2/spaces/${spaceId}/nodes`,
  docChildren: (docId) => `/docx/v1/documents/${docId}/blocks/${docId}/children`
};
const BLOCK_TYPE = { text: 2, heading3: 5, quote: 15 };

let tokenCache = { token: null, expireAt: 0 };

async function getTenantToken(feishu) {
  if (!feishu.appid || !feishu.secret) {
    throw new Error('飞书未配置：请在「系统配置」页填写 feishu.appid 与 feishu.secret');
  }
  const now = Date.now();
  if (tokenCache.token && now < tokenCache.expireAt - 60000) return tokenCache.token;
  const res = await fetch(API.base + API.token, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ app_id: feishu.appid, app_secret: feishu.secret }),
    signal: AbortSignal.timeout(15000)
  });
  const data = await res.json();
  if (data.code !== 0) throw new Error(`获取 tenant_access_token 失败：${data.msg || JSON.stringify(data)}`);
  tokenCache = { token: data.tenant_access_token, expireAt: now + (data.expire || 7200) * 1000 };
  return tokenCache.token;
}

async function apiCall(token, method, path, body) {
  const res = await fetch(API.base + path, {
    method,
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(15000)
  });
  const data = await res.json();
  if (data.code !== 0) throw new Error(`飞书 API 失败（${method} ${path}）：${data.msg || JSON.stringify(data)}`);
  return data.data;
}

// 在知识库 space_id 的 parent_node 下查找标题为 `YYYY-MM-DD AI 新闻` 的节点，不存在则创建 docx 节点
async function findOrCreateTodayDoc(feishu, token) {
  const today = new Date();
  const title = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')} AI 新闻`;
  const listPath = API.wikiNodes(feishu.space_id) +
    `?parent_node_token=${encodeURIComponent(feishu.parent_node_token)}&page_size=50`;
  const data = await apiCall(token, 'GET', listPath);
  const found = (data.items || []).find(n => n.title === title);
  if (found) return { nodeToken: found.node_token, docToken: found.obj_token, title, created: false };
  const created = await apiCall(token, 'POST', API.wikiNodes(feishu.space_id), {
    obj_type: 'docx',
    parent_node_token: feishu.parent_node_token,
    node_type: 'origin',
    title
  });
  return { nodeToken: created.node.node_token, docToken: created.node.obj_token, title, created: true };
}

function textBlock(type, key, content) {
  return { block_type: type, [key]: { elements: [{ text_run: { content } }] } };
}

// 向文档末尾追加：heading3(新闻标题) + quote(新闻概要) + text(- 资讯链接：url)
async function appendNews(token, docToken, { newsTitle, newsSummary, url }) {
  const blocks = [
    textBlock(BLOCK_TYPE.heading3, 'heading3', newsTitle),
    textBlock(BLOCK_TYPE.quote, 'quote', newsSummary),
    textBlock(BLOCK_TYPE.text, 'text', `- 资讯链接：${url}`)
  ];
  await apiCall(token, 'POST', API.docChildren(docToken), { children: blocks });
}

async function archiveNews(feishu, news) {
  const token = await getTenantToken(feishu);
  const doc = await findOrCreateTodayDoc(feishu, token);
  await appendNews(token, doc.docToken, news);
  return {
    doc_title: doc.title,
    created: doc.created,
    // 通用 docx 访问链接格式；如租户有自定义域名请按需调整
    doc_url: `https://feishu.cn/docx/${doc.docToken}`
  };
}

module.exports = { archiveNews, API, BLOCK_TYPE };
