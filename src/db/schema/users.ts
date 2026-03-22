import {
  pgTable,
  uuid,
  varchar,
  text,
  boolean,
  timestamp,
  integer,
  primaryKey,
  unique,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { screens, apps, prompts } from "./apps";
import { user } from "./auth";

export type SubscriptionTier = "free" | "pro" | "max";

// User profiles (extends better-auth user)
export const userProfiles = pgTable("user_profiles", {
  id: text("id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  displayName: varchar("display_name", { length: 255 }),
  avatarUrl: text("avatar_url"),
  subscriptionTier: varchar("subscription_tier", { length: 20 })
    .default("free")
    .$type<SubscriptionTier>(),
  lemonsqueezyCustomerId: varchar("lemonsqueezy_customer_id", { length: 255 }),
  subscriptionEndsAt: timestamp("subscription_ends_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
}, (table) => ({
  lsCustomerIdIdx: uniqueIndex("user_profiles_ls_customer_id_idx").on(table.lemonsqueezyCustomerId),
}));

// User saved screens
export const savedScreens = pgTable(
  "saved_screens",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "cascade" }),
    screenId: uuid("screen_id")
      .notNull()
      .references(() => screens.id, { onDelete: "cascade" }),
    savedAt: timestamp("saved_at", { withTimezone: true }).defaultNow(),
  },
  (table) => ({
    userScreenUnique: unique("saved_screens_user_screen_unique").on(table.userId, table.screenId),
    userIdIdx: index("saved_screens_user_id_idx").on(table.userId),
  })
);

// Collections
export const collections = pgTable(
  "collections",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 255 }).notNull(),
    description: text("description"),
    isPublic: boolean("is_public").default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  },
  (table) => ({
    userIdIdx: index("collections_user_id_idx").on(table.userId),
  })
);

// Collection screens junction
export const collectionScreens = pgTable(
  "collection_screens",
  {
    collectionId: uuid("collection_id")
      .notNull()
      .references(() => collections.id, { onDelete: "cascade" }),
    screenId: uuid("screen_id")
      .notNull()
      .references(() => screens.id, { onDelete: "cascade" }),
    addedAt: timestamp("added_at", { withTimezone: true }).defaultNow(),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.collectionId, table.screenId] }),
  })
);

// App ratings
export const appRatings = pgTable(
  "app_ratings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "cascade" }),
    appId: uuid("app_id")
      .notNull()
      .references(() => apps.id, { onDelete: "cascade" }),
    rating: integer("rating").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  },
  (table) => ({
    userAppUnique: unique("app_ratings_user_app_unique").on(table.userId, table.appId),
    appIdIdx: index("app_ratings_app_id_idx").on(table.appId),
  })
);

// Prompt ratings
export const promptRatings = pgTable(
  "prompt_ratings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "cascade" }),
    promptId: uuid("prompt_id")
      .notNull()
      .references(() => prompts.id, { onDelete: "cascade" }),
    isPositive: boolean("is_positive").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  },
  (table) => ({
    userPromptUnique: unique("prompt_ratings_user_prompt_unique").on(table.userId, table.promptId),
    promptIdIdx: index("prompt_ratings_prompt_id_idx").on(table.promptId),
    userIdIdx: index("prompt_ratings_user_id_idx").on(table.userId),
  })
);

// Relations
export const userProfilesRelations = relations(userProfiles, ({ one, many }) => ({
  user: one(user, { fields: [userProfiles.id], references: [user.id] }),
  savedScreens: many(savedScreens),
  collections: many(collections),
  appRatings: many(appRatings),
  promptRatings: many(promptRatings),
}));

export const collectionsRelations = relations(collections, ({ one, many }) => ({
  user: one(userProfiles, { fields: [collections.userId], references: [userProfiles.id] }),
  screens: many(collectionScreens),
}));

export const savedScreensRelations = relations(savedScreens, ({ one }) => ({
  user: one(userProfiles, { fields: [savedScreens.userId], references: [userProfiles.id] }),
  screen: one(screens, { fields: [savedScreens.screenId], references: [screens.id] }),
}));

export const collectionScreensRelations = relations(collectionScreens, ({ one }) => ({
  collection: one(collections, { fields: [collectionScreens.collectionId], references: [collections.id] }),
  screen: one(screens, { fields: [collectionScreens.screenId], references: [screens.id] }),
}));

export const appRatingsRelations = relations(appRatings, ({ one }) => ({
  user: one(userProfiles, { fields: [appRatings.userId], references: [userProfiles.id] }),
  app: one(apps, { fields: [appRatings.appId], references: [apps.id] }),
}));

export const promptRatingsRelations = relations(promptRatings, ({ one }) => ({
  user: one(userProfiles, { fields: [promptRatings.userId], references: [userProfiles.id] }),
  prompt: one(prompts, { fields: [promptRatings.promptId], references: [prompts.id] }),
}));

// Type exports
export type UserProfile = typeof userProfiles.$inferSelect;
export type NewUserProfile = typeof userProfiles.$inferInsert;
export type Collection = typeof collections.$inferSelect;
export type NewCollection = typeof collections.$inferInsert;
export type SavedScreen = typeof savedScreens.$inferSelect;
export type NewSavedScreen = typeof savedScreens.$inferInsert;
