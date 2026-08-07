// AINews 流程：editor 模型改写 → 微信推送 → 飞书归档
const { chatJson } = require('./llm');
const wechat = require('./wechat');
const feishu = require('./feishu');

async function runAinews(settings, item) {
  // 1) editor 模型生成结构化新闻（JSON 解析失败自动重试一次，见 llm.chatJson）
  const news = await chatJson(settings, 'editor', [
    {
      role: 'system',
      content: '你是资深 AI 资讯编辑。根据给定资讯的标题与内容，输出一条适合群聊推送的中文快讯。' +
        '只输出 JSON：{"news_title": "一行标题，精炼有信息量", "news_summary": "100 字以内概要"}，不要输出其他内容。'
    },
    {
      role: 'user',
      content: JSON.stringify({ title: item.title, description: (item.summary || '').slice(0, 2000) })
    }
  ], { temperature: 0.5 });
  const newsTitle = String(news.news_title || item.title);
  const newsSummary = String(news.news_summary || '');

  // 2) 微信推送（未配置网关时给出明确错误，不中断飞书归档之外的流程）
  const text = `${newsTitle}\n\n${newsSummary}\n\n#AINews`;
  let wechatResult = { sent: 0, failed: 0, details: [] };
  let wechatError = null;
  try {
    wechatResult = await wechat.pushText(settings, text);
  } catch (e) {
    wechatError = e.message;
  }

  // 3) 飞书归档：url 必须取自数据库 item.link，由代码拼接
  let feishuResult = null;
  let feishuError = null;
  try {
    feishuResult = await feishu.archiveNews(settings.feishu, {
      newsTitle, newsSummary, url: item.link || ''
    });
  } catch (e) {
    feishuError = e.message;
  }

  return {
    news_title: newsTitle,
    news_summary: newsSummary,
    wechat: { ...wechatResult, error: wechatError },
    feishu: feishuResult ? { ...feishuResult, error: null } : { error: feishuError }
  };
}

module.exports = { runAinews };
