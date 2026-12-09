import { defineConfig } from "@vite-pwa/assets-generator/config";

// Generates the PWA / favicon icon set from the Kukuys logo.
// Run with: npm run generate-pwa-assets
// The icons are written next to the source image (public/images/);
// move them to public/ afterwards, where vite.config.js expects them.
export default defineConfig({
  headLinkOptions: { preset: "2023" },
  preset: {
    transparent: {
      sizes: [64, 192, 512],
      favicons: [[48, "favicon.ico"]],
      padding: 0.05,
    },
    maskable: {
      sizes: [512],
      padding: 0.3,
      resizeOptions: { background: "#4fc3ff" },
    },
    apple: {
      sizes: [180],
      padding: 0.3,
      resizeOptions: { background: "#4fc3ff" },
    },
  },
  images: ["public/images/KukuysLogo.png"],
});
