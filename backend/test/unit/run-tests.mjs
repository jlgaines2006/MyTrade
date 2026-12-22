import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../../..");
const tscBin = path.join(repoRoot, "backend", "trader-service", "node_modules", "typescript", "bin", "tsc");

// 1. Compile unit tests + referenced backend TypeScript files
execFileSync(process.execPath, [tscBin, "-p", path.join(__dirname, "tsconfig.json")], {
    stdio: "inherit",
});

// 2. Run all compiled unit tests with Node's built-in node:test runner
const nodePathEntries = [
    path.join(repoRoot, "backend", "trader-service", "node_modules"),
    path.join(repoRoot, "backend", "user-service", "node_modules"),
    path.join(repoRoot, "backend", "price-update-service", "node_modules"),
    path.join(repoRoot, "backend", "backend-shared", "node_modules"),
    path.join(repoRoot, "backend", "backend-models", "node_modules"),
    path.join(repoRoot, "database", "node_modules"),
];

execFileSync(
    process.execPath,
    ["--test", path.join(__dirname, "dist", "backend", "test", "unit", "**", "*.test.js")],
    {
        stdio: "inherit",
        env: {
            ...process.env,
            NODE_PATH: nodePathEntries.join(path.delimiter),
        },
    }
);
