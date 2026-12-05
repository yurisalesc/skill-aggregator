import { db } from "@/db";
import { skillBlocks } from "@/db/schema";
import { toSlug } from "@/lib/slug";
import { auth } from "@clerk/nextjs/server";
import { desc, eq, sql } from "drizzle-orm";
import { NextResponse } from "next/server";

export async function GET() {
    const { userId } = await auth();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const blocks = await db
        .select()
        .from(skillBlocks)
        .where(eq(skillBlocks.userId, userId))
        .orderBy(desc(skillBlocks.updatedAt));

    return NextResponse.json(blocks);
}

export async function POST(req: Request) {
    const { userId } = await auth();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { title, category, content, slug } = await req.json();
    if (!title?.trim() || !content?.trim()) {
        return NextResponse.json({ error: "Title and content are required" }, { status: 400 });
    }

    const finalSlug = toSlug(slug || title);
    if (!finalSlug) {
        return NextResponse.json({ error: "Invalid slug" }, { status: 400 });
    }

    try {
        const [created] = await db
            .insert(skillBlocks)
            .values({
                userId,
                slug: finalSlug,
                title: title.trim(),
                category: (category || "general").trim().toLowerCase(),
                content,
                createdAt: sql`CURRENT_TIMESTAMP`,
            })
            .returning();
        return NextResponse.json(created, { status: 201 });
    } catch (err: unknown) {
        const message = err instanceof Error ? err.message : "";
        if (message.includes("UNIQUE constraint failed")) {
            return NextResponse.json({ error: "Slug already exists" }, { status: 409 });
        }
        return NextResponse.json({ error: "Error saving the block" }, { status: 500 });
    }
}