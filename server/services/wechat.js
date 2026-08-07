// 微信推送服务
// ==================== 适配说明 ====================
// 不同微信网关（如 post_By_Wechat_API 等自建网关）的接口字段名可能不同。
// 所有请求字段名集中在下方 PAYLOAD_FIELDS 常量处，请按你的网关 API 文档调整：
//   - 私聊 payload: { [F.wxid]: wxid, [F.content]: text }
//   - 群聊 payload: { [F.roomName]: roomName, [F.content]: text }
// 若网关要求额外字段（如 type / msgtype），在 buildPayload 中补充即可。
// =================================================
const PAYLOAD_FIELDS = {
  wxid: 'wxid',
  roomName: 'roomName',
  content: 'content'
};

function buildPayload(target) {
  const body = {};
  if (target.wxid) body[PAYLOAD_FIELDS.wxid] = target.wxid;
  if (target.roomName) body[PAYLOAD_FIELDS.roomName] = target.roomName;
  body[PAYLOAD_FIELDS.content] = target.content;
  return body;
}

async function sendOne(gatewayUrl, target) {
  const res = await fetch(gatewayUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(buildPayload(target)),
    signal: AbortSignal.timeout(15000)
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`HTTP ${res.status}: ${text.slice(0, 200)}`);
  }
  return true;
}

// 按 dm/room 总开关与启用列表逐个发送文本，返回 { sent, failed, details }
async function pushText(settings, text) {
  const wc = settings.wechat || {};
  if (!wc.gateway_url) {
    throw new Error('微信网关未配置：请在「系统配置」页填写 wechat.gateway_url');
  }
  const targets = [];
  if (wc.dm_enabled) {
    for (const d of wc.dm || []) if (d.enabled && d.wxid) targets.push({ wxid: d.wxid, content: text });
  }
  if (wc.room_enabled) {
    for (const r of wc.room || []) if (r.enabled && r.roomName) targets.push({ roomName: r.roomName, content: text });
  }
  if (targets.length === 0) {
    return { sent: 0, failed: 0, details: ['无启用的发送目标（检查 dm_enabled/room_enabled 与列表开关）'] };
  }
  let sent = 0, failed = 0;
  const details = [];
  for (const t of targets) {
    const label = t.wxid ? `私聊 ${t.wxid}` : `群 ${t.roomName}`;
    try {
      await sendOne(wc.gateway_url, t);
      sent++;
      details.push(`${label}：成功`);
    } catch (e) {
      failed++;
      details.push(`${label}：失败（${e.message}）`);
    }
  }
  return { sent, failed, details };
}

module.exports = { pushText, PAYLOAD_FIELDS };
