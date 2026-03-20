import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as fs from "fs";
import * as path from "path";
import { fileURLToPath } from "url";
import {
  apps,
  appCategories,
  appVersions,
  screens,
} from "../src/db/schema/apps";

const DATABASE_URL = process.env.DATABASE_URL;

if (!DATABASE_URL) {
  console.error("ERROR: DATABASE_URL environment variable is required");
  process.exit(1);
}

const pool = new Pool({ connectionString: DATABASE_URL });
const db = drizzle(pool);

// F6 fix: Use __dirname equivalent instead of process.cwd()
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Shape of each app in app-source-mobile-apps.json / app-source-web-apps.json
 * (produced by the Chrome extension importer)
 */
interface ScrapedApp {
  appId: string;
  name: string;
  slug?: string;
  platform: string; // F14 fix: Accept any platform string from JSON
  category: string;
  tagline?: string;
  iconUrl?: string;
  screenCount: number;
  screenUrls: string[];
  versionId?: string;
}

/**
 * Clean Bytescale URLs by removing width/height/quality limiter params
 * so we get full-resolution, non-blurred images.
 * F13 fix: Unified implementation matching importer logic
 */
function cleanBytescaleUrl(url: string): string {
  if (!url) return url;
  try {
    const urlObj = new URL(url);
    // Strip known limiter params for all URLs
    for (const p of ["w", "h", "width", "height", "fit", "q", "quality", "blur"]) {
      urlObj.searchParams.delete(p);
    }
    // For bytescale URLs, strip all remaining query params too
    if (url.includes("bytescale.app-source.com") || url.includes("upcdn.io")) {
      return `${urlObj.origin}${urlObj.pathname}`;
    }
    return urlObj.toString();
  } catch {
    return url.split("?")[0];
  }
}

/**
 * Generate a URL-safe slug from an app name.
 * Adds platform suffix for uniqueness since iOS and web apps can share names.
 */
function generateSlug(name: string, platform: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .substring(0, 80);
  return `${base}-${platform}`;
}

/**
 * Extract screen UUID from a bytescale URL.
 * Supports patterns: /app_screens/{uuid}.ext and /screens/{uuid}.ext
 * F9 fix: Support more URL patterns
 */
function extractScreenId(url: string): string | null {
  // Try app_screens pattern first
  const match = url.match(/(?:app_screens|screens)\/([a-f0-9-]{36})\.(png|webp|jpg)/i);
  return match ? match[1] : null;
}

const BATCH_SIZE = 50;

