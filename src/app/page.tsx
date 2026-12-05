import Link from "next/link";
import { Suspense } from "react";
import {
    Show,
    SignInButton,
    SignUpButton,
    UserButton,
} from "@clerk/nextjs";
import { Blocks, ArrowRight, Sparkles } from "lucide-react";

export default function HomePage() {
    return (
        <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col">
            <header className="border-b border-zinc-800 px-6 py-4 flex items-center justify-between">
                <div className="flex items-center gap-2 font-semibold text-lg">
                    <Blocks className="w-5 h-5 text-emerald-400" />
                    <span>Skill Aggregator</span>
                </div>

                <div className="flex items-center gap-3">
                    <Suspense
                        fallback={
                            <>
                                <span className="px-4 py-2 text-sm text-zinc-300">Sign In</span>
                                <span className="px-4 py-2 text-sm font-medium bg-emerald-500 text-zinc-950 rounded-lg">
                                    Create Account
                                </span>
                            </>
                        }
                    >
                        <Show when="signed-out">
                            <SignInButton mode="modal" forceRedirectUrl="/studio">
                                <button className="px-4 py-2 text-sm text-zinc-300 hover:text-white transition">
                                    Sign In
                                </button>
                            </SignInButton>
                            <SignUpButton mode="modal" forceRedirectUrl="/studio">
                                <button className="px-4 py-2 text-sm font-medium bg-emerald-500 hover:bg-emerald-400 text-zinc-950 rounded-lg transition">
                                    Create Account
                                </button>
                            </SignUpButton>
                        </Show>
                    </Suspense>

                    <Suspense
                        fallback={
                            <>
                                <span className="px-4 py-2 text-sm font-medium bg-emerald-500 text-zinc-950 rounded-lg">
                                    Go to Studio
                                </span>
                                <span className="w-7 h-7 rounded-full bg-zinc-800" />
                            </>
                        }
                    >
                        <Show when="signed-in">
                            <Link
                                href="/studio"
                                className="px-4 py-2 text-sm font-medium bg-emerald-500 hover:bg-emerald-400 text-zinc-950 rounded-lg transition"
                            >
                                Go to Studio
                            </Link>
                            <UserButton />
                        </Show>
                    </Suspense>
                </div>
            </header>

            <main className="flex-1 flex flex-col items-center justify-center px-6 text-center max-w-2xl mx-auto">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-zinc-900 border border-zinc-800 text-xs text-emerald-400 mb-6">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Modular skills in Markdown</span>
                </div>

                <h1 className="text-4xl sm:text-5xl font-bold tracking-tight mb-4">
                    Build skills by plugging in reusable blocks.
                </h1>

                <p className="text-zinc-400 text-base sm:text-lg mb-8 leading-relaxed">
                    Save your guardrails, personas, and output formats in Markdown and
                    combine everything using tags like{" "}
                    <code className="px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-emerald-400 text-sm">
                        {"<security_guardrail>"}
                    </code>{" "}
                    to compile and export the final skill in seconds.
                </p>

                <div className="flex items-center gap-4">
                    <Suspense
                        fallback={
                            <span className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-emerald-500 text-zinc-950 font-semibold">
                                Get Started
                                <ArrowRight className="w-4 h-4" />
                            </span>
                        }
                    >
                        <Show when="signed-out">
                            <SignUpButton mode="modal" forceRedirectUrl="/studio">
                                <button className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold transition">
                                    Get Started
                                    <ArrowRight className="w-4 h-4" />
                                </button>
                            </SignUpButton>
                        </Show>
                    </Suspense>

                    <Suspense
                        fallback={
                            <span className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-emerald-500 text-zinc-950 font-semibold">
                                Open Studio
                                <ArrowRight className="w-4 h-4" />
                            </span>
                        }
                    >
                        <Show when="signed-in">
                            <Link
                                href="/studio"
                                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold transition"
                            >
                                Open Studio
                                <ArrowRight className="w-4 h-4" />
                            </Link>
                        </Show>
                    </Suspense>
                </div>
            </main>
        </div>
    );
}