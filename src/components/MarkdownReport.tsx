import React from 'react';

interface MarkdownReportProps {
  markdown: string;
}

function renderInlineFormatting(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold text-slate-100">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={idx}
          className="rounded bg-slate-950 px-1.5 py-0.5 font-mono text-xs text-sky-300"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export const MarkdownReport: React.FC<MarkdownReportProps> = ({ markdown }) => {
  const lines = markdown.split('\n');
  const elements: React.ReactNode[] = [];
  let listBuffer: { ordered: boolean; items: string[] } | null = null;

  const flushList = (keyPrefix: string) => {
    if (!listBuffer) return;
    if (listBuffer.ordered) {
      elements.push(
        <ol
          key={`${keyPrefix}-ol`}
          className="my-3 list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-slate-300"
        >
          {listBuffer.items.map((item, idx) => (
            <li key={idx}>{renderInlineFormatting(item)}</li>
          ))}
        </ol>
      );
    } else {
      elements.push(
        <ul
          key={`${keyPrefix}-ul`}
          className="my-3 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-300"
        >
          {listBuffer.items.map((item, idx) => (
            <li key={idx}>{renderInlineFormatting(item)}</li>
          ))}
        </ul>
      );
    }
    listBuffer = null;
  };

  lines.forEach((rawLine, index) => {
    const line = rawLine.trim();

    if (!line) {
      flushList(`empty-${index}`);
      return;
    }

    if (line === '---' || line === '***') {
      flushList(`hr-${index}`);
      elements.push(<hr key={`hr-${index}`} className="my-5 border-slate-800" />);
      return;
    }

    if (line.startsWith('### ')) {
      flushList(`h3-${index}`);
      elements.push(
        <h4
          key={`h3-${index}`}
          className="mt-5 mb-2 font-display text-base font-semibold text-slate-100"
        >
          {renderInlineFormatting(line.slice(4))}
        </h4>
      );
      return;
    }

    if (line.startsWith('## ')) {
      flushList(`h2-${index}`);
      elements.push(
        <h3
          key={`h2-${index}`}
          className="mt-6 mb-2.5 border-b border-slate-800 pb-1.5 font-display text-lg font-semibold text-white"
        >
          {renderInlineFormatting(line.slice(3))}
        </h3>
      );
      return;
    }

    if (line.startsWith('# ')) {
      flushList(`h1-${index}`);
      elements.push(
        <h2
          key={`h1-${index}`}
          className="mt-2 mb-3 font-display text-xl font-bold text-white"
        >
          {renderInlineFormatting(line.slice(2))}
        </h2>
      );
      return;
    }

    const unorderedMatch = line.match(/^[-*•]\s+(.*)$/);
    if (unorderedMatch) {
      if (listBuffer && listBuffer.ordered) {
        flushList(`switch-${index}`);
      }
      if (!listBuffer) listBuffer = { ordered: false, items: [] };
      listBuffer.items.push(unorderedMatch[1]);
      return;
    }

    const orderedMatch = line.match(/^\d+\.\s+(.*)$/);
    if (orderedMatch) {
      if (listBuffer && !listBuffer.ordered) {
        flushList(`switch-${index}`);
      }
      if (!listBuffer) listBuffer = { ordered: true, items: [] };
      listBuffer.items.push(orderedMatch[1]);
      return;
    }

    flushList(`p-${index}`);
    elements.push(
      <p key={`p-${index}`} className="my-2.5 text-sm leading-relaxed text-slate-300">
        {renderInlineFormatting(line)}
      </p>
    );
  });

  flushList('end');

  return <div className="space-y-1">{elements}</div>;
};
