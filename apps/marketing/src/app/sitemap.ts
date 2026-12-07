import type { MetadataRoute } from "next";
import { ROUTES, SITE_URL } from "@/data/siteContent";

// Indexable marketing routes only — checkout/status and API routes are excluded.
const PATHS = [
  ROUTES.home,
  ROUTES.pricing,
  ROUTES.contact,
  ROUTES.pms,
  ROUTES.pos,
  ROUTES.xFactor,
  ROUTES.nexusPms,
  ROUTES.managementSuite,
];

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return PATHS.map((path) => ({
    url: `${SITE_URL}${path}`,
    lastModified,
    changeFrequency: path === ROUTES.home ? "weekly" : "monthly",
    priority: path === ROUTES.home ? 1 : path === ROUTES.pricing ? 0.9 : 0.7,
  }));
}
