import { sql } from "drizzle-orm";
import { index, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const skillBlocks = sqliteTable(
    "skill_blocks",
    {
        id: text("id")
            .primaryKey()
            .$defaultFn(() => crypto.randomUUID()),
        userId: text("user_id").notNull(),
        slug: text("slug").notNull(),
        title: text("title").notNull(),
        category: text("category").notNull().default("general"),
        content: text("content").notNull(),
        createdAt: text("created_at")
            .notNull()
            .default(sql`(CURRENT_TIMESTAMP)`),
        updatedAt: text("updated_at")
            .notNull()
            .default(sql`(CURRENT_TIMESTAMP)`),
    },
    (table) => [
        uniqueIndex("uq_blocks_user_slug").on(table.userId, table.slug),
        index("idx_blocks_user").on(table.userId),
    ]
);

export const skills = sqliteTable(
    "skills",
    {
        id: text("id")
            .primaryKey()
            .$defaultFn(() => crypto.randomUUID()),
        userId: text("user_id").notNull(),
        slug: text("slug").notNull(),
        title: text("title").notNull(),
        rawContent: text("raw_content").notNull(),
        compiledContent: text("compiled_content").notNull(),
        createdAt: text("created_at")
            .notNull()
            .default(sql`(CURRENT_TIMESTAMP)`),
        updatedAt: text("updated_at")
            .notNull()
            .default(sql`(CURRENT_TIMESTAMP)`),
    },
    (table) => [
        uniqueIndex("uq_skills_user_slug").on(table.userId, table.slug),
        index("idx_skills_user").on(table.userId),
    ]
);

export type SkillBlock = typeof skillBlocks.$inferSelect;
export type Skill = typeof skills.$inferSelect;