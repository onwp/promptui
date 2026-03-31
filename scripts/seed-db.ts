/**
 * Database Seed Script
 * Seeds the database with app data from scraped-data directory
 *
 * Usage: DATABASE_URL="..." bun run scripts/seed-db.ts
 */

import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as fs from "fs";
import * as path from "path";
import { apps, appVersions, screens, appCategories } from "../src/db/schema/apps";

// Types for seed data
interface SeedApp {
  id: string;
  name: string;
  slug: string;
  category: string;
  platform: "ios" | "web";
  iconUrl: string;
  screenCount: number;
}

interface SeedScreenshot {
  id: string;
  appId: string;
  url: string;
  order: number;
}

// Configuration
const BATCH_SIZE = 500;
const SCRAPED_DATA_DIR = path.join(__dirname, "../scraped-data");

async function main() {
  console.log("🌱 Starting database seed...\n");

  // Connect to database
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
  });
  const db = drizzle(pool);

  try {
    // Load seed data
    console.log("📂 Loading seed data...");

    const appsData: SeedApp[] = JSON.parse(
      fs.readFileSync(path.join(SCRAPED_DATA_DIR, "seed-local-apps.json"), "utf-8")
    );

    const iosScreenshots: SeedScreenshot[] = JSON.parse(
      fs.readFileSync(path.join(SCRAPED_DATA_DIR, "seed-local-screenshots-ios.json"), "utf-8")
    );

    const webScreenshots: SeedScreenshot[] = JSON.parse(
      fs.readFileSync(path.join(SCRAPED_DATA_DIR, "seed-local-screenshots-web.json"), "utf-8")
    );

    const allScreenshots = [...iosScreenshots, ...webScreenshots];

    console.log(`  Apps: ${appsData.length}`);
    console.log(`  Screenshots: ${allScreenshots.length}`);
    console.log("");

    // Clear existing data
    console.log("🗑️  Clearing existing data...");
    await db.delete(screens);
    await db.delete(appCategories);
    await db.delete(appVersions);
    await db.delete(apps);
    console.log("  Done\n");

    // Insert apps (always use platform-suffixed slug to ensure uniqueness)
    console.log("📱 Inserting apps...");
    const seenSlugs = new Set<string>();
    const appRecords = appsData.map((app) => {
      // Always include platform in slug to guarantee uniqueness
      let slug = `${app.slug}-${app.platform}`;
      // Handle edge case of truly duplicate entries
      let counter = 1;
      while (seenSlugs.has(slug)) {
        slug = `${app.slug}-${app.platform}-${counter}`;
        counter++;
      }
      seenSlugs.add(slug);
      return {
        id: app.id,
        name: app.name,
        slug: slug,
        platform: app.platform,
        iconUrl: app.iconUrl,
        isNew: true,
      };
    });

    for (let i = 0; i < appRecords.length; i += BATCH_SIZE) {
      const batch = appRecords.slice(i, i + BATCH_SIZE);
      await db.insert(apps).values(batch);
      process.stdout.write(`\r  Progress: ${Math.min(i + BATCH_SIZE, appRecords.length)}/${appRecords.length}`);
    }
    console.log("\n  Done\n");

    // Insert app categories
    console.log("🏷️  Inserting categories...");
    const categoryRecords = appsData.map((app) => ({
      appId: app.id,
      category: app.category,
    }));

    for (let i = 0; i < categoryRecords.length; i += BATCH_SIZE) {
      const batch = categoryRecords.slice(i, i + BATCH_SIZE);
      await db.insert(appCategories).values(batch);
      process.stdout.write(`\r  Progress: ${Math.min(i + BATCH_SIZE, categoryRecords.length)}/${categoryRecords.length}`);
    }
    console.log("\n  Done\n");

    // Insert app versions (one per app)
    console.log("📦 Inserting app versions...");
    const versionMap = new Map<string, string>();

    const versionRecords = appsData.map((app) => {
      const versionId = crypto.randomUUID();
      versionMap.set(app.id, versionId);
      return {
        id: versionId,
        appId: app.id,
        versionLabel: "1.0",
        isLatest: true,
      };
    });

    for (let i = 0; i < versionRecords.length; i += BATCH_SIZE) {
      const batch = versionRecords.slice(i, i + BATCH_SIZE);
      await db.insert(appVersions).values(batch);
      process.stdout.write(`\r  Progress: ${Math.min(i + BATCH_SIZE, versionRecords.length)}/${versionRecords.length}`);
    }
    console.log("\n  Done\n");

    // Insert screens (generate new UUIDs to handle duplicates in source data)
    console.log("🖼️  Inserting screenshots...");
    const screenRecords = allScreenshots
      .filter((screenshot) => versionMap.has(screenshot.appId)) // Only screenshots with valid apps
      .map((screenshot) => ({
        id: crypto.randomUUID(), // Generate new unique ID
        appId: screenshot.appId,
        versionId: versionMap.get(screenshot.appId)!,
        imageUrl: screenshot.url,
        isHighlight: screenshot.order < 5, // First 5 screens are highlights
      }));
    console.log(`  Valid screenshots: ${screenRecords.length} (filtered from ${allScreenshots.length})`);

    for (let i = 0; i < screenRecords.length; i += BATCH_SIZE) {
      const batch = screenRecords.slice(i, i + BATCH_SIZE);
      await db.insert(screens).values(batch);
      process.stdout.write(`\r  Progress: ${Math.min(i + BATCH_SIZE, screenRecords.length)}/${screenRecords.length}`);
    }
    console.log("\n  Done\n");

    // Summary
    console.log("✅ Seed completed!");
    console.log(`  - ${appRecords.length} apps`);
    console.log(`  - ${categoryRecords.length} categories`);
    console.log(`  - ${versionRecords.length} app versions`);
    console.log(`  - ${screenRecords.length} screenshots`);
  } catch (error) {
    console.error("❌ Seed failed:", error);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

main();
