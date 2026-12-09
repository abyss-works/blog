import type { Metadata } from "next";
import { verifySession } from "@/lib/dal";
import { getAdminPosts } from "@/services/post";
import { Container } from "@/components/layout/container";
import { PageHeader } from "@/components/layout/page-header";
import { PostManager } from "./post-manager";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Posts",
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  const session = await verifySession();
  const posts = await getAdminPosts();

  return (
    <Container size="wide" className="py-8">
      <PageHeader title="Posts" description={session.user.email} />
      <PostManager initialPosts={posts} email={session.user.email} />
    </Container>
  );
}
