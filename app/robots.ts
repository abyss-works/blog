import type { MetadataRoute } from "next";
import { getSiteUrl, isIndexableSite } from "@/lib/site";

export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  if (!isIndexableSite()) {
    return {
      rules: {
        userAgent: "*",
        disallow: "/",
      },
    };
  }

  const siteUrl = getSiteUrl();
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/api/", "/sign-in"],
    },
    sitemap: new URL("/sitemap.xml", siteUrl).toString(),
  };
}
