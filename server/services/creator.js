// 创作服务：creator 模型生成封面与正文六个字段
const { chatJson } = require('./llm');

// 输入为「非图片文本」：item 标题/描述/链接 + 用户补充信息；图片数量仅作上下文提示
async function createContent(settings, { item, extraInfo, imageCount }) {
  const result = await chatJson(settings, 'creator', [
    {
      role: 'system',
      content:
        '你是小红书爆款内容创作者。根据素材创作一篇笔记，只输出 JSON，字段如下：\n' +
        '{"cover_word": "封面角标短词(2-6字)", "cover_title": "封面大标题(≤15字)", ' +
        '"cover_description": "封面副标题(≤20字)", "cover_emoji": "1个契合主题的emoji", ' +
        '"title": "笔记标题(≤20字)", "content": "笔记正文(300字以内, 口语化, 适当emoji与分段)"}\n' +
        '严格遵守字数限制，不要输出其他内容。'
    },
    {
      role: 'user',
      content: JSON.stringify({
        素材标题: item ? item.title : '',
        素材内容: item ? (item.summary || '').slice(0, 2000) : '',
        素材链接: item ? item.link : '',
        补充信息: extraInfo || '',
        配图数量: imageCount || 0
      })
    }
  ], { temperature: 0.8 });
  return {
    cover_word: String(result.cover_word || ''),
    cover_title: String(result.cover_title || '').slice(0, 15),
    cover_description: String(result.cover_description || '').slice(0, 20),
    cover_emoji: String(result.cover_emoji || ''),
    title: String(result.title || '').slice(0, 20),
    content: String(result.content || '')
  };
}

module.exports = { createContent };
