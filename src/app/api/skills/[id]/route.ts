import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { skillBlocks, skills } from "@/db/schema";
import { compileSkill } from "@/lib/compiler";
import { toSlug } from "@/lib/slug";
import { isValidUuid } from "@/lib/validation";

export async function PATCH(
    req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    const { userId } = await auth();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    if (!isValidUuid(id)) {
        return NextResponse.json({ error: "Invalid ID" }, { status: 400 });
    }

    const { title, rawContent, slug } = await req.json();
    const normalizedSlug = slug !== undefined ? toSlug(slug) : undefined;
    if (slug !== undefined && !normalizedSlug) {
        return NextResponse.json({ error: "Invalid slug" }, { status: 400 });
    }

    let compiledContent: string | undefined;
    if (rawContent !== undefined) {
        const userBlocks = await db
            .select()
            .from(skillBlocks)
            .where(eq(skillBlocks.userId, userId));

        const blocksMap = Object.fromEntries(userBlocks.map((b) => [b.slug, b.content]));
        compiledContent = compileSkill(rawContent, blocksMap).compiled;
    }

    try {
        const [updated] = await db
            .update(skills)
            .set({
                ...(title?.trim() && { title: title.trim() }),
                ...(normalizedSlug && { slug: normalizedSlug }),
                ...(rawContent !== undefined && { rawContent, compiledContent }),
                updatedAt: sql`CURRENT_TIMESTAMP`,
            })
            .where(and(eq(skills.id, id), eq(skills.userId, userId)))
            .returning();

        if (!updated) {
            return NextResponse.json({ error: "Skill not found" }, { status: 404 });
        }

        return NextResponse.json(updated);
    } catch (err: unknown) {
        const message = err instanceof Error ? err.message : "";
        if (message.includes("UNIQUE constraint failed")) {
            return NextResponse.json({ error: "Slug already exists" }, { status: 409 });
        }
        return NextResponse.json({ error: "Error updating the skill" }, { status: 500 });
    }
}

export async function DELETE(
    _req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    const { userId } = await auth();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    if (!isValidUuid(id)) {
        return NextResponse.json({ error: "Invalid ID" }, { status: 400 });
    }

    const [deleted] = await db
        .delete(skills)
        .where(and(eq(skills.id, id), eq(skills.userId, userId)))
        .returning({ id: skills.id });

    if (!deleted) {
        return NextResponse.json({ error: "Skill not found" }, { status: 404 });
    }

    return NextResponse.json({ message: "Skill deleted successfully", deletedId: deleted.id });
}