async function seed() {
  console.log("=== PromptUI Database Seeder ===\n");

  // F6 fix: Use script directory instead of cwd
  const dataDir = path.join(__dirname, "..", "scraped-data");

  // Load both iOS and web app data
  const mobileFile = path.join(dataDir, "app-source-mobile-apps.json");
  const webFile = path.join(dataDir, "app-source-web-apps.json");

  const allApps: ScrapedApp[] = [];

  if (fs.existsSync(mobileFile)) {
    const mobileApps: ScrapedApp[] = JSON.parse(fs.readFileSync(mobileFile, "utf-8"));
    console.log(`Loaded ${mobileApps.length} iOS apps`);
    allApps.push(...mobileApps);
  } else {
    console.warn(`Warning: ${mobileFile} not found`);
  }

  if (fs.existsSync(webFile)) {
    const webApps: ScrapedApp[] = JSON.parse(fs.readFileSync(webFile, "utf-8"));
    console.log(`Loaded ${webApps.length} web apps`);
    allApps.push(...webApps);
  } else {
    console.warn(`Warning: ${webFile} not found`);
  }

  if (allApps.length === 0) {
    console.error("No apps found. Run the importer first.");
    process.exit(1);
  }

  // F14 fix: Filter to only supported platforms
  const supportedPlatforms = new Set(["ios", "web"]);
  const platformFiltered = allApps.filter((app) => {
    if (!supportedPlatforms.has(app.platform)) {
      console.warn(`Skipping app "${app.name}" with unsupported platform: ${app.platform}`);
      return false;
    }
    return true;
  });

  // Deduplicate by appId
  const seen = new Set<string>();
  const uniqueApps = platformFiltered.filter((app) => {
    if (seen.has(app.appId)) return false;
    seen.add(app.appId);
    return true;
  });

  console.log(`\nTotal unique apps to seed: ${uniqueApps.length}`);

  let appsInserted = 0;
  let screensInserted = 0;
  let screensSkipped = 0; // F9 fix: Track skipped screens
  let categoriesInserted = 0;
  let versionsInserted = 0;
  let errors = 0;

  // Process in batches for memory efficiency and resilience
  for (let i = 0; i < uniqueApps.length; i += BATCH_SIZE) {
    const batch = uniqueApps.slice(i, i + BATCH_SIZE);
    const batchNum = Math.floor(i / BATCH_SIZE) + 1;
    const totalBatches = Math.ceil(uniqueApps.length / BATCH_SIZE);

    try {
      await db.transaction(async (tx) => {
        for (const appData of batch) {
          const slug = appData.slug || generateSlug(appData.name, appData.platform);
          const cleanedIconUrl = appData.iconUrl ? cleanBytescaleUrl(appData.iconUrl) : null;

          // 1. Insert app (F1/F2 fix: proper error logging, simplified insert)
          try {
            await tx
              .insert(apps)
              .values({
                id: appData.appId,
                name: appData.name,
                slug: slug,
                platform: appData.platform as "ios" | "web",
                tagline: appData.tagline || null,
                iconUrl: cleanedIconUrl,
                rating: "0",
                ratingCount: 0,
                isNew: true,
              })
              .onConflictDoNothing();
            appsInserted++;
          } catch (err) {
            console.warn(`  Warning: Failed to insert app "${appData.name}":`, (err as Error).message);
            errors++;
            continue;
          }

          // 2. Insert category (F1 fix: log errors)
          if (appData.category) {
            try {
              await tx
                .insert(appCategories)
                .values({
                  appId: appData.appId,
                  category: appData.category,
                })
                .onConflictDoNothing();
              categoriesInserted++;
            } catch (err) {
              console.warn(`  Warning: Failed to insert category for "${appData.name}":`, (err as Error).message);
            }
          }

          // 3. Insert app version (F1 fix: log errors)
          const versionId = appData.versionId || crypto.randomUUID();
          try {
            await tx
              .insert(appVersions)
              .values({
                id: versionId,
                appId: appData.appId,
                versionLabel: "1.0",
                isLatest: true,
              })
              .onConflictDoNothing();
            versionsInserted++;
          } catch (err) {
            console.warn(`  Warning: Failed to insert version for "${appData.name}":`, (err as Error).message);
          }

          // 4. Insert screens from screenUrls
          if (appData.screenUrls && appData.screenUrls.length > 0) {
            for (let si = 0; si < appData.screenUrls.length; si++) {
              const rawUrl = appData.screenUrls[si];
              const cleanUrl = cleanBytescaleUrl(rawUrl);
              const screenId = extractScreenId(rawUrl);

              if (!screenId) {
                screensSkipped++; // F9 fix: Count skipped screens
                continue;
              }

              try {
                await tx
                  .insert(screens)
                  .values({
                    id: screenId,
                    appId: appData.appId,
                    versionId: versionId,
                    imageUrl: cleanUrl,
                    thumbnailUrl: cleanUrl,
                    isHighlight: si === 0, // First screen = highlight (used for preview)
                  })
                  .onConflictDoNothing();
                screensInserted++;
              } catch (err) {
                console.warn(`  Warning: Failed to insert screen ${screenId}:`, (err as Error).message);
              }
            }
          }
        }
      });

      console.log(
        `  Batch ${batchNum}/${totalBatches}: ${batch.length} apps processed ` +
        `(${appsInserted} apps, ${screensInserted} screens total)`
      );
    } catch (error) {
      console.error(`  Batch ${batchNum} failed:`, error);
      errors += batch.length;
    }
  }

  console.log("\n=== Seed Complete ===");
  console.log(`Apps inserted:       ${appsInserted}`);
  console.log(`Versions inserted:   ${versionsInserted}`);
  console.log(`Categories inserted: ${categoriesInserted}`);
  console.log(`Screens inserted:    ${screensInserted}`);
  if (screensSkipped > 0) console.log(`Screens skipped:     ${screensSkipped} (no extractable UUID)`);
  if (errors > 0) console.log(`Errors:              ${errors}`);

  await pool.end();
}

seed().catch((error) => {
  console.error("Seed failed:", error);
  process.exit(1);
});
