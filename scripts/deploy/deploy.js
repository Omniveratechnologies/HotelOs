#!/usr/bin/env node
/**
 * HotelOS Deploy Script
 *
 * Usage:
 *   node scripts/deploy/deploy.js [environment]
 *
 * Environments: staging, production (default: staging)
 *
 * This script:
 * 1. Verifies the working tree is clean
 * 2. Runs lint, typecheck, and tests
 * 3. Builds all frontend apps
 * 4. Creates a git tag for the release
 * 5. Outputs deployment instructions
 */

import { execSync } from "node:child_process";
import { existsSync } from "node:fs";
import { readFileSync } from "node:fs";
import { assertProductionEnv } from "../validate-production-env.js";

const env = process.argv[2] || "staging";
const validEnvironments = ["staging", "production"];
const envFileArg = process.argv.find((a) => a.startsWith("--env-file="));
const envFile = envFileArg ? envFileArg.slice("--env-file=".length) : null;

if (!validEnvironments.includes(env)) {
  console.error(
    `Invalid environment: ${env}. Must be one of: ${validEnvironments.join(", ")}`,
  );
  process.exit(1);
}

const rootDir = process.cwd();
const packageJson = JSON.parse(readFileSync(`${rootDir}/package.json`, "utf8"));

function run(command, options = {}) {
  console.log(`$ ${command}`);
  try {
    execSync(command, {
      stdio: "inherit",
      cwd: options.cwd || rootDir,
      ...options,
    });
  } catch (error) {
    console.error(`\n❌ Command failed: ${command}`);
    process.exit(1);
  }
}

function checkCleanTree() {
  console.log("\n📋 Checking working tree is clean...");
  const status = execSync("git status --porcelain", {
    encoding: "utf8",
  }).trim();
  if (status) {
    console.error(
      "❌ Working tree is not clean. Commit or stash changes before deploying.",
    );
    console.log(status);
    process.exit(1);
  }
  console.log("✅ Working tree is clean");
}

function runChecks() {
  console.log("\n🔍 Running pre-deploy checks...");
  run("pnpm lint");
  run("pnpm typecheck");
  run("pnpm test");

  if (env === "production") {
    console.log("\n🔐 Validating production environment...");
    try {
      assertProductionEnv({ envFile });
    } catch (error) {
      console.error(`\n❌ ${error.message}`);
      console.error(
        "   Supply production values via --env-file=<path>, exported env vars, or apps/*/.env.production files.",
      );
      process.exit(1);
    }
    console.log("✅ Production environment validated");
  }

  console.log("✅ All checks passed");
}

function buildFrontends() {
  console.log("\n🏗️  Building frontend apps...");
  const apps = [
    "super-admin",
    "sub-admin",
    "receptionist",
    "guest",
    "marketing",
    "kiosk",
    "table-order",
    "self-checkin",
    "kitchen",
  ];
  for (const app of apps) {
    const appDir = `apps/${app}`;
    if (existsSync(`${appDir}/package.json`)) {
      console.log(`  Building ${app}...`);
      run(`pnpm --filter ${app} build`);
    }
  }
  console.log("✅ All frontends built");
}

function createTag() {
  const version = packageJson.version || "1.0.0";
  const tag = `release/${env}/${version}-${new Date().toISOString().slice(0, 10)}`;
  console.log(`\n🏷️  Creating git tag: ${tag}`);
  run(`git tag -a ${tag} -m "Release ${env} ${version}"`);
  console.log(`✅ Tag ${tag} created`);
  console.log(`\n📤 Push the tag with: git push origin ${tag}`);
}

async function main() {
  console.log(`🚀 HotelOS Deploy — Environment: ${env}`);
  console.log("=".repeat(60));

  checkCleanTree();
  runChecks();
  buildFrontends();
  createTag();

  console.log("\n" + "=".repeat(60));
  console.log("✅ Deploy preparation complete!");
  console.log("\nNext steps:");
  console.log(
    `  1. Push the tag: git push origin release/${env}/${packageJson.version}-*`,
  );
  console.log(`  2. Deploy to ${env} using your CI/CD pipeline or Docker:`);
  console.log(`     docker-compose -f docker-compose.${env}.yml up -d`);
  console.log(
    `  3. Verify health: curl -f https://api.${env}.hotelos.com/api/v1/health`,
  );
}

main().catch((err) => {
  console.error("Deploy failed:", err.message);
  process.exit(1);
});
