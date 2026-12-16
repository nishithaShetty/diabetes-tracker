const { spawn } = require("child_process");
const path = require("path");

const isWin = process.platform === "win32";
const python = path.join(".venv", isWin ? "Scripts" : "bin", isWin ? "python.exe" : "python");

const children = [];

function run(label, command, args) {
  const child = spawn(command, args, {
    stdio: "inherit",
    shell: isWin,
    env: process.env,
  });
  child.on("exit", (code) => {
    if (code && code !== 0) {
      console.error(`[${label}] exited with code ${code}`);
      shutdown(code || 1);
    }
  });
  children.push(child);
  return child;
}

function shutdown(code = 0) {
  for (const child of children) {
    if (!child.killed) child.kill();
  }
  process.exit(code);
}

process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));

console.log("Starting Flask API + React app…");
run("server", python, ["backend/app.py"]);
run("client", isWin ? "npm.cmd" : "npm", ["start"]);
