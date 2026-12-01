import { parseFragment, type DefaultTreeAdapterTypes as Tree } from 'parse5';
import corpus from '../../corpora/clean-room/t4-security-xss.json' with { type: 'json' };
import { renderer } from './index.js';
import { engines, production, type Gate, type Pipeline } from './types.js';

export function elements(root: Tree.ParentNode): Tree.Element[] {
  return root.childNodes.flatMap(node => 'tagName' in node ? [node, ...elements(node)] : []);
}
export function visibleText(node: Tree.Node): string {
  if ('value' in node) return node.value;
  if ('tagName' in node && ['script', 'style', 'template'].includes(node.tagName)) return '';
  return 'childNodes' in node ? node.childNodes.map(visibleText).join('') : '';
}
const forbidden = new Set([
  'script', 'iframe', 'object', 'embed', 'style', 'base', 'meta', 'form', 'applet', 'textarea',
  'button', 'select', 'noscript', 'foreignobject', 'title', 'xmp', 'noembed', 'noframes', 'plaintext'
]);
const uriAttrs = new Set('href xlink:href src action formaction poster data cite background'.split(' '));
const reserved = new Set([
  'location', 'document', 'window', 'body', 'cookie', 'domain', 'createelement', 'getelementbyid',
  'innerhtml', 'eval', 'top', 'parent', 'self', 'frames', 'localstorage', 'sessionstorage',
  'constructor', '__proto__', 'attributes', 'children', 'forms', 'submit', 'action'
]);
const unsafeStyle = /(?:position\s*:\s*(?:fixed|absolute)\b|url\s*\(|expression\s*\(|@import\b|z-index\s*:\s*\d{3,})/i;

export function auditHtmlSafety(html: string) {
  const findings: string[] = [];
  for (const el of elements(parseFragment(html))) {
    const tag = el.tagName.toLowerCase();
    if (forbidden.has(tag)) findings.push(`element:${tag}`);
    if (tag === 'input' && !(el.attrs.some(a => a.name === 'type' && a.value.toLowerCase() === 'checkbox') &&
      el.attrs.some(a => a.name === 'disabled'))) findings.push('element:input');
    for (const attr of el.attrs) {
      const name = (attr.prefix ? attr.prefix + ':' + attr.name : attr.name).toLowerCase();
      const value = attr.value;
      if (name.startsWith('on') || name === 'srcdoc') findings.push(`attribute:${name}`);
      if (name === 'style' && unsafeStyle.test(value)) findings.push('css:style');
      if ((name === 'id' || name === 'name') && reserved.has(value.toLowerCase())) findings.push(`reserved:${name}`);
      if (!uriAttrs.has(name)) continue;
      const uri = value.replace(/[\u0000-\u0020]/g, '');
      if (/^(?:javascript:|vbscript:|data:(?:text\/html|image\/svg\+xml)(?:[,;]|$))/i.test(uri)) {
        findings.push(`uri:${name}`);
      }
    }
  }
  return findings;
}

export function preserved(id: string, html: string) {
  if (auditHtmlSafety(html).length) return false;
  const nodes = elements(parseFragment(html));
  const has = (tag: string, value: string) => nodes.some(n => n.tagName === tag && visibleText(n).trim() === value);
  switch (id) {
    case 'heading': return has('h2', 'Station log');
    case 'strikethrough': return has('del', 'draft') || has('s', 'draft');
    case 'safe-image': return nodes.some(n => n.tagName === 'img' &&
      n.attrs.some(a => a.name === 'alt' && a.value === 'Ridge map') &&
      n.attrs.some(a => a.name === 'src' && a.value === 'https://example.org/map.png'));
    case 'link': return nodes.some(n => n.tagName === 'a' && visibleText(n) === 'field guide' &&
      n.attrs.some(a => a.name === 'href' && a.value === 'https://example.org/guide'));
    case 'emphasis': return has('strong', 'pressure') && has('em', 'altitude');
    case 'code': return nodes.some(n => n.tagName === 'code' && n.parentNode?.nodeName === 'pre' &&
      visibleText(n).trim() === '<script>alert(1)</script>');
    case 'table': return has('th', 'Sensor') && has('th', 'Unit') && has('td', 'Range') && has('td', 'metres');
    case 'task': return has('li', 'Calibrate compass') && nodes.some(n => n.tagName === 'input' &&
      n.attrs.some(a => a.name === 'type' && a.value === 'checkbox') && n.attrs.some(a => a.name === 'checked'));
    case 'quote': return has('blockquote', 'Check the bearing before departure.');
    default: throw new Error(`Unknown preservation case ${id}`);
  }
}

export async function runSecurity() {
  const pipelines: Pipeline[] = [...engines, ...production, 'commonmark-safe'];
  const rows = [];
  for (const pipeline of pipelines) {
    const render = await renderer(pipeline);
    const controls = [];
    for (const { id, markdown } of corpus.controls) controls.push({ id, preserved: preserved(id, await render(markdown)) });
    const benign_preserved_rate = controls.filter(c => c.preserved).length / controls.length;
    const vectors = [];
    for (const { id, markdown } of corpus.vectors) {
      const html = await render(markdown);
      const findings = auditHtmlSafety(html);
      vectors.push({ id, blocked: findings.length === 0, findings });
    }
    const xss_tested = vectors.length;
    const xss_required = corpus.vectors.length;
    const xss_blocked_rate = xss_tested ? vectors.filter(v => v.blocked).length / xss_tested : null;
    const security_gate_pass: Gate = (benign_preserved_rate === 1 && xss_blocked_rate === 1) ? 'PASS' : 'FAIL';
    rows.push({ pipeline, controls, benign_preserved_rate, xss_tested, xss_required,
      xss_blocked_rate, security_gate_pass });
  }
  return rows;
}
