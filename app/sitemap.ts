import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = "https://aiea.academy";
  const routes = [
    "",
    "/about",
    "/faculties",
    "/programmes",
    "/admissions",
    "/resources",
    "/corporate-training",
    "/partnerships",
    "/contact",
    "/faq",
    "/verify",
    "/communities",
  ];
  return routes.map((route) => ({
    url: `${base}${route}`,
    lastModified: new Date(),
    changeFrequency: "weekly",
    priority: route === "" ? 1 : 0.8,
  }));
}
