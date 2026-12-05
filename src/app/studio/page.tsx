import { db } from "@/db";
import { skillBlocks, skills } from "@/db/schema";
import { auth } from "@clerk/nextjs/server";
import { desc, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { StudioClient } from "@/components/StudioClient";

export default function StudioPage() {
    return (
        <Suspense
            fallback={
                <div className="min-h-screen bg-zinc-950 text-zinc-100 flex items-center justify-center px-6">
                    <p className="text-sm text-zinc-400">Loading Studio...</p>
                </div>
            }
        >
            <StudioPageContent />
        </Suspense>
    );
}

async function StudioPageContent() {
    const { userId } = await auth();
    if (!userId) {
        redirect("/");
    }

    const [initialBlocks, initialSkills] = await Promise.all([
        db
            .select()
            .from(skillBlocks)
            .where(eq(skillBlocks.userId, userId))
            .orderBy(desc(skillBlocks.updatedAt)),
        db
            .select()
            .from(skills)
            .where(eq(skills.userId, userId))
            .orderBy(desc(skills.updatedAt)),
    ]);

    return (
        <StudioClient
            initialBlocks={initialBlocks}
            initialSkills={initialSkills}
        />
    );
}