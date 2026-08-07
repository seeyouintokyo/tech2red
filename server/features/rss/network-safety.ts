import { isIP } from 'node:net';
import { lookup } from 'node:dns/promises';

function isPrivateIp(address: string): boolean {
  if (address === '::1' || address === '::' || address.toLowerCase().startsWith('fe80:') || address.toLowerCase().startsWith('fc') || address.toLowerCase().startsWith('fd')) return true;
  const normalized = address.startsWith('::ffff:') ? address.slice(7) : address;
  if (isIP(normalized) !== 4) return false;
  const [a = 0, b = 0] = normalized.split('.').map(Number);
  return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224;
}

export async function assertPublicHttpUrl(value: string): Promise<URL> {
  let url: URL;
  try { url = new URL(value); } catch { throw new Error('请输入有效的信源 URL'); }
  if (!['http:', 'https:'].includes(url.protocol)) throw new Error('信源 URL 仅支持 HTTP/HTTPS');
  if (url.username || url.password) throw new Error('信源 URL 不能包含认证信息');
  if (isIP(url.hostname) && isPrivateIp(url.hostname)) throw new Error('禁止访问内网地址');
  const addresses = await lookup(url.hostname, { all: true });
  if (!addresses.length || addresses.some(({ address }) => isPrivateIp(address))) throw new Error('禁止访问内网地址');
  return url;
}
