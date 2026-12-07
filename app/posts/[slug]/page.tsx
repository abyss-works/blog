import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getAdjacentPosts, getPostByUrlId } from "@/services/post";
import { extractHeadings } from "@/lib/markdown";
import { ArticleHeader } from "@/components/blocks/article-header";
import { ArticleMetaRail } from "@/components/blocks/article-meta-rail";
import { ArticleNav } from "@/components/blocks/article-nav";
import { PostContent } from "@/components/blocks/post-content";
import { ReadingProgress } from "@/components/blocks/reading-progress";
import { Toc } from "@/components/blocks/toc";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ slug: string }>;
}

// URL 형식: /posts/{slug}-{urlId} 또는 /posts/{urlId}. 마지막 8자가 urlId다.
function urlIdOf(slug: string) {
  return slug.length >= 8 ? slug.slice(-8) : slug;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const post = await getPostByUrlId(urlIdOf((await params).slug));
  return post ? { title: post.title, description: post.description } : {};
}

export default async function PostPage({ params }: PageProps) {
  const urlId = urlIdOf((await params).slug);
  const post = await getPostByUrlId(urlId);
  if (!post) notFound();

  const { prev, next } = await getAdjacentPosts(urlId);
  const headings = extractHeadings(post.content ?? "");

  return (
    <>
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
            <article id="article-content">
              <PostContent content={post.content ?? ""} />
            </article>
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
    </>
  );
}
