/**
 * Rich-text document validation. Only the TipTap shapes the editors produce
 * are accepted; inline images are allowed only where the caller opts in.
 */

import { httpError } from './common.mjs';

const RICH_TEXT_NODE_TYPES = new Set([
  'blockquote',
  'bulletList',
  'codeBlock',
  'doc',
  'hardBreak',
  'heading',
  'horizontalRule',
  'image',
  'listItem',
  'orderedList',
  'paragraph',
  'text',
]);
const RICH_TEXT_MARK_TYPES = new Set([
  'bold',
  'code',
  'italic',
  'link',
  'strike',
  'underline',
]);

export const normalizeRichTextDocument = (value, allowInlineImages = false) => {
  let document;
  try {
    const serialized = JSON.stringify(value);
    if (!serialized || serialized.length > (allowInlineImages ? 16 * 1024 * 1024 : 200_000)) {
      throw new Error();
    }
    document = JSON.parse(serialized);
  } catch {
    throw httpError(400, 'Task content must be valid JSON under 200 KB.');
  }
  let nodeCount = 0;
  const visit = (node, depth) => {
    nodeCount += 1;
    if (
      depth > 20 ||
      nodeCount > 5_000 ||
      !node ||
      typeof node !== 'object' ||
      Array.isArray(node) ||
      !RICH_TEXT_NODE_TYPES.has(node.type) ||
      (node.type === 'doc' && depth !== 0)
    ) {
      throw httpError(400, 'Task content contains an invalid rich-text node.');
    }
    if (node.type === 'text' && typeof node.text !== 'string') {
      throw httpError(400, 'Rich-text text nodes require text.');
    }
    if (node.content !== undefined) {
      if (!Array.isArray(node.content)) {
        throw httpError(400, 'Rich-text node content must be an array.');
      }
      node.content.forEach((child) => visit(child, depth + 1));
    }
    if (node.marks !== undefined) {
      if (
        !Array.isArray(node.marks) ||
        node.marks.some(
          (mark) =>
            !mark ||
            typeof mark !== 'object' ||
            !RICH_TEXT_MARK_TYPES.has(mark.type),
        )
      ) {
        throw httpError(400, 'Task content contains an invalid rich-text mark.');
      }
      for (const mark of node.marks) {
        if (
          mark.type === 'link' &&
          (typeof mark.attrs?.href !== 'string' ||
            !/^(?:https?:|mailto:)/i.test(mark.attrs.href))
        ) {
          throw httpError(
            400,
            'Rich-text links require an HTTP(S) or mailto URL.',
          );
        }
      }
    }
    if (
      node.type === 'image' &&
      (typeof node.attrs?.src !== 'string' ||
        !/^https?:\/\//i.test(node.attrs.src) &&
        !(allowInlineImages && /^data:image\/(?:png|jpeg|webp|gif|avif);base64,[A-Za-z0-9+/]+=*$/i.test(node.attrs.src)))
    ) {
      throw httpError(400, 'Rich-text images require an HTTP(S) URL.');
    }
  };
  if (
    document?.type !== 'doc' ||
    !Array.isArray(document.content)
  ) {
    throw httpError(400, 'Task content must be a rich-text document.');
  }
  visit(document, 0);
  return document;
};
