#!/usr/bin/env node
/**
 * HotelOS Rollback Script
 *
 * Usage:
 *   node scripts/rollback/rollback.js [environment] [previous-tag]
 *
 * Environments: staging, production (default: staging)
 *
 * This script:
 * 1. Verifies the working tree is clean
 * 2. Checks out the previous tag
 * 3. Reinstalls dependencies
 * 4. Rebuilds frontends
 * 5. Outputs restart instructions
 */

import { execSync } from "node:child_process";
import { existsSync } from "node:fs";

const env = process.argv[2] || "staging";
const previousTag = process.argv[3];

const validEnvironments = ["staging", "production"];
if (!validEnvironments.includes(env)) {
  console.error(
    `Invalid environment: ${env}. Must be one of: ${validEnvironments.join(", ")}`,
  );
  process.exit(1);
}

if (!previousTag) {
  console.error(
    "Usage: node scripts/rollback/rollback.js <environment> <previous-tag>",
  );
  console.error(
    "\nExample: node scripts/rollback/rollback.js production release/production/1.0.0-2026-12-01",
  );
  console.error("\nAvailable tags:");
  try {
    const tags = execSync("git tag --sort=-version:refname | head -10", {
      encoding: "utf8",
    });
    console.log(tags);
  } catch {
    console.log("  (no tags found)");
  }
  process.exit(1);
}

const rootDir = process.cwd();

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
      "❌ Working tree is not clean. Commit or stash changes before rolling back.",
    );
    console.log(status);
    process.exit(1);
  }
  console.log("✅ Working tree is clean");
}

function verifyTagExists(tag) {
  console.log(`\n🔍 Verifying tag ${tag} exists...`);
  try {
    execSync(`git rev-parse ${tag}`, { stdio: "pipe" });
    console.log(`✅ Tag ${tag} found`);
  } catch {
    console.error(`❌ Tag ${tag} not found`);
    process.exit(1);
  }
}

async function main() {
  console.log(`🔄 HotelOS Rollback — Environment: ${env}`);
  console.log("=".repeat(60));
  console.log(`Rolling back to: ${previousTag}`);

  checkCleanTree();
  verifyTagExists(previousTag);

  console.log(`\n📦 Checking out ${previousTag}...`);
  run(`git checkout ${previousTag}`);

  console.log(`\n📥 Installing dependencies...`);
  run("pnpm install --frozen-lockfile");

  console.log(`\n🏗️  Building frontend apps...`);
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

  console.log("\n" + "=".repeat(60));
  console.log("✅ Rollback preparation complete!");
  console.log("\nNext steps:");
  console.log(
    `  1. Restart the backend: pm2 restart backend (or docker-compose restart)`,
  );
  console.log(
    `  2. Verify health: curl -f https://api.${env}.hotelos.com/api/v1/health`,
  );
  console.log(
    `  3. If issues persist, consider database rollback using mongorestore`,
  );
}

main().catch((err) => {
  console.error("Rollback failed:", err.message);
  process.exit(1);
});
