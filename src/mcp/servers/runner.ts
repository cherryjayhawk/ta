import { spawn } from "child_process";

const target = process.env.npm_config_target || "dbServer";
const serverPath = `src/mcp/servers/${target}.ts`;

console.log(`[runner] Starting server: ${target} (${serverPath})`);

const proc = spawn("npx", ["tsx", serverPath], { stdio: "inherit", shell: true });

proc.on("close", (code) => {
  console.log(`\n[runner] Server exited with code ${code}`);
});
