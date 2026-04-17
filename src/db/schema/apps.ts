import {
  pgTable,
  uuid,
  varchar,
  text,
  decimal,
  integer,
  boolean,
  timestamp,
  primaryKey,
  index,
  uniqueIndex,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { relations } from "drizzle-orm";

// Platform enum type
export type Platform = "ios" | "web";
export type PromptType = "v0" | "claude_cli" | "cursor" | "react_native" | "swift";

// Apps table
export const apps = pgTable(
  "apps",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: varchar("name", { length: 255 }).notNull(),
    slug: varchar("slug", { length: 255 }).notNull().unique(),
    platform: varchar("platform", { length: 20 }).notNull().$type<Platform>(),
    tagline: text("tagline"),
    iconUrl: text("icon_url"),
    rating: decimal("rating", { precision: 3, scale: 2 }).default("0"),
    ratingCount: integer("rating_count").default(0),
    isNew: boolean("is_new").default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().$onUpdate(() => new Date()),
  },
  (table) => ({
    platformIdx: index("apps_platform_idx").on(table.platform),
    platformRatingIdx: index("apps_platform_rating_idx").on(table.platform, table.ratingCount),
    platformCreatedIdx: index("apps_platform_created_idx").on(table.platform, table.createdAt),
  })
);

// App categories junction table
export const appCategories = pgTable(
  "app_categories",
  {
    appId: uuid("app_id")
      .notNull()
      .references(() => apps.id, { onDelete: "cascade" }),
    category: varchar("category", { length: 100 }).notNull(),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.appId, table.category] }),
    categoryIdx: index("app_categories_category_idx").on(table.category),
  })
);

// App versions
export const appVersions = pgTable(
  "app_versions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    appId: uuid("app_id")
      .notNull()
      .references(() => apps.id, { onDelete: "cascade" }),
    versionLabel: varchar("version_label", { length: 50 }),
    isLatest: boolean("is_latest").default(false),
    uploadedAt: timestamp("uploaded_at", { withTimezone: true }).defaultNow(),
  },
  (table) => ({
    appIdIdx: index("app_versions_app_id_idx").on(table.appId),
    latestUniqueIdx: uniqueIndex("app_versions_latest_unique")
      .on(table.appId)
      .where(sql`is_latest = true`),
  })
);

// Screens
export const screens = pgTable(
  "screens",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    appId: uuid("app_id")
      .notNull()
      .references(() => apps.id, { onDelete: "cascade" }),
    versionId: uuid("version_id")
      .notNull()
      .references(() => appVersions.id, { onDelete: "cascade" }),
    imageUrl: text("image_url").notNull(),
    thumbnailUrl: text("thumbnail_url"),
    blurDataUrl: text("blur_data_url"),
    width: integer("width"),
    height: integer("height"),
    isHighlight: boolean("is_highlight").default(false),
    uploadDate: timestamp("upload_date", { withTimezone: true }).defaultNow(),
  },
  (table) => ({
    appIdIdx: index("screens_app_id_idx").on(table.appId),
    versionIdIdx: index("screens_version_id_idx").on(table.versionId),
  })
);

// Screen patterns junction table
export const screenPatterns = pgTable(
  "screen_patterns",
  {
    screenId: uuid("screen_id")
      .notNull()
      .references(() => screens.id, { onDelete: "cascade" }),
    pattern: varchar("pattern", { length: 100 }).notNull(),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.screenId, table.pattern] }),
    patternIdx: index("screen_patterns_pattern_idx").on(table.pattern),
  })
);

// Screen UI elements junction table
export const screenElements = pgTable(
  "screen_elements",
  {
    screenId: uuid("screen_id")
      .notNull()
      .references(() => screens.id, { onDelete: "cascade" }),
    element: varchar("element", { length: 100 }).notNull(),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.screenId, table.element] }),
    elementIdx: index("screen_elements_element_idx").on(table.element),
  })
);

// Flows (user journeys)
export const flows = pgTable(
  "flows",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    appId: uuid("app_id")
      .notNull()
      .references(() => apps.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 255 }).notNull(),
    flowAction: varchar("flow_action", { length: 100 }),
    parentFlowId: uuid("parent_flow_id").references((): AnyPgColumn => flows.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  },
  (table) => ({
    appIdIdx: index("flows_app_id_idx").on(table.appId),
  })
);

