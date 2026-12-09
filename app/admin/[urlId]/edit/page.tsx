import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { verifySession } from "@/lib/dal";
import { getAdminPostByUrlId, getTaxonomy } from "@/services/post";
import { Container } from "@/components/layout/container";
import { PageHeader } from "@/components/layout/page-header";
import { PostForm } from "../../post-form";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Edit post",
  robots: { index: false, follow: false },
};

interface EditPostPageProps {
  params: Promise<{ urlId: string }>;
}

export default async function EditPostPage({ params }: EditPostPageProps) {
  const session = await verifySession();
  const { urlId } = await params;

  const [post, taxonomy] = await Promise.all([
    getAdminPostByUrlId(urlId, session.user.id),
    getTaxonomy(),
  ]);

  if (!post) notFound();

  return (
    <Container size="wide" className="py-8">
      <PageHeader
        title="Edit post"
        description={session.user.email}
        backLink={{ href: "/admin", label: "Posts" }}
      />
      <PostForm
        mode="edit"
        initialPost={post}
        categories={taxonomy.categories.map((item) => item.name)}
      />
    </Container>
  );
}
