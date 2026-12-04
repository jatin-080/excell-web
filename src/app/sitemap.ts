import type { MetadataRoute } from "next";
import { CATEGORIES } from "@/data/categories";
import { SUBJECTS } from "@/data/subjects";
import { SITE_URL } from "@/lib/siteConfig";

const STATIC_ROUTES: Array<{
  path: string;
  changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
  priority: number;
}> = [
  { path: "/", changeFrequency: "weekly", priority: 1.0 },
  { path: "/practice", changeFrequency: "weekly", priority: 0.95 },
  { path: "/pyqs", changeFrequency: "weekly", priority: 0.9 },
  { path: "/resources", changeFrequency: "weekly", priority: 0.9 },
  { path: "/flashcards", changeFrequency: "weekly", priority: 0.85 },
  { path: "/pinboard", changeFrequency: "weekly", priority: 0.8 },
  { path: "/progress", changeFrequency: "weekly", priority: 0.8 },
  { path: "/streams", changeFrequency: "weekly", priority: 0.85 },
  { path: "/tools", changeFrequency: "monthly", priority: 0.85 },
  { path: "/tools/calculators", changeFrequency: "monthly", priority: 0.85 },
  { path: "/tools/predictor", changeFrequency: "monthly", priority: 0.8 },
  { path: "/tools/cgpa", changeFrequency: "monthly", priority: 0.8 },
  { path: "/tools/quiz-evaluator", changeFrequency: "monthly", priority: 0.8 },
  { path: "/search", changeFrequency: "weekly", priority: 0.7 },
  { path: "/about", changeFrequency: "monthly", priority: 0.6 },
  { path: "/contact", changeFrequency: "monthly", priority: 0.6 },
  { path: "/privacy", changeFrequency: "yearly", priority: 0.5 },
  { path: "/terms", changeFrequency: "yearly", priority: 0.5 },
];

const LAST_UPDATED = "2026-12-03";

export default function sitemap(): MetadataRoute.Sitemap {
  const entries: MetadataRoute.Sitemap = STATIC_ROUTES.map((route) => ({
    url: `${SITE_URL}${route.path === "/" ? "" : route.path}`,
    lastModified: LAST_UPDATED,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));

  for (const category of CATEGORIES) {
    if (!category.active) continue;
    entries.push({
      url: `${SITE_URL}/streams/${category.slug}`,
      lastModified: LAST_UPDATED,
      changeFrequency: "weekly",
      priority: 0.8,
    });
  }

  for (const subject of SUBJECTS) {
    entries.push({
      url: `${SITE_URL}/streams/${subject.streamSlug}/${subject.slug}`,
      lastModified: LAST_UPDATED,
      changeFrequency: "weekly",
      priority: 0.75,
    });
  }

  return entries;
}
