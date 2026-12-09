import type { Metadata } from "next";
import { verifySession } from "@/lib/dal";
import { getTaxonomy } from "@/services/post";
import { Container } from "@/components/layout/container";
import { PageHeader } from "@/components/layout/page-header";
import { PostForm } from "../post-form";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "New Post",
  robots: { index: false, follow: false },
};

export default async function NewPostPage() {
  const [session, taxonomy] = await Promise.all([
    verifySession(),
    getTaxonomy(),
  ]);

  return (
    <Container size="wide" className="py-8">
      <PageHeader
        title="New Post"
        description={session.user.email}
        backLink={{ href: "/admin", label: "Posts" }}
      />
      <PostForm
        mode="create"
        categories={taxonomy.categories.map((item) => item.name)}
      />
    </Container>
  );
}
