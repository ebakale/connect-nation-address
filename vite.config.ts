import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [
    react(),
    mode === 'development' &&
    componentTagger(),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      
      
    },
    dedupe: ["react", "react-dom", "react/jsx-runtime", "react/jsx-dev-runtime"],
  },
  optimizeDeps: {
    // Prevent multiple React copies in dev pre-bundle and ensure single React instance
    exclude: [
      '@tanstack/react-query'
    ],
    include: [
      'qrcode', 
      'react-leaflet', 
      '@react-leaflet/core', 
      'leaflet',
      '@googlemaps/js-api-loader'
    ]
  },
  esbuild: {
    // Production bundles drop debug logging: these calls are marked
    // side-effect free, so the minifier removes them. console.warn and
    // console.error are kept so real problems still reach the console.
    pure: mode === 'production' ? ['console.log', 'console.debug', 'console.info'] : [],
  },
  build: {
    rollupOptions: {
      output: {
      },
    },
  },
}));
