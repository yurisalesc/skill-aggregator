import { SignUp } from "@clerk/nextjs";
import { Suspense } from "react";

export default function SignUpPage() {
    return (
        <main className="flex min-h-screen items-center justify-center">
            <Suspense fallback={<div className="text-zinc-400">Loading sign-up...</div>}>
                <SignUp />
            </Suspense>
        </main>
    );
}
