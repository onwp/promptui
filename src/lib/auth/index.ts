import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "@/db";
import { userProfiles } from "@/db/schema";
import { logger } from "@/lib/logger";
import { env } from "@/lib/env";
import { sendEmail, WelcomeEmail } from "@/lib/email";

export const auth = betterAuth({
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL || env.NEXT_PUBLIC_APP_URL,
  database: drizzleAdapter(db, {
    provider: "pg",
  }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false,
    minPasswordLength: 8,
  },
  databaseHooks: {
    user: {
      create: {
        after: async (user) => {
          try {
            await db
              .insert(userProfiles)
              .values({
                id: user.id,
                displayName: user.name || null,
                avatarUrl: user.image || null,
              })
              .onConflictDoNothing();
          } catch (error) {
            logger.error("Failed to create user profile", {
              userId: user.id,
              error: error instanceof Error ? error.message : "Unknown",
            });
          }

          // Send welcome email (non-blocking — don't fail signup if email fails)
          if (env.POSTMARK_API_TOKEN && user.email) {
            sendEmail({
              to: user.email,
              subject: "Welcome to PromptUI",
              react: WelcomeEmail({ name: user.name || "there" }),
            }).catch((error) => {
              logger.error("Failed to send welcome email", {
                userId: user.id,
                error: error instanceof Error ? error.message : "Unknown",
              });
            });
          }
        },
      },
    },
  },
  socialProviders: {
    ...(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
      ? {
          google: {
            clientId: env.GOOGLE_CLIENT_ID,
            clientSecret: env.GOOGLE_CLIENT_SECRET,
          },
        }
      : {}),
    ...(env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET
      ? {
          github: {
            clientId: env.GITHUB_CLIENT_ID,
            clientSecret: env.GITHUB_CLIENT_SECRET,
          },
        }
      : {}),
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 days
    updateAge: 60 * 60 * 24, // 1 day
    cookieCache: {
      enabled: true,
      maxAge: 5 * 60, // 5 minutes
    },
  },
  trustedOrigins: [env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"],
});

export type Auth = typeof auth;
