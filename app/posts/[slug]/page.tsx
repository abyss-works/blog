import { notFound, permanentRedirect } from "next/navigation";
import type { Metadata } from "next";
import { getPostByUrlId, getPostNavigationAndRelated } from "@/services/post";
import { buildArticleJsonLd, serializeJsonLd } from "@/lib/json-ld";
import { extractHeadings } from "@/lib/markdown";
import { getSiteUrl } from "@/lib/site";
import { canonicalPostSegment, extractUrlId } from "@/lib/slug";
import { postHref } from "@/lib/utils";
import { ArticleHeader } from "@/components/blocks/article-header";
import { ArticleMetaRail } from "@/components/blocks/article-meta-rail";
import { ArticleNav } from "@/components/blocks/article-nav";
import { BackToTop } from "@/components/blocks/back-to-top";
import { MobileToc } from "@/components/blocks/mobile-toc";
import { PostContent } from "@/components/blocks/post-content";
import { ReadingProgress } from "@/components/blocks/reading-progress";
import { RelatedPosts } from "@/components/blocks/related-posts";
import { Toc } from "@/components/blocks/toc";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ slug: string }>;
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const post = await getPostByUrlId(extractUrlId((await params).slug));
  if (!post) return {};

  const canonical = postHref(post);
  return {
    title: post.title,
    description: post.description,
    alternates: {
      canonical,
    },
    openGraph: {
      type: "article",
      title: post.title,
      description: post.description,
      url: canonical,
      publishedTime: post.date,
      modifiedTime: post.updatedAt ?? post.date,
      section: post.category,
      tags: post.tags,
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.description,
    },
  };
}

export default async function PostPage({ params }: PageProps) {
  const rawSlug = (await params).slug;
  const urlId = extractUrlId(rawSlug);
  const post = await getPostByUrlId(urlId);
  if (!post) notFound();

  if (safeDecode(rawSlug) !== canonicalPostSegment(post)) {
    permanentRedirect(postHref(post));
  }

  const { prev, next, related } = await getPostNavigationAndRelated(urlId, post);
  const headings = extractHeadings(post.content ?? "");
  const jsonLd = serializeJsonLd(buildArticleJsonLd(getSiteUrl(), post));

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd }}
      />
      <ReadingProgress variant="bar" />
      <div className="mx-auto max-w-[1120px] px-4 pt-10 pb-28 sm:px-6">
        <div className="grid grid-cols-1 items-start justify-center gap-8 min-[960px]:grid-cols-[minmax(0,680px)_200px] min-[1160px]:grid-cols-[160px_minmax(0,680px)_210px] min-[1160px]:justify-between">
          <aside
            aria-label="글 메타 정보"
            className="sticky top-[84px] hidden flex-col gap-5 min-[1160px]:flex"
          >
            <ArticleMetaRail post={post} />
          </aside>

          <div className="mx-auto w-full max-w-[680px] min-w-0">
            <ArticleHeader post={post} />
            {headings.length >= 2 && <MobileToc headings={headings} />}
            <article id="article-content">
              <PostContent content={post.content ?? ""} />
            </article>
            <RelatedPosts posts={related} />
            <ArticleNav prev={prev} next={next} />
          </div>

          <aside
            aria-label="읽기 진행률 및 목차"
            className="sticky top-[84px] hidden max-h-[calc(100vh-116px)] flex-col gap-5 overflow-y-auto min-[960px]:flex"
          >
            <ReadingProgress variant="rail" />
            {headings.length > 0 && <Toc headings={headings} />}
          </aside>
        </div>
      </div>
      <BackToTop />
    </>
  );
}
