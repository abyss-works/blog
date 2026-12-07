import { getPostByUrlId, getPosts, getTaxonomy } from "@/services/post";
import { extractHeadings } from "@/lib/markdown";
import { Container } from "@/components/layout/container";
import { HomeFeed } from "@/components/blocks/home-feed";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [posts, taxonomy] = await Promise.all([getPosts(), getTaxonomy()]);

  const featuredPost = posts[0] ? await getPostByUrlId(posts[0].id) : null;
  const featuredHeadings = featuredPost?.content
    ? extractHeadings(featuredPost.content)
        .filter((heading) => heading.depth === 2)
        .slice(0, 6)
    : [];

  return (
    <Container>
      <HomeFeed
        posts={posts}
        categories={taxonomy.categories}
        featuredHeadings={featuredHeadings}
      />
    </Container>
  );
}
