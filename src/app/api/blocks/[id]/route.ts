import { db } from "@/db";
import { skillBlocks } from "@/db/schema";
import { toSlug } from "@/lib/slug";
import { isValidUuid } from "@/lib/validation";
import { auth } from "@clerk/nextjs/server";
import { and, eq, sql } from "drizzle-orm";
import { NextResponse } from "next/server";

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

    const { title, category, content, slug } = await req.json();
    const normalizedSlug = slug !== undefined ? toSlug(slug) : undefined;
    if (slug !== undefined && !normalizedSlug) {
        return NextResponse.json({ error: "Invalid slug" }, { status: 400 });
    }

    try {
        const [updated] = await db
            .update(skillBlocks)
            .set({
                ...(title?.trim() && { title: title.trim() }),
                ...(category?.trim() && { category: category.trim().toLowerCase() }),
                ...(content !== undefined && { content }),
                ...(normalizedSlug && { slug: normalizedSlug }),
                updatedAt: sql`CURRENT_TIMESTAMP`,
            })
            .where(and(eq(skillBlocks.id, id), eq(skillBlocks.userId, userId)))
            .returning();

        if (!updated) {
            return NextResponse.json({ error: "Block not found" }, { status: 404 });
        }

        return NextResponse.json(updated);
    } catch (err: unknown) {
        const message = err instanceof Error ? err.message : "";
        if (message.includes("UNIQUE constraint failed")) {
            return NextResponse.json({ error: "Slug already exists" }, { status: 409 });
        }
        return NextResponse.json({ error: "Error updating the block" }, { status: 500 });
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
        .delete(skillBlocks)
        .where(and(eq(skillBlocks.id, id), eq(skillBlocks.userId, userId)))
        .returning({ id: skillBlocks.id });

    if (!deleted) {
        return NextResponse.json({ error: "Block not found" }, { status: 404 });
    }

    return NextResponse.json({ message: "Block deleted successfully", deletedId: deleted.id });
}