import React from 'react';

/**
 * Lightweight content renderer for admin-written blog bodies.
 * Supported syntax (one per line where relevant):
 *   # / ## / ###      headings
 *   - item  or  * item   bullet (dot-wise) list
 *   1. item            numbered list
 *   **bold**           bold text
 *   *italic*           italic text
 *   [label](https://)  link
 *   blank line         paragraph break
 * An optional `highlight` string is wrapped in a highlight style wherever it appears.
 */

type Props = {
  content: string;
  highlight?: string | null;
};

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function applyHighlight(nodes: React.ReactNode[], highlight: string, keyPrefix: string): React.ReactNode[] {
  if (!highlight) return nodes;
  const regex = new RegExp(`(${escapeRegExp(highlight)})`, 'gi');
  const out: React.ReactNode[] = [];
  nodes.forEach((node, i) => {
    if (typeof node !== 'string') {
      out.push(node);
      return;
    }
    node.split(regex).forEach((part, j) => {
      if (!part) return;
      if (part.toLowerCase() === highlight.toLowerCase()) {
        out.push(
          <mark key={`${keyPrefix}-hl-${i}-${j}`} className="bg-amber-200 text-amber-900 font-semibold rounded px-1">
            {part}
          </mark>
        );
      } else {
        out.push(part);
      }
    });
  });
  return out;
}

function parseInline(text: string, keyPrefix: string, highlight?: string | null): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const regex = /(\[([^\]]+)\]\(([^)]+)\))|(\*\*([^*]+)\*\*)|(__([^_]+)__)|(\*([^*]+)\*)|(_([^_]+)_)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let i = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    if (match[1]) {
      nodes.push(
        <a
          key={`${keyPrefix}-a-${i}`}
          href={match[3]}
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 font-semibold hover:text-blue-800 underline-offset-2 hover:underline"
        >
          {match[2]}
        </a>
      );
    } else if (match[4] || match[6]) {
      nodes.push(<strong key={`${keyPrefix}-b-${i}`} className="font-semibold text-gray-900">{match[5] || match[7]}</strong>);
    } else if (match[8] || match[10]) {
      nodes.push(<em key={`${keyPrefix}-i-${i}`}>{match[9] || match[11]}</em>);
    }
    lastIndex = regex.lastIndex;
    i += 1;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return applyHighlight(nodes, (highlight || '').trim(), keyPrefix);
}

export default function BlogContent({ content, highlight }: Props) {
  const lines = (content || '').replace(/\r\n/g, '\n').split('\n');
  const blocks: React.ReactNode[] = [];

  let paragraph: string[] = [];
  let bullets: string[] = [];
  let numbers: string[] = [];
  let key = 0;

  const flushParagraph = () => {
    if (paragraph.length === 0) return;
    const text = paragraph.join(' ');
    blocks.push(
      <p key={`p-${key++}`} className="mb-5 leading-relaxed text-gray-700">
        {parseInline(text, `p-${key}`, highlight)}
      </p>
    );
    paragraph = [];
  };

  const flushBullets = () => {
    if (bullets.length === 0) return;
    const items = [...bullets];
    blocks.push(
      <ul key={`ul-${key++}`} className="mb-6 ml-1 space-y-3 list-disc list-outside pl-6 text-gray-700">
        {items.map((item, idx) => (
          <li key={idx} className="leading-relaxed pl-1">
            {parseInline(item, `ul-${key}-${idx}`, highlight)}
          </li>
        ))}
      </ul>
    );
    bullets = [];
  };

  const flushNumbers = () => {
    if (numbers.length === 0) return;
    const items = [...numbers];
    blocks.push(
      <ol key={`ol-${key++}`} className="mb-6 ml-1 space-y-3 list-decimal list-outside pl-6 text-gray-700 marker:font-semibold marker:text-gray-900">
        {items.map((item, idx) => (
          <li key={idx} className="leading-relaxed pl-1">
            {parseInline(item, `ol-${key}-${idx}`, highlight)}
          </li>
        ))}
      </ol>
    );
    numbers = [];
  };

  const flushAll = () => {
    flushParagraph();
    flushBullets();
    flushNumbers();
  };

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();
    const trimmed = line.trim();

    if (trimmed === '') {
      flushAll();
      continue;
    }

    const heading = trimmed.match(/^(#{1,6})\s+(.*)$/);
    const bullet = trimmed.match(/^[-*]\s+(.*)$/);
    const numbered = trimmed.match(/^\d+\.\s+(.*)$/);

    if (heading) {
      flushAll();
      const level = heading[1].length;
      const text = heading[2];
      const cls =
        level <= 1
          ? 'text-3xl md:text-4xl font-black text-gray-900 mt-10 mb-4'
          : level === 2
          ? 'text-2xl md:text-3xl font-bold text-gray-900 mt-8 mb-3'
          : 'text-xl md:text-2xl font-bold text-gray-900 mt-6 mb-3';
      blocks.push(
        <h2 key={`h-${key++}`} className={cls}>
          {parseInline(text, `h-${key}`, highlight)}
        </h2>
      );
      continue;
    }

    if (bullet) {
      flushParagraph();
      flushNumbers();
      bullets.push(bullet[1]);
      continue;
    }

    if (numbered) {
      flushParagraph();
      flushBullets();
      numbers.push(numbered[1]);
      continue;
    }

    // Plain text line: part of a paragraph.
    flushBullets();
    flushNumbers();
    paragraph.push(trimmed);
  }

  flushAll();

  return <div className="text-[17px]">{blocks}</div>;
}
