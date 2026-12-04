import { isValidElement } from "react";
import ReactMarkdown from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import remarkGfm from "remark-gfm";
import type { Components } from "react-markdown";
import { slugify, uniqueIds } from "@/lib/markdown";
import { CodeBlock } from "@/components/blocks/code-block";
import { FigureLightbox } from "@/components/blocks/figure-lightbox";
import { HeadingAnchor } from "@/components/blocks/heading-anchor";

/** 제목 요소의 자식에서 순수 텍스트만 모은다. */
function textOf(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (isValidElement<{ children?: React.ReactNode }>(node)) {
    return textOf(node.props.children);
  }
  return "";
}

function languageOf(node: React.ReactNode): string | undefined {
  if (!isValidElement<{ className?: string }>(node)) return undefined;
  const cls = node.props.className ?? "";
  const match = cls.match(/language-([^\s]+)/);
  return match?.[1];
}

function isSafeImageSrc(src: string | undefined): src is string {
  if (!src) return false;
  const trimmed = src.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return true;
  if (trimmed.startsWith("./") || trimmed.startsWith("../")) return true;
  return /^https?:\/\//i.test(trimmed);
}

function buildComponents(): Components {
  // 목차(extractHeadings)와 같은 순서·규칙으로 id를 매긴다.
  const nextId = uniqueIds();
  return {
    pre({ children }) {
      const lang = languageOf(children);
      return <CodeBlock language={lang}>{children}</CodeBlock>;
    },
    code({ node: _node, className, children, ...props }) {
      void _node;
      // 인라인 코드 스타일은 globals.css의 :not(pre) > code가 맡아
      // 언어 미지정 펜스 코드 블록이 인라인 배지로 오인되는 일을 막는다.
      return (
        <code className={className} {...props}>
          {children}
        </code>
      );
    },
    h1({ children }) {
      // 페이지 제목이 h1이므로 본문의 h1은 h2 수준으로 낮춘다. 목차에는 넣지 않는다.
      return (
        <h2 className="mt-[52px] mb-[18px] pt-2.5 text-[1.38rem] font-semibold leading-[1.32] tracking-[-0.032em] text-ink-primary">
          {children}
        </h2>
      );
    },
    h2({ children }) {
      const id = nextId(slugify(textOf(children)));
      return (
        <h2
          id={id}
          className="group mt-[52px] mb-[18px] flex scroll-mt-[76px] items-baseline gap-2 pt-2.5 text-[1.38rem] font-semibold leading-[1.32] tracking-[-0.032em] text-ink-primary"
        >
          <span>{children}</span>
          <HeadingAnchor id={id} />
        </h2>
      );
    },
    h3({ children }) {
      const id = nextId(slugify(textOf(children)));
      return (
        <h3
          id={id}
          className="group mt-[34px] mb-[14px] flex scroll-mt-[76px] items-baseline gap-2 pt-1 text-[1.12rem] font-semibold leading-[1.38] tracking-[-0.024em] text-ink-primary"
        >
          <span>{children}</span>
          <HeadingAnchor id={id} />
        </h3>
      );
    },
    p({ node, children }) {
      const meaningful = (node?.children ?? []).filter(
        (child) => !(child.type === "text" && child.value.trim() === ""),
      );
      if (
        meaningful.length === 1 &&
        meaningful[0].type === "element" &&
        meaningful[0].tagName === "img"
      ) {
        const props = meaningful[0].properties ?? {};
        const src = typeof props.src === "string" ? props.src : "";
        const alt = typeof props.alt === "string" ? props.alt : undefined;
        const title = typeof props.title === "string" ? props.title : undefined;
        return <FigureLightbox src={src} alt={alt} title={title} />;
      }
      return (
        <p className="mb-5 text-[16.5px] leading-[1.82] text-ink-body">
          {children}
        </p>
      );
    },
    strong({ children }) {
      return <strong className="font-semibold text-ink-primary">{children}</strong>;
    },
    ul({ children }) {
      return <ul className="mb-6 list-disc space-y-2.5 pl-[22px]">{children}</ul>;
    },
    ol({ children }) {
      return <ol className="mb-6 list-decimal space-y-2.5 pl-[22px]">{children}</ol>;
    },
    li({ children }) {
      return (
        <li className="text-[16px] leading-[1.78] text-ink-body marker:tabular-nums marker:text-accent">
          {children}
        </li>
      );
    },
    blockquote({ children }) {
      return (
        <blockquote className="my-6 rounded-[10px] border border-border-strong bg-surface px-[18px] py-4 text-[15px] leading-[1.74] text-ink-primary [&>p:last-child]:mb-0">
          {children}
        </blockquote>
      );
    },
    a({ href, children }) {
      const isExternal = typeof href === "string" && /^https?:\/\//i.test(href);
      return (
        <a
          href={href}
          className="text-ink-primary underline decoration-border-strong decoration-1 underline-offset-4 transition-colors hover:text-accent hover:decoration-accent"
          {...(isExternal
            ? { target: "_blank", rel: "noopener noreferrer" }
            : {})}
        >
          {children}
        </a>
      );
    },
    hr() {
      return <hr className="my-10 border-border" />;
    },
    img({ src, alt, title }) {
      const safeSrc = typeof src === "string" ? src : undefined;
      if (!isSafeImageSrc(safeSrc)) {
        return alt ? <span className="text-sm text-ink-muted">{alt}</span> : null;
      }
      return (
        // eslint-disable-next-line @next/next/no-img-element -- 마크다운 인라인 외부 이미지
        <img
          src={safeSrc}
          alt={alt ?? ""}
          title={title}
          className="inline-block max-w-full rounded-[8px] border border-border"
          loading="lazy"
        />
      );
    },
    table({ children }) {
      return (
        <div className="my-7 overflow-x-auto rounded-[10px] border border-border bg-surface">
          <table className="w-full border-collapse text-[14px] leading-[1.58] tabular-nums">
            {children}
          </table>
        </div>
      );
    },
    thead({ children }) {
      return (
        <thead className="border-b border-border-strong bg-sunken">
          {children}
        </thead>
      );
    },
    tbody({ children }) {
      return (
        <tbody className="[&_tr]:transition-colors [&_tr:hover]:bg-surface-hover">
          {children}
        </tbody>
      );
    },
    th({ children }) {
      return (
        <th className="whitespace-nowrap px-3.5 py-2.5 text-left text-[12.5px] font-semibold text-ink-primary">
          {children}
        </th>
      );
    },
    td({ children }) {
      return (
        <td className="border-t border-border px-3.5 py-2.5 align-top text-ink-body">
          {children}
        </td>
      );
    },
  };
}

interface PostContentProps {
  content: string;
}

export function PostContent({ content }: PostContentProps) {
  return (
    <div className="post-prose text-[16.5px] leading-[1.82] text-ink-body">
      <ReactMarkdown
        components={buildComponents()}
        rehypePlugins={[rehypeHighlight]}
        remarkPlugins={[remarkGfm]}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
