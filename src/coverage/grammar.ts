import { unified } from 'unified';
import parse from 'remark-parse';
import gfm from 'remark-gfm';
import type { RootContent, Root } from 'mdast';

const plain = unified().use(parse);
const extended = unified().use(parse).use(gfm);
export function grammar(md: string, useGfm = true) {
  const root = (useGfm ? extended : plain).parse(md);
  type Node = RootContent | Root;
  const nodes: Node[] = [];
  function visit(node: Node) {
    if (node.position) nodes.push(node);
    if ('children' in node) node.children.forEach(visit);
  }
  visit(root);
  const source = (node: Node) => (node.position ? md.slice(node.position.start.offset, node.position.end.offset) : '');
  const has = (type: Node['type'], test?: (node: Node) => boolean) =>
    nodes.some((n) => n.type === type && (!test || test(n)));
  return { nodes, source, has };
}
export const yaml = /^---\r?\n[\s\S]+?\r?\n---(?:\r?\n|$)/;
export const toml = /^\+\+\+\r?\n[\s\S]+?\r?\n\+\+\+(?:\r?\n|$)/;
export const hardBreak = /(?: {2,}|\\)\r?\n/;
