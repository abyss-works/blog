import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/site";
import { categoryHref, postHref, tagHref } from "@/lib/utils";
import { deriveTaxonomy, getPosts } from "@/services/post";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const posts = await getPosts();
  const { categories, tags } = deriveTaxonomy(posts);

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: new URL("/", siteUrl).toString(), changeFrequency: "daily", priority: 1.0 },
    { url: new URL("/about", siteUrl).toString(), changeFrequency: "monthly", priority: 0.5 },
    { url: new URL("/categories", siteUrl).toString(), changeFrequency: "weekly", priority: 0.6 },
    { url: new URL("/tags", siteUrl).toString(), changeFrequency: "weekly", priority: 0.6 },
  ];

  const postRoutes: MetadataRoute.Sitemap = posts.map((post) => ({
    url: new URL(postHref(post), siteUrl).toString(),
    lastModified: new Date(post.updatedAt ?? post.date),
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const categoryRoutes: MetadataRoute.Sitemap = categories.map((item) => ({
    url: new URL(categoryHref(item.name), siteUrl).toString(),
    changeFrequency: "weekly",
    priority: 0.5,
  }));

  const tagRoutes: MetadataRoute.Sitemap = tags.map((item) => ({
    url: new URL(tagHref(item.name), siteUrl).toString(),
    changeFrequency: "weekly",
    priority: 0.4,
  }));

  return [...staticRoutes, ...postRoutes, ...categoryRoutes, ...tagRoutes];
}
