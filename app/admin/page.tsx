import type { Metadata } from "next";
import { verifySession } from "@/lib/dal";
import { Container } from "@/components/layout/container";
import { PageHeader } from "@/components/layout/page-header";
import { PostForm } from "./post-form";

export const metadata: Metadata = { title: "New Post" };

export default async function AdminPage() {
  const session = await verifySession();

  return (
    <Container size="wide" className="py-8">
      <PageHeader title="New Post" description={session.user.email} />
      <PostForm />
    </Container>
  );
}
