import type { MetadataRoute } from "next"

/** Lets phones add the shop to the home screen with the brand icon and colours. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Ekocash",
    short_name: "Ekocash",
    description: "Game cash, delivered to your username. Pay by card, USSD or bank transfer.",
    start_url: "/",
    display: "standalone",
    background_color: "#FBF7F4",
    theme_color: "#D97757",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/maskable-icon-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/maskable-icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  }
}
