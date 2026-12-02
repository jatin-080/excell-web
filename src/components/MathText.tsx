import katex from "katex";
import { memo } from "react";

export interface MathTextProps {
  text: string;
  inline?: boolean;
  className?: string;
}

type BlockToken =
  | { type: "prose"; content: string }
  | { type: "display-math"; content: string }
  | { type: "code"; language: string; content: string };

type InlineToken =
  | { type: "text"; content: string }
  | { type: "inline-math"; content: string }
  | { type: "inline-code"; content: string };

const KATEX_CACHE_LIMIT = 500;
const katexHtmlCache = new Map<string, string>();

function renderKatexSafe(expression: string, displayMode: boolean): string {
  const cacheKey = `${displayMode ? "D" : "I"}:${expression}`;
  const cached = katexHtmlCache.get(cacheKey);
  if (cached !== undefined) {
    return cached;
  }

  let html: string;
  try {
    html = katex.renderToString(expression, {
      displayMode,
      throwOnError: false,
      strict: false,
      trust: false,
      output: "htmlAndMathml",
    });
  } catch {
    html = escapeHtml(expression);
  }

  if (katexHtmlCache.size >= KATEX_CACHE_LIMIT) {
    const oldestKey = katexHtmlCache.keys().next().value;
    if (oldestKey !== undefined) {
      katexHtmlCache.delete(oldestKey);
    }
  }
  katexHtmlCache.set(cacheKey, html);
  return html;
}

function escapeHtml(raw: string): string {
  return raw
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function isEscapedAt(source: string, index: number): boolean {
  let backslashes = 0;
  let cursor = index - 1;
  while (cursor >= 0 && source[cursor] === "\\") {
    backslashes += 1;
    cursor -= 1;
  }
  return backslashes % 2 === 1;
}

function matchClosingFence(
  source: string,
  searchStart: number
): { contentEnd: number; afterFence: number } | null {
  let cursor = searchStart;
  while (cursor <= source.length) {
    const lineStart = cursor;
    const newlineIdx = source.indexOf("\n", lineStart);
    const lineEnd = newlineIdx === -1 ? source.length : newlineIdx;
    const line = source.slice(lineStart, lineEnd);

    if (/^[ \t]{0,3}```[ \t]*$/.test(line)) {
      const contentEnd =
        lineStart > searchStart && source[lineStart - 1] === "\n"
          ? lineStart - 1
          : lineStart;
      const afterFence = newlineIdx === -1 ? source.length : newlineIdx + 1;
      return { contentEnd, afterFence };
    }

    if (newlineIdx === -1) break;
    cursor = newlineIdx + 1;
  }
  return null;
}

function parseBlocks(raw: string): BlockToken[] {
  const input = raw.replace(/\r\n?/g, "\n");
  const tokens: BlockToken[] = [];
  let textBuffer = "";
  let i = 0;

  const flushProse = () => {
    if (textBuffer.length > 0) {
      tokens.push({ type: "prose", content: textBuffer });
      textBuffer = "";
    }
  };

  while (i < input.length) {
    // 1. Fenced code block (```lang ... ```) at line start
    if (i === 0 || input[i - 1] === "\n") {
      let fenceStart = i;
      while (
        fenceStart < input.length &&
        fenceStart - i < 3 &&
        input[fenceStart] === " "
      ) {
        fenceStart += 1;
      }

      if (input.startsWith("```", fenceStart)) {
        const firstNewline = input.indexOf("\n", fenceStart + 3);
        if (firstNewline !== -1) {
          const infoString = input
            .slice(fenceStart + 3, firstNewline)
            .trim();
          const language = infoString.split(/\s+/)[0] ?? "";
          const closed = matchClosingFence(input, firstNewline + 1);
          if (closed) {
            flushProse();
            tokens.push({
              type: "code",
              language,
              content: input.slice(firstNewline + 1, closed.contentEnd),
            });
            i = closed.afterFence;
            continue;
          }
        }
      }
    }

    // 2. Display math block ($$...$$)
    if (input.startsWith("$$", i) && !isEscapedAt(input, i)) {
      let searchIdx = i + 2;
      let closeIdx = -1;
      while (searchIdx < input.length) {
        const candidate = input.indexOf("$$", searchIdx);
        if (candidate === -1) break;
        if (!isEscapedAt(input, candidate)) {
          closeIdx = candidate;
          break;
        }
        searchIdx = candidate + 2;
      }

      if (closeIdx !== -1) {
        const expr = input.slice(i + 2, closeIdx).trim();
        if (expr.length > 0) {
          flushProse();
          tokens.push({ type: "display-math", content: expr });
          i = closeIdx + 2;
          continue;
        }
      }
    }

    textBuffer += input[i];
    i += 1;
  }

  flushProse();
  return tokens;
}

function findInlineClosingDollar(text: string, startIndex: number): number {
  let cursor = startIndex;
  while (cursor < text.length) {
    const ch = text[cursor];
    if (ch === "\n") return -1;
    if (ch === "$" && !isEscapedAt(text, cursor)) {
      if (text[cursor + 1] === "$") {
        cursor += 2;
        continue;
      }
      if (cursor > startIndex && !/\s/.test(text[cursor - 1])) {
        const nextChar = text[cursor + 1];
        if (!nextChar || !/\d/.test(nextChar)) {
          return cursor;
        }
      }
    }
    cursor += 1;
  }
  return -1;
}

