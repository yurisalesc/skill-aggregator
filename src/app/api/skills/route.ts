import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { skillBlocks, skills } from "@/db/schema";
import { compileSkill } from "@/lib/compiler";
import { toSlug } from "@/lib/slug";

export async function GET() {
    const { userId } = await auth();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const list = await db
        .select()
        .from(skills)
        .where(eq(skills.userId, userId))
        .orderBy(desc(skills.updatedAt));

    return NextResponse.json(list);
}

export async function POST(req: Request) {
    const { userId } = await auth();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { title, rawContent, slug } = await req.json();
    if (!title?.trim() || !rawContent?.trim()) {
        return NextResponse.json({ error: "Title and content are required" }, { status: 400 });
    }

    const finalSlug = toSlug(slug || title);
    if (!finalSlug) {
        return NextResponse.json({ error: "Invalid slug" }, { status: 400 });
    }

    const userBlocks = await db
        .select()
        .from(skillBlocks)
        .where(eq(skillBlocks.userId, userId));

    const blocksMap = Object.fromEntries(userBlocks.map((b) => [b.slug, b.content]));
    const { compiled } = compileSkill(rawContent, blocksMap);

    try {
        const [created] = await db
            .insert(skills)
            .values({
                userId,
                slug: finalSlug,
                title: title.trim(),
                rawContent,
                compiledContent: compiled,
            })
            .returning();

        return NextResponse.json(created, { status: 201 });
    } catch (err: unknown) {
        const message = err instanceof Error ? err.message : "";
        if (message.includes("UNIQUE constraint failed")) {
            return NextResponse.json({ error: "Slug already exists" }, { status: 409 });
        }
        return NextResponse.json({ error: "Error saving the skill" }, { status: 500 });
    }
}