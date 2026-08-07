// 翻译服务：拉取时对 translate=1 的信源条目翻译标题与摘要为中文，结果入库缓存
const { chatJson } = require('./llm');

async function translateItem(settings, item) {
  const result = await chatJson(settings, 'translate', [
    {
      role: 'system',
      content: '你是专业翻译。将用户给出的资讯标题与摘要翻译为简体中文，保持原意、简洁通顺。' +
        '只输出 JSON：{"title": "...", "summary": "..."}，不要输出其他内容。若原文已是中文则原样返回。'
    },
    {
      role: 'user',
      content: JSON.stringify({ title: item.title || '', summary: (item.summary || '').slice(0, 1500) })
    }
  ], { temperature: 0.3 });
  return {
    translated_title: String(result.title || item.title || ''),
    translated_summary: String(result.summary || '')
  };
}

module.exports = { translateItem };
