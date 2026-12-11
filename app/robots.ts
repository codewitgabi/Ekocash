import type { MetadataRoute } from "next";

import { siteUrl } from "@/lib/site-url";

/** Search engines may index the shop's public pages, never accounts, checkout, orders or the console. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/admin",
        "/account",
        "/buy",
        "/checkout",
        "/orders",
        "/login",
        "/welcome",
        "/api",
        "/design",
        "/closed",
        "/maintenance",
      ],
    },
    sitemap: new URL("/sitemap.xml", siteUrl()).toString(),
  };
}
