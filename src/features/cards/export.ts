import html2canvas from 'html2canvas';
import JSZip from 'jszip';
import { exportFileName } from './pagination';

async function waitForAssets(node: HTMLElement) {
  await document.fonts.ready;
  const urls = Array.from(node.querySelectorAll<HTMLElement>('*')).map((element) => getComputedStyle(element).backgroundImage.match(/url\(["']?(.*?)["']?\)/)?.[1]).filter((url): url is string => Boolean(url));
  await Promise.all(urls.map((url) => new Promise<void>((resolve) => { const image = new Image(); image.onload = image.onerror = () => resolve(); image.src = url; })));
}

export function assertCanvasDimensions(canvas: Pick<HTMLCanvasElement, 'width' | 'height'>) { if (canvas.width !== 900 || canvas.height !== 1200) throw new Error('导出尺寸异常，请重试'); }
export const dataUrlPayload = (dataUrl: string) => { const index = dataUrl.indexOf(','); if (index < 0 || !dataUrl.slice(index + 1)) throw new Error('PNG 数据格式异常'); return dataUrl.slice(index + 1); };
export const buildDataUrl = (mime: string, base64: string) => `data:${mime};base64,${base64}`;

async function captureCard(node: HTMLElement) {
  const card = node.querySelector<HTMLElement>('.card-canvas') ?? node;
  const host = document.createElement('div'); host.className = 'export-host';
  const clone = card.cloneNode(true) as HTMLElement; host.appendChild(clone); document.body.appendChild(host);
  try { await waitForAssets(clone); const canvas = await html2canvas(clone, { width: 450, height: 600, scale: 2, useCORS: true, backgroundColor: null, logging: false }); assertCanvasDimensions(canvas); return canvas; } finally { host.remove(); }
}

function downloadUrl(url: string, name: string) { const anchor = document.createElement('a'); anchor.href = url; anchor.download = name; document.body.appendChild(anchor); anchor.click(); anchor.remove(); }
export async function downloadCard(node: HTMLElement, index: number) { const canvas = await captureCard(node); downloadUrl(canvas.toDataURL('image/png'), exportFileName(index)); }
export async function downloadAll(nodes: HTMLElement[]) { const zip = new JSZip(); for (let index = 0; index < nodes.length; index++) { const canvas = await captureCard(nodes[index]); zip.file(exportFileName(index), dataUrlPayload(canvas.toDataURL('image/png')), { base64: true }); } const blob = await zip.generateAsync({ type: 'blob' }); if (!blob.size) throw new Error('ZIP 生成失败'); const url = URL.createObjectURL(blob); try { downloadUrl(url, 'news-to-card.zip'); } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); } }
