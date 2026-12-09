import { getHomeData } from "@/services/post";
import { Container } from "@/components/layout/container";
import { HomeFeed } from "@/components/blocks/home-feed";

export const dynamic = "force-dynamic";

interface HomePageProps {
  searchParams: Promise<{ category?: string; page?: string }>;
}

export default async function Home({ searchParams }: HomePageProps) {
  const [{ posts, categories, featuredHeadings }, params] = await Promise.all([
    getHomeData(),
    searchParams,
  ]);

  const parsedPage = Number.parseInt(params.page ?? "1", 10);
  const initialPage =
    Number.isFinite(parsedPage) && parsedPage >= 1 ? parsedPage : 1;

  return (
    <Container>
      <HomeFeed
        posts={posts}
        categories={categories}
        featuredHeadings={featuredHeadings}
        initialCategory={params.category ?? null}
        initialPage={initialPage}
      />
    </Container>
  );
}
