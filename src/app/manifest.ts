import type { MetadataRoute } from "next";

// Lets visitors add SpaceGo to their home screen (Android, desktop Chrome and
// Edge; iOS uses app/apple-icon.tsx). Colours match the light theme in
// app/layout.tsx and the icon tile.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "SpaceGo: book workspaces in Kochi",
    short_name: "SpaceGo",
    description:
      "Search coworking desks, private offices, meeting rooms and studios in Kochi, request a booking and get confirmed by the host.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#fafaf8",
    theme_color: "#0f766e",
    lang: "en",
    categories: ["business", "productivity", "travel"],
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/app-icon/192", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/app-icon/512", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/app-icon/512", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Find a space", url: "/spaces" },
      { name: "Search the map", url: "/discover" },
      { name: "My bookings", url: "/dashboard/bookings" },
    ],
  };
}
