import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import fs from "fs";
import path from "path";
import { componentTagger } from "lovable-tagger";

function readLocalEnv(filePath: string): Record<string, string> {
  const result: Record<string, string> = {};
  if (!fs.existsSync(filePath)) return result;
  for (const rawLine of fs.readFileSync(filePath, "utf-8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIndex = line.indexOf("=");
    if (eqIndex === -1) continue;
    const key = line.slice(0, eqIndex).trim();
    const value = line.slice(eqIndex + 1).trim().replace(/^['"]|['"]$/g, "");
    if (key) result[key] = value;
  }
  return result;
}

const isPlaceholder = (value: string | undefined, markers: string[]) =>
  !value || markers.some((m) => value.toLowerCase().includes(m));

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const localEnv = readLocalEnv(path.resolve(__dirname, ".env.local"));
  const define: Record<string, string> = {};

  if (
    isPlaceholder(process.env.VITE_SUPABASE_URL, ["your-project.supabase.co", "placeholder.supabase.co"]) &&
    localEnv.VITE_SUPABASE_URL
  ) {
    define["import.meta.env.VITE_SUPABASE_URL"] = JSON.stringify(localEnv.VITE_SUPABASE_URL);
  }

  if (
    isPlaceholder(process.env.VITE_SUPABASE_PUBLISHABLE_KEY, ["your-supabase-publishable-key", "placeholder"]) &&
    localEnv.VITE_SUPABASE_PUBLISHABLE_KEY
  ) {
    define["import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY"] = JSON.stringify(
      localEnv.VITE_SUPABASE_PUBLISHABLE_KEY,
    );
  }

  return {
    server: {
      host: "0.0.0.0",
      port: 3000,
      strictPort: true,
    },
    define,
    plugins: [react(), mode === "development" && componentTagger()].filter(Boolean),
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
  };
});
