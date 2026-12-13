import React, { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Check, Copy } from "lucide-react";

interface MarkdownBlockProps {
  content: string;
  className?: string;
}

function CopyablePre({ children }: { children?: React.ReactNode }) {
  const [copied, setCopied] = useState(false);

  const extractText = (node: React.ReactNode): string => {
    if (typeof node === "string") return node;
    if (typeof node === "number") return String(node);
    if (Array.isArray(node)) return node.map(extractText).join("");
    if (React.isValidElement(node)) {
      return extractText((node.props as { children?: React.ReactNode }).children);
    }
    return "";
  };

  const handleCopy = () => {
    const raw = extractText(children).trim();
    if (!raw || typeof navigator === "undefined" || !navigator.clipboard) return;
    navigator.clipboard.writeText(raw).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  };

  return (
    <div className="group relative my-3">
      <button
        type="button"
        onClick={handleCopy}
        aria-label="Copy code block"
        className="absolute top-2 right-2 inline-flex items-center gap-1 rounded border border-white/15 bg-white/10 px-2 py-1 font-mono text-[11px] text-white/80 opacity-80 transition hover:bg-white/20 hover:opacity-100"
      >
        {copied ? (
          <>
            <Check className="h-3 w-3" /> Copied
          </>
        ) : (
          <>
            <Copy className="h-3 w-3" /> Copy
          </>
        )}
      </button>
      <pre>{children}</pre>
    </div>
  );
}

export function MarkdownBlock({ content, className = "" }: MarkdownBlockProps) {
  return (
    <div className={`editorial-prose ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          pre: ({ children }) => <CopyablePre>{children}</CopyablePre>,
          table: ({ children }) => (
            <div className="my-4 overflow-x-auto rounded border border-border bg-card">
              <table className="!my-0">{children}</table>
            </div>
          ),
          a: ({ href, children }) => (
            <a href={href} target="_blank" rel="noreferrer">
              {children}
            </a>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
