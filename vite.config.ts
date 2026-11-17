import { readFile } from "node:fs/promises";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    {
      name: "vision-local-loader",
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          if (
            req.url?.split("?")[0] !== "/vision/vision_wasm_module_internal.js"
          )
            return next();
          void readFile("public/vision/vision_wasm_module_internal.js")
            .then((data) => {
              res.setHeader("Content-Type", "text/javascript");
              res.end(data);
            })
            .catch(next);
        });
      },
    },
  ],
});