function parseInlineTokens(text: string, allowDoubleDollarInline: boolean): InlineToken[] {
  const tokens: InlineToken[] = [];
  let buffer = "";
  let i = 0;

  const flushBuffer = () => {
    if (buffer.length > 0) {
      tokens.push({ type: "text", content: buffer });
      buffer = "";
    }
  };

  while (i < text.length) {
    // Escaped literal dollar `\$` in plain text
    if (text[i] === "\\" && text[i + 1] === "$") {
      buffer += "$";
      i += 2;
      continue;
    }

    // Inline code span `` `...` `` (never parse KaTeX inside code)
    if (text[i] === "`") {
      let tickCount = 1;
      while (text[i + tickCount] === "`") {
        tickCount += 1;
      }
      const closingFence = "`".repeat(tickCount);
      const closeIdx = text.indexOf(closingFence, i + tickCount);
      if (closeIdx !== -1 && !text.slice(i + tickCount, closeIdx).includes("\n")) {
        const rawCode = text.slice(i + tickCount, closeIdx);
        const codeContent =
          rawCode.length >= 2 && rawCode.startsWith(" ") && rawCode.endsWith(" ")
            ? rawCode.slice(1, -1)
            : rawCode;
        flushBuffer();
        tokens.push({ type: "inline-code", content: codeContent });
        i = closeIdx + tickCount;
        continue;
      }
    }

    // Inline mode safeguard for `$$...$$` if passed to <MathText inline />
    if (allowDoubleDollarInline && text.startsWith("$$", i) && !isEscapedAt(text, i)) {
      let searchIdx = i + 2;
      let closeIdx = -1;
      while (searchIdx < text.length) {
        const candidate = text.indexOf("$$", searchIdx);
        if (candidate === -1) break;
        if (!isEscapedAt(text, candidate)) {
          closeIdx = candidate;
          break;
        }
        searchIdx = candidate + 2;
      }
      if (closeIdx !== -1) {
        const expr = text.slice(i + 2, closeIdx).trim();
        if (expr.length > 0) {
          flushBuffer();
          tokens.push({ type: "inline-math", content: expr });
          i = closeIdx + 2;
          continue;
        }
      }
    }

    // Inline math `$...$`
    if (
      text[i] === "$" &&
      text[i + 1] !== "$" &&
      i + 1 < text.length &&
      !/\s/.test(text[i + 1])
    ) {
      const closeIdx = findInlineClosingDollar(text, i + 1);
      if (closeIdx !== -1) {
        const expr = text.slice(i + 1, closeIdx);
        if (expr.length > 0) {
          flushBuffer();
          tokens.push({ type: "inline-math", content: expr });
          i = closeIdx + 1;
          continue;
        }
      }
    }

    buffer += text[i];
    i += 1;
  }

  flushBuffer();
  return tokens;
}

function renderInlineNodes(text: string, keyPrefix: string, allowDoubleDollarInline: boolean) {
  const inlineTokens = parseInlineTokens(text, allowDoubleDollarInline);
  return inlineTokens.map((tok, idx) => {
    const key = `${keyPrefix}-${idx}`;
    if (tok.type === "inline-code") {
      return (
        <code
          key={key}
          className="rounded border border-slate-200 bg-slate-100 px-1.5 py-0.5 font-mono text-[0.86em] font-normal text-slate-900"
        >
          {tok.content}
        </code>
      );
    }

    if (tok.type === "inline-math") {
      const html = renderKatexSafe(tok.content, false);
      return (
        <span
          key={key}
          className="katex-inline-expr"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      );
    }

    return <span key={key}>{tok.content}</span>;
  });
}

function MathTextComponent({
  text,
  inline = false,
  className = "",
}: MathTextProps) {
  if (!text) return null;

  if (inline) {
    const normalized = text.replace(/\r\n?/g, "\n");
    return (
      <span className={`break-words ${className}`.trim()}>
        {renderInlineNodes(normalized, "inline", true)}
      </span>
    );
  }

  const blocks = parseBlocks(text);

  return (
    <div className={`space-y-2.5 break-words ${className}`.trim()}>
      {blocks.map((block, blockIdx) => {
        if (block.type === "code") {
          return (
            <div
              key={`block-${blockIdx}`}
              className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50"
            >
              {block.language && (
                <div className="border-b border-slate-200 bg-slate-100 px-3 py-1 font-mono text-[0.68rem] font-semibold tracking-wider text-slate-600 uppercase">
                  {block.language}
                </div>
              )}
              <pre className="m-0 overflow-x-auto p-3 font-mono text-[0.83rem] leading-relaxed font-normal text-slate-900 sm:text-[0.875rem]">
                <code>{block.content}</code>
              </pre>
            </div>
          );
        }

        if (block.type === "display-math") {
          const html = renderKatexSafe(block.content, true);
          return (
            <div
              key={`block-${blockIdx}`}
              className="max-w-full overflow-x-auto py-0.5 text-center [&_.katex-display]:my-1"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          );
        }

        const paragraphs = block.content
          .replace(/^\n+|\n+$/g, "")
          .split(/\n{2,}/)
          .map((p) => p.replace(/^\n+|\n+$/g, ""))
          .filter((p) => p.length > 0);

        return paragraphs.map((para, pIdx) => (
          <p
            key={`block-${blockIdx}-p-${pIdx}`}
            className="m-0 leading-relaxed whitespace-pre-wrap"
          >
            {renderInlineNodes(para, `block-${blockIdx}-p-${pIdx}`, false)}
          </p>
        ));
      })}
    </div>
  );
}

const MathText = memo(MathTextComponent);
export default MathText;
