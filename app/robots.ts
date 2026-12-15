import type { MetadataRoute } from "next";

// Private app: disallow all crawlers (Spec 4.7).
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", disallow: "/" },
  };
}
