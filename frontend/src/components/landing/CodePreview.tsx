import type { ReactNode } from "react";

const tokenPattern = /("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\/\/.*$|#.*$|\b\d+\b|\b[a-zA-Z_]\w*(?=\s*\()|\b(?:function|const|let|return|if|for|of|def|int|void|public|class|static|include|new)\b)/g;

function highlight(line: string) {
  return line.split(tokenPattern).map((part, index) => {
    const kind = /^["']/.test(part) ? "string" : /^(\/\/|#)/.test(part) ? "comment" : /^\d+$/.test(part) ? "number"
      : /^(function|const|let|return|if|for|of|def|int|void|public|class|static|include|new)$/.test(part) ? "keyword"
      : /^[a-zA-Z_]\w*$/.test(part) ? "function" : undefined;
    return kind ? <span className={`syntax-${kind}`} key={index}>{part}</span> : part;
  });
}

interface CodePreviewProps {
  code: string;
  filename: string;
  language: string;
  activeLine?: number | null;
  children?: ReactNode;
  className?: string;
}

export function CodePreview({ code, filename, language, activeLine, children, className = "" }: CodePreviewProps) {
  return (
    <div className={`code-window ${className}`}>
      <div className="code-window-bar">
        <span className="window-dots" aria-hidden="true"><i /><i /><i /></span>
        <span className="code-filename">{filename}</span>
        <span className="code-language">{language}</span>
      </div>
      <div className="code-scroll" tabIndex={0} role="region" aria-label={`${filename} source code`}>
        <pre><code>{code.split("\n").map((line, index) => (
          <span key={index} className={`code-line ${activeLine === index + 1 ? "is-current" : ""}`} aria-current={activeLine === index + 1 ? "step" : undefined}>
            <span className="code-line-number" aria-hidden="true">{index + 1}</span><span>{highlight(line) || " "}</span>
          </span>
        ))}</code></pre>
      </div>
      {children}
    </div>
  );
}
