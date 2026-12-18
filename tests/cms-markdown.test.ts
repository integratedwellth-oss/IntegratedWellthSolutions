import { describe, it, expect } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { parseMarkdownBlocks, renderInlineMarkdown } from '../src/cms/markdown';

function renderInline(text: string): string {
  return renderToStaticMarkup(React.createElement('div', null, renderInlineMarkdown(text)));
}

describe('CMS markdown block parser', () => {
  it('parses headings, paragraphs, lists, quotes, code and rules', () => {
    const markdown = [
      '# Title',
      '',
      'Intro paragraph with a soft',
      'line break.',
      '',
      '## Section',
      '',
      '- First bullet',
      '* Second bullet',
      '',
      '1. Ordered one',
      '2. Ordered two',
      '',
      '> A quoted line',
      '',
      '```ts',
      'const x = 1;',
      '```',
      '',
      '---',
    ].join('\n');

    expect(parseMarkdownBlocks(markdown)).toEqual([
      { type: 'heading', level: 1, text: 'Title' },
      { type: 'paragraph', text: 'Intro paragraph with a soft line break.' },
      { type: 'heading', level: 2, text: 'Section' },
      { type: 'list', ordered: false, items: ['First bullet', 'Second bullet'] },
      { type: 'list', ordered: true, items: ['Ordered one', 'Ordered two'] },
      { type: 'quote', text: 'A quoted line' },
      { type: 'code', text: 'const x = 1;' },
      { type: 'hr' },
    ]);
  });

  it('handles empty input and unclosed fences gracefully', () => {
    expect(parseMarkdownBlocks('')).toEqual([]);
    expect(parseMarkdownBlocks('   \n\n ')).toEqual([]);
    expect(parseMarkdownBlocks('```\nline one\nline two')).toEqual([
      { type: 'code', text: 'line one\nline two' },
    ]);
  });

  it('keeps unordered and ordered lists separate when adjacent', () => {
    expect(parseMarkdownBlocks('- a\n- b\n1. c\n2. d')).toEqual([
      { type: 'list', ordered: false, items: ['a', 'b'] },
      { type: 'list', ordered: true, items: ['c', 'd'] },
    ]);
  });
});

describe('CMS markdown inline renderer', () => {
  it('renders bold, italic and inline code', () => {
    const html = renderInline('**bold** and *italic* and `code`');
    expect(html).toContain('<strong>bold</strong>');
    expect(html).toContain('<em>italic</em>');
    expect(html).toContain('<code');
    expect(html).toContain('>code</code>');
  });

  it('renders safe links and strips unsafe link targets', () => {
    const safe = renderInline('[IWS](https://integratedwellth.co.za)');
    expect(safe).toContain('href="https://integratedwellth.co.za"');
    expect(safe).toContain('target="_blank"');
    expect(safe).toContain('rel="noopener noreferrer"');

    const unsafe = renderInline('[Click](javascript:alert(1))');
    expect(unsafe).not.toContain('javascript:');
    expect(unsafe).not.toContain('<a ');
    expect(unsafe).toContain('Click');

    const hash = renderInline('[Services](#services)');
    expect(hash).toContain('href="#services"');
    expect(hash).not.toContain('target="_blank"');
  });

  it('escapes raw HTML rather than injecting it', () => {
    const html = renderInline('<img src=x onerror=alert(1)> **safe**');
    expect(html).not.toContain('<img');
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');
    expect(html).toContain('<strong>safe</strong>');
  });
});