// Flow screens junction table
export const flowScreens = pgTable(
  "flow_screens",
  {
    flowId: uuid("flow_id")
      .notNull()
      .references(() => flows.id, { onDelete: "cascade" }),
    screenId: uuid("screen_id")
      .notNull()
      .references(() => screens.id, { onDelete: "cascade" }),
    orderIndex: integer("order_index").notNull(),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.flowId, table.screenId] }),
    flowIdOrderIdx: index("flow_screens_flow_id_order_idx").on(table.flowId, table.orderIndex),
  })
);

// UI Elements (cropped views)
export const uiElements = pgTable(
  "ui_elements",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    screenId: uuid("screen_id")
      .notNull()
      .references(() => screens.id, { onDelete: "cascade" }),
    elementType: varchar("element_type", { length: 100 }).notNull(),
    cropX: integer("crop_x"),
    cropY: integer("crop_y"),
    cropWidth: integer("crop_width"),
    cropHeight: integer("crop_height"),
    cropImageUrl: text("crop_image_url"),
  },
  (table) => ({
    screenIdIdx: index("ui_elements_screen_id_idx").on(table.screenId),
  })
);

// Prompts
export const prompts = pgTable(
  "prompts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    screenId: uuid("screen_id")
      .notNull()
      .references(() => screens.id, { onDelete: "cascade" }),
    promptType: varchar("prompt_type", { length: 50 }).notNull().$type<PromptType>(),
    promptText: text("prompt_text").notNull(),
    qualityScore: decimal("quality_score", { precision: 3, scale: 2 }),
    positiveVotes: integer("positive_votes").default(0),
    negativeVotes: integer("negative_votes").default(0),
    generatedAt: timestamp("generated_at", { withTimezone: true }).defaultNow(),
  },
  (table) => ({
    screenIdIdx: index("prompts_screen_id_idx").on(table.screenId),
  })
);

// Relations
export const appsRelations = relations(apps, ({ many }) => ({
  categories: many(appCategories),
  versions: many(appVersions),
  screens: many(screens),
  flows: many(flows),
}));

export const appVersionsRelations = relations(appVersions, ({ one, many }) => ({
  app: one(apps, { fields: [appVersions.appId], references: [apps.id] }),
  screens: many(screens),
}));

export const screensRelations = relations(screens, ({ one, many }) => ({
  app: one(apps, { fields: [screens.appId], references: [apps.id] }),
  version: one(appVersions, { fields: [screens.versionId], references: [appVersions.id] }),
  patterns: many(screenPatterns),
  elements: many(screenElements),
  prompts: many(prompts),
}));

export const promptsRelations = relations(prompts, ({ one }) => ({
  screen: one(screens, { fields: [prompts.screenId], references: [screens.id] }),
}));

export const appCategoriesRelations = relations(appCategories, ({ one }) => ({
  app: one(apps, { fields: [appCategories.appId], references: [apps.id] }),
}));

export const screenPatternsRelations = relations(screenPatterns, ({ one }) => ({
  screen: one(screens, { fields: [screenPatterns.screenId], references: [screens.id] }),
}));

export const screenElementsRelations = relations(screenElements, ({ one }) => ({
  screen: one(screens, { fields: [screenElements.screenId], references: [screens.id] }),
}));

export const flowsRelations = relations(flows, ({ one, many }) => ({
  app: one(apps, { fields: [flows.appId], references: [apps.id] }),
  parent: one(flows, { fields: [flows.parentFlowId], references: [flows.id], relationName: 'parentChild' }),
  children: many(flows, { relationName: 'parentChild' }),
  flowScreens: many(flowScreens),
}));

export const flowScreensRelations = relations(flowScreens, ({ one }) => ({
  flow: one(flows, { fields: [flowScreens.flowId], references: [flows.id] }),
  screen: one(screens, { fields: [flowScreens.screenId], references: [screens.id] }),
}));

export const uiElementsRelations = relations(uiElements, ({ one }) => ({
  screen: one(screens, { fields: [uiElements.screenId], references: [screens.id] }),
}));

// Type exports
export type App = typeof apps.$inferSelect;
export type NewApp = typeof apps.$inferInsert;
export type AppVersion = typeof appVersions.$inferSelect;
export type NewAppVersion = typeof appVersions.$inferInsert;
export type Screen = typeof screens.$inferSelect;
export type NewScreen = typeof screens.$inferInsert;
export type Prompt = typeof prompts.$inferSelect;
export type NewPrompt = typeof prompts.$inferInsert;
