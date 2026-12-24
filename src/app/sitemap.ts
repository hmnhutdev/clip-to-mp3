import type { MetadataRoute } from "next";
import { SEO_PAGES } from "@/lib/seo-config";

const SITE_URL = "https://mp3.davintek.com";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  const seoEntries: MetadataRoute.Sitemap = SEO_PAGES.map((page) => ({
    url: `${SITE_URL}/${page.slug}`,
    lastModified: now,
    changeFrequency: "monthly",
    priority: 0.8,
  }));

  return [
    {
      url: SITE_URL,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 1,
    },
    ...seoEntries,
  ];
}
