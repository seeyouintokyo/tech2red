// 通用 LLM 调用（OpenAI 兼容 chat/completions 协议）
// 支持 通用配置 + translate/editor/creator 三用途 model 覆盖
function resolveModel(settings, purpose) {
  const ov = settings.llm && settings.llm.overrides && settings.llm.overrides[purpose];
  const model = (ov && ov.model) || (settings.llm && settings.llm.model);
  return model || '';
}

function endpoint(baseUrl) {
  const b = String(baseUrl || '').replace(/\/+$/, '');
  if (b.endsWith('/chat/completions')) return b;
  if (b.endsWith('/v1')) return b + '/chat/completions';
  return b + '/v1/chat/completions';
}

// messages: [{role, content}]；json=true 时要求模型输出 JSON（并做解析 + 失败重试一次由调用方决定）
async function chat(settings, purpose, messages, opts = {}) {
  const { base_url, api_key } = settings.llm || {};
  if (!base_url || !api_key) {
    throw new Error(`LLM 未配置：请先在「系统配置」页填写 llm.base_url 与 llm.api_key（当前用途：${purpose}）`);
  }
  const model = resolveModel(settings, purpose);
  if (!model) {
    throw new Error(`LLM 模型未配置：请填写 llm.model 或 llm.overrides.${purpose}.model`);
  }
  const body = { model, messages, temperature: opts.temperature ?? 0.7 };
  if (opts.json) body.response_format = { type: 'json_object' };

  const res = await fetch(endpoint(base_url), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${api_key}`
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(opts.timeoutMs || 60000)
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`LLM 请求失败（HTTP ${res.status}）：${text.slice(0, 300)}`);
  }
  const data = await res.json();
  const content = data.choices && data.choices[0] && data.choices[0].message
    ? data.choices[0].message.content : '';
  return content;
}

// 从模型输出中稳健解析 JSON（容忍 ```json 代码块包裹）
function parseJson(content) {
  let s = String(content || '').trim();
  const fence = s.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fence) s = fence[1].trim();
  const start = s.indexOf('{');
  const end = s.lastIndexOf('}');
  if (start === -1 || end === -1) throw new Error('模型输出中未找到 JSON 对象');
  return JSON.parse(s.slice(start, end + 1));
}

// JSON 结构化输出调用，解析失败自动重试一次
async function chatJson(settings, purpose, messages, opts = {}) {
  let lastErr;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const content = await chat(settings, purpose, messages, { ...opts, json: true });
      return parseJson(content);
    } catch (e) {
      lastErr = e;
    }
  }
  throw new Error(`LLM JSON 输出解析失败（已重试一次）：${lastErr.message}`);
}

module.exports = { chat, chatJson, parseJson, resolveModel };
