import katex from 'katex';
import { Fragment, useMemo } from 'react';

export function Formula({ expression, displayMode = false }: { expression: string; displayMode?: boolean }) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(expression, { displayMode, throwOnError: false, strict: false });
    } catch {
      return expression;
    }
  }, [expression, displayMode]);

  return (
    <span
      dir="ltr"
      className={`ltr-isolate ${
        displayMode ? 'block my-2 overflow-x-auto text-center py-1' : 'inline-block align-middle mx-1'
      }`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

export function MathText({ text, className = '' }: { text: string; className?: string }) {
  const blocks = text.split(/(\$\$[\s\S]+?\$\$)/g);
  return (
    <span className={className}>
      {blocks.map((block, bIdx) => {
        if (block.startsWith('$$') && block.endsWith('$$') && block.length > 4) {
          return <Formula key={`b-${bIdx}`} expression={block.slice(2, -2).trim()} displayMode />;
        }
        const parts = block.split(/(\$[^$\n]+?\$)/g);
        return (
          <Fragment key={`t-${bIdx}`}>
            {parts.map((seg, sIdx) => {
              if (seg.startsWith('$') && seg.endsWith('$') && seg.length > 2) {
                return <Formula key={`i-${bIdx}-${sIdx}`} expression={seg.slice(1, -1).trim()} />;
              }
              return <bdi key={`s-${bIdx}-${sIdx}`}>{seg}</bdi>;
            })}
          </Fragment>
        );
      })}
    </span>
  );
}
