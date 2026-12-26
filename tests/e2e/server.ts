import { execFileSync, spawn } from "node:child_process";
import { localSupabase } from "../local-supabase";

const { API_URL, PUBLISHABLE_KEY } = localSupabase();
const env = {
  ...process.env,
  NEXT_PUBLIC_SUPABASE_URL: API_URL,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: PUBLISHABLE_KEY,
};
execFileSync("npx", ["next", "build"], { env, stdio: "inherit" });
const server = spawn("node", ["node_modules/next/dist/bin/next", "start", "-p", "3100"], { env, stdio: "inherit" });
for (const signal of ["SIGTERM", "SIGINT"] as const) process.on(signal, () => server.kill(signal));
server.on("exit", (code) => process.exit(code ?? 0));
