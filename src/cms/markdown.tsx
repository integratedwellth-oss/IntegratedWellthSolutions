import React from 'react';

export type MarkdownBlock =
  | { type: 'heading'; level: 1 | 2 | 3 | 4; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'list'; ordered: boolean; items: string[] }
  | { type: 'quote'; text: string }
  | { type: 'code'; text: string }
  | { type: 'hr' };

const HEADING_RE = /^(#{1,4})\s+(.*)$/;
const UL_RE = /^[-*+]\s+(.*)$/;
const OL_RE = /^\d+[.)]\s+(.*)$/;
const HR_RE = /^(?:-{3,}|\*{3,}|_{3,})$/;
const SAFE_URL_RE = /^(https?:\/\/|mailto:|tel:|\/|#)/i;

/**
 * Lightweight, dependency-free Markdown block parser used by the CMS renderer
 * and the admin preview. Handles the subset used across IWS content:
 * headings, paragraphs, lists, quotes, fenced code, rules.
 */
export function parseMarkdownBlocks(markdown: string): MarkdownBlock[] {
  const lines = String(markdown || '').replace(/\r\n/g, '\n').split('\n');
  const blocks: MarkdownBlock[] = [];
  let paragraph: string[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;
  let quote: string[] = [];
  let code: string[] | null = null;
  let codeFence = '';

  const flushParagraph = () => {
    if (paragraph.length > 0) {
      blocks.push({ type: 'paragraph', text: paragraph.join(' ').trim() });
      paragraph = [];
    }
  };
  const flushList = () => {
    if (list && list.items.length > 0) {
      blocks.push({ type: 'list', ordered: list.ordered, items: list.items });
    }
    list = null;
  };
  const flushQuote = () => {
    if (quote.length > 0) {
      blocks.push({ type: 'quote', text: quote.join(' ').trim() });
      quote = [];
    }
  };
  const flushAll = () => {
    flushParagraph();
    flushList();
    flushQuote();
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();

    if (code !== null) {
      if (line.startsWith(codeFence)) {
        blocks.push({ type: 'code', text: code.join('\n') });
        code = null;
        codeFence = '';
      } else {
        code.push(rawLine.replace(/\s+$/, ''));
      }
      continue;
    }

    if (line.startsWith('```')) {
      flushAll();
      code = [];
      codeFence = line.slice(0, 3);
      continue;
    }

    if (!line) {
      flushAll();
      continue;
    }

    if (HR_RE.test(line)) {
      flushAll();
      blocks.push({ type: 'hr' });
      continue;
    }

    const heading = line.match(HEADING_RE);
    if (heading) {
      flushAll();
      blocks.push({
        type: 'heading',
        level: Math.min(4, heading[1].length) as 1 | 2 | 3 | 4,
        text: heading[2].trim(),
      });
      continue;
    }

    const ul = line.match(UL_RE);
    if (ul) {
      flushParagraph();
      flushQuote();
      if (!list || list.ordered) {
        flushList();
        list = { ordered: false, items: [] };
      }
      list.items.push(ul[1].trim());
      continue;
    }

    const ol = line.match(OL_RE);
    if (ol) {
      flushParagraph();
      flushQuote();
      if (!list || !list.ordered) {
        flushList();
        list = { ordered: true, items: [] };
      }
      list.items.push(ol[1].trim());
      continue;
    }

    if (line.startsWith('>')) {
      flushParagraph();
      flushList();
      quote.push(line.replace(/^>\s?/, '').trim());
      continue;
    }

    // Plain paragraph text (or continuation of a loose list item).
    if (list) {
      list.items[list.items.length - 1] = `${list.items[list.items.length - 1]} ${line}`.trim();
    } else {
      paragraph.push(line);
    }
  }

  if (code !== null) {
    blocks.push({ type: 'code', text: (code as string[]).join('\n') });
  }
  flushAll();
  return blocks;
}

const INLINE_RE = /(\*\*[^*]+\*\*|__[^_]+__|\*[^*\n]+\*|_[^_\n]+_|`[^`]+`|\[[^\]]+\]\([^)\s]+\))/g;

/** Renders inline markdown (bold, italic, code, links) to safe React nodes. */
export function renderInlineMarkdown(text: string, keyPrefix = 'i'): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  const regex = new RegExp(INLINE_RE.source, 'g');
  let index = 0;

  const pushText = (value: string) => {
    if (value) nodes.push(value);
  };

  while ((match = regex.exec(text)) !== null) {
    pushText(text.slice(lastIndex, match.index));
    const token = match[0];
    const key = `${keyPrefix}-${index++}`;

    if (token.startsWith('**') || token.startsWith('__')) {
      nodes.push(<strong key={key}>{renderInlineMarkdown(token.slice(2, -2), key)}</strong>);
    } else if (token.startsWith('`')) {
      nodes.push(
        <code key={key} className="px-1.5 py-0.5 rounded bg-brand-900/5 font-mono text-[0.9em]">
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('[')) {
      const linkMatch = token.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
      if (linkMatch) {
        const [, label, url] = linkMatch;
        if (SAFE_URL_RE.test(url)) {
          const external = /^https?:\/\//i.test(url);
          nodes.push(
            <a
              key={key}
              href={url}
              className="text-brand-900 underline decoration-brand-gold decoration-2 underline-offset-2 hover:text-brand-gold transition-colors"
              {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
            >
              {renderInlineMarkdown(label, key)}
            </a>
          );
        } else {
          nodes.push(label);
        }
      } else {
        nodes.push(token);
      }
    } else if (token.startsWith('*') || token.startsWith('_')) {
      nodes.push(<em key={key}>{renderInlineMarkdown(token.slice(1, -1), key)}</em>);
    } else {
      nodes.push(token);
    }
    lastIndex = match.index + token.length;
  }
  pushText(text.slice(lastIndex));
  return nodes;
}

const HEADING_CLASSES: Record<number, string> = {
  1: 'text-4xl md:text-5xl font-sora font-black tracking-tighter text-brand-900 mt-12 mb-4',
  2: 'text-3xl md:text-4xl font-sora font-black tracking-tighter text-brand-900 mt-12 mb-4 uppercase',
  3: 'text-2xl md:text-3xl font-sora font-black tracking-tight text-brand-900 mt-8 mb-3',
  4: 'text-xl font-sora font-black tracking-tight text-brand-900 mt-6 mb-2',
};

export interface MarkdownProps {
  content: string;
  className?: string;
}

/** Safe Markdown renderer for CMS content. Never uses dangerouslySetInnerHTML. */
export const Markdown: React.FC<MarkdownProps> = ({ content, className = '' }) => {
  const blocks = parseMarkdownBlocks(content || '');
  if (blocks.length === 0) return null;

  return (
    <div className={`space-y-5 text-lg text-brand-900/75 leading-relaxed font-medium ${className}`}>
      {blocks.map((block, index) => {
        const key = `md-${index}`;
        switch (block.type) {
          case 'heading': {
            const Tag = (`h${Math.min(4, block.level + 1)}` as 'h2' | 'h3' | 'h4' | 'h5');
            return (
              <Tag key={key} className={HEADING_CLASSES[block.level]}>
                {renderInlineMarkdown(block.text, key)}
              </Tag>
            );
          }
          case 'paragraph':
            return <p key={key}>{renderInlineMarkdown(block.text, key)}</p>;
          case 'list': {
            const ListTag = block.ordered ? 'ol' : 'ul';
            return (
              <ListTag
                key={key}
                className={
                  block.ordered
                    ? 'list-decimal pl-6 space-y-2 marker:text-brand-gold marker:font-black'
                    : 'space-y-3'
                }
              >
                {block.items.map((item, itemIndex) => (
                  <li key={`${key}-${itemIndex}`} className={block.ordered ? '' : 'flex gap-4 items-start'}>
                    {!block.ordered && (
                      <span className="w-2 h-2 rounded-full bg-brand-gold mt-2.5 flex-shrink-0" aria-hidden="true" />
                    )}
                    <span>{renderInlineMarkdown(item, `${key}-${itemIndex}`)}</span>
                  </li>
                ))}
              </ListTag>
            );
          }
          case 'quote':
            return (
              <blockquote
                key={key}
                className="border-l-4 border-brand-gold pl-5 text-brand-900/70 italic"
              >
                {renderInlineMarkdown(block.text, key)}
              </blockquote>
            );
          case 'code':
            return (
              <pre
                key={key}
                className="bg-brand-900 text-brand-50 rounded-2xl p-5 overflow-x-auto text-sm font-mono leading-relaxed"
              >
                <code>{block.text}</code>
              </pre>
            );
          case 'hr':
            return <hr key={key} className="border-brand-900/10 my-10" />;
          default:
            return null;
        }
      })}
    </div>
  );
};

export default Markdown;
