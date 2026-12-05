"use client";

import { useMemo, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { UserButton } from "@clerk/nextjs";
import {
    Blocks,
    Check,
    Code,
    Copy,
    Download,
    Eye,
    FileText,
    Pencil,
    Plus,
    Save,
    Search,
    Trash2,
    X,
} from "lucide-react";
import type { Skill, SkillBlock } from "@/db/schema";
import { compileSkill } from "@/lib/compiler";

interface StudioClientProps {
    initialBlocks: SkillBlock[];
    initialSkills: Skill[];
}

const CATEGORIES = ["guardrail", "persona", "format", "context", "general"];

export function StudioClient({
    initialBlocks,
    initialSkills,
}: StudioClientProps) {
    const [blocks, setBlocks] = useState<SkillBlock[]>(initialBlocks);
    const [skills, setSkills] = useState<Skill[]>(initialSkills);

    // State of Skill being edited
    const [activeSkillId, setActiveSkillId] = useState<string | null>(
        initialSkills[0]?.id ?? null
    );
    const [skillTitle, setSkillTitle] = useState<string>(
        initialSkills[0]?.title ?? "New Skill"
    );
    const [rawContent, setRawContent] = useState<string>(
        initialSkills[0]?.rawContent ??
        "# My Skill\n\nWrite instructions here and click on a block on the left to plug it in.\n"
    );

    // States for UI
    const [search, setSearch] = useState("");
    const [previewMode, setPreviewMode] = useState<"raw" | "rendered">("raw");
    const [copied, setCopied] = useState(false);
    const [savingSkill, setSavingSkill] = useState(false);
    const [feedback, setFeedback] = useState<{
        type: "success" | "error";
        text: string;
    } | null>(null);

    // Block creation/edit modal
    const [blockModalOpen, setBlockModalOpen] = useState(false);
    const [editingBlock, setEditingBlock] = useState<SkillBlock | null>(null);
    const [blockTitle, setBlockTitle] = useState("");
    const [blockSlug, setBlockSlug] = useState("");
    const [blockCategory, setBlockCategory] = useState("guardrail");
    const [blockContent, setBlockContent] = useState("");
    const [savingBlock, setSavingBlock] = useState(false);

    const textareaRef = useRef<HTMLTextAreaElement>(null);

    function notify(type: "success" | "error", text: string) {
        setFeedback({ type, text });
        setTimeout(() => {
            setFeedback((prev) => (prev?.text === text ? null : prev));
        }, 3500);
    }

    // Map slug -> content for real-time compiler
    const blocksMap = useMemo(() => {
        const map: Record<string, string> = {};
        for (const block of blocks) {
            map[block.slug.toLowerCase()] = block.content;
        }
        return map;
    }, [blocks]);

    const { compiled, usedSlugs } = useMemo(
        () => compileSkill(rawContent, blocksMap),
        [rawContent, blocksMap]
    );

    const filteredBlocks = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return blocks;
        return blocks.filter(
            (b) =>
                b.title.toLowerCase().includes(q) ||
                b.slug.toLowerCase().includes(q) ||
                b.category.toLowerCase().includes(q)
        );
    }, [blocks, search]);

    // Insert <slug> at exactly the current cursor position in the textarea
    function insertBlockAtCursor(slug: string) {
        const textarea = textareaRef.current;
        const tag = `<${slug}>`;

        if (!textarea) {
            setRawContent((prev) => `${prev}\n${tag}\n`);
            return;
        }

        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const updated =
            rawContent.slice(0, start) + tag + rawContent.slice(end);

        setRawContent(updated);

        requestAnimationFrame(() => {
            textarea.focus();
            const nextPos = start + tag.length;
            textarea.setSelectionRange(nextPos, nextPos);
        });
    }

    // Skill selection and CRUD
    function handleSelectSkill(id: string) {
        const found = skills.find((s) => s.id === id);
        if (!found) return;
        setActiveSkillId(found.id);
        setSkillTitle(found.title);
        setRawContent(found.rawContent);
    }

    function handleNewSkill() {
        setActiveSkillId(null);
        setSkillTitle("New Skill");
        setRawContent("# New Skill\n\n");
    }

    async function handleSaveSkill() {
        if (!skillTitle.trim() || !rawContent.trim()) {
            notify("error", "Provide a title and content for the skill.");
            return;
        }

        setSavingSkill(true);
        try {
            const isEditing = Boolean(activeSkillId);
            const url = isEditing ? `/api/skills/${activeSkillId}` : "/api/skills";
            const method = isEditing ? "PATCH" : "POST";

            const res = await fetch(url, {
                method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    title: skillTitle.trim(),
                    rawContent,
                    compiledContent: compiled,
                }),
            });

            const data = await res.json();
            if (!res.ok) {
                throw new Error(data.error || "Erro ao salvar skill");
            }

            if (isEditing) {
                setSkills((prev) => prev.map((s) => (s.id === data.id ? data : s)));
            } else {
                setSkills((prev) => [data, ...prev]);
                setActiveSkillId(data.id);
            }

            notify("success", "Skill saved successfully.");
        } catch (err) {
            notify(
                "error",
                err instanceof Error ? err.message : "Error saving skill."
            );
        } finally {
            setSavingSkill(false);
        }
    }

    async function handleDeleteSkill() {
        if (!activeSkillId) return;
        if (!confirm(`Delete the skill "${skillTitle}"?`)) return;

        try {
            const res = await fetch(`/api/skills/${activeSkillId}`, {
                method: "DELETE",
            });
            if (!res.ok) {
                const data = await res.json();
                throw new Error(data.error || "Erro ao excluir skill");
            }

            const remaining = skills.filter((s) => s.id !== activeSkillId);
            setSkills(remaining);

            if (remaining[0]) {
                setActiveSkillId(remaining[0].id);
                setSkillTitle(remaining[0].title);
                setRawContent(remaining[0].rawContent);
            } else {
                handleNewSkill();
            }

            notify("success", "Skill deleted.");
        } catch (err) {
            notify(
                "error",
                err instanceof Error ? err.message : "Error deleting skill."
            );
        }
    }

    // Modal and Block CRUD
    function openNewBlockModal() {
        setEditingBlock(null);
        setBlockTitle("");
        setBlockSlug("");
        setBlockCategory("guardrail");
        setBlockContent("");
        setBlockModalOpen(true);
    }

    function openEditBlockModal(block: SkillBlock) {
        setEditingBlock(block);
        setBlockTitle(block.title);
        setBlockSlug(block.slug);
        setBlockCategory(block.category);
        setBlockContent(block.content);
        setBlockModalOpen(true);
    }

    async function handleSaveBlock(e: React.FormEvent) {
        e.preventDefault();
        if (!blockTitle.trim() || !blockContent.trim()) {
            notify("error", "Block title and content are required.");
            return;
        }

        setSavingBlock(true);
        try {
            const isEditing = Boolean(editingBlock);
            const url = isEditing
                ? `/api/blocks/${editingBlock!.id}`
                : "/api/blocks";
            const method = isEditing ? "PATCH" : "POST";

            const res = await fetch(url, {
                method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    title: blockTitle.trim(),
                    slug: blockSlug.trim() || undefined,
                    category: blockCategory,
                    content: blockContent,
                }),
            });

            const data = await res.json();
            if (!res.ok) {
                throw new Error(data.error || "Erro ao salvar bloco");
            }

            if (isEditing) {
                setBlocks((prev) => prev.map((b) => (b.id === data.id ? data : b)));
            } else {
                setBlocks((prev) => [data, ...prev]);
            }

            setBlockModalOpen(false);
            notify("success", isEditing ? "Block updated." : "Block created.");
        } catch (err) {
            notify(
                "error",
                err instanceof Error ? err.message : "Error saving block."
            );
        } finally {
            setSavingBlock(false);
        }
    }

    async function handleDeleteBlock(block: SkillBlock) {
        if (!confirm(`Delete the block "${block.title}"?`)) return;

        try {
            const res = await fetch(`/api/blocks/${block.id}`, {
                method: "DELETE",
            });
            if (!res.ok) {
                const data = await res.json();
                throw new Error(data.error || "Erro ao excluir bloco");
            }

            setBlocks((prev) => prev.filter((b) => b.id !== block.id));
            notify("success", "Block deleted.");
        } catch (err) {
            notify(
                "error",
                err instanceof Error ? err.message : "Error deleting block."
            );
        }
    }

    // Export compiled Skill
    async function handleCopy() {
        await navigator.clipboard.writeText(compiled);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    }

    function handleDownload() {
        const filename =
            skillTitle
                .normalize("NFD")
                .replace(/[\u0300-\u036f]/g, "")
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, "_")
                .replace(/^_|_$/g, "") || "skill";

        const blob = new Blob([compiled], { type: "text/markdown;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${filename}.md`;
        a.click();
        URL.revokeObjectURL(url);
    }

    return (
        <div className="h-screen flex flex-col bg-zinc-950 text-zinc-100 overflow-hidden">
            {/* Top Bar */}
            <header className="h-14 border-b border-zinc-800 px-4 flex items-center justify-between gap-4 shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                    <div className="flex items-center gap-2 font-semibold text-sm shrink-0">
                        <Blocks className="w-5 h-5 text-emerald-400" />
                        <span className="hidden sm:inline">Skill Aggregator</span>
                    </div>

                    <span className="text-zinc-700">/</span>

                    <select
                        value={activeSkillId ?? ""}
                        onChange={(e) => {
                            if (e.target.value) handleSelectSkill(e.target.value);
                        }}
                        className="bg-zinc-900 border border-zinc-800 rounded-md px-2.5 py-1.5 text-sm text-zinc-200 max-w-[200px] truncate focus:outline-none focus:border-emerald-500"
                    >
                        {!activeSkillId && <option value="">(Unsaved)</option>}
                        {skills.map((s) => (
                            <option key={s.id} value={s.id}>
                                {s.title}
                            </option>
                        ))}
                    </select>

                    <button
                        onClick={handleNewSkill}
                        title="New skill"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-md transition"
                    >
                        <Plus className="w-3.5 h-3.5" />
                        <span className="hidden md:inline">New</span>
                    </button>

                    {activeSkillId && (
                        <button
                            onClick={handleDeleteSkill}
                            title="Delete current skill"
                            className="p-1.5 text-zinc-400 hover:text-red-400 rounded-md hover:bg-zinc-900 transition"
                        >
                            <Trash2 className="w-4 h-4" />
                        </button>
                    )}
                </div>

                <div className="flex items-center gap-3">
                    {feedback && (
                        <span
                            className={`text-xs px-2.5 py-1 rounded-md border ${feedback.type === "success"
                                    ? "bg-emerald-950/60 border-emerald-800 text-emerald-300"
                                    : "bg-red-950/60 border-red-800 text-red-300"
                                }`}
                        >
                            {feedback.text}
                        </span>
                    )}

                    <button
                        onClick={handleSaveSkill}
                        disabled={savingSkill}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-zinc-950 rounded-md transition"
                    >
                        <Save className="w-3.5 h-3.5" />
                        {savingSkill ? "Saving..." : "Save Skill"}
                    </button>

                    <UserButton />
                </div>
            </header>

            {/* Main Body: 3-Column Layout */}
            <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0">
                {/* COLUMN 1: Block Library */}
                <aside className="lg:col-span-3 border-r border-zinc-800 flex flex-col min-h-0 bg-zinc-950">
                    <div className="p-3 border-b border-zinc-800 space-y-2.5">
                        <div className="flex items-center justify-between">
                            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                                Block Library ({blocks.length})
                            </h2>
                            <button
                                onClick={openNewBlockModal}
                                className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium bg-zinc-800 hover:bg-zinc-700 text-zinc-100 rounded transition"
                            >
                                <Plus className="w-3.5 h-3.5" />
                                Block
                            </button>
                        </div>

                        <div className="relative">
                            <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search block or category..."
                                className="w-full bg-zinc-900 border border-zinc-800 rounded-md pl-8 pr-3 py-1.5 text-xs text-zinc-200 placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500"
                            />
                        </div>
                    </div>

                    <div className="flex-1 overflow-y-auto p-3 space-y-2">
                        {filteredBlocks.length === 0 ? (
                            <p className="text-xs text-zinc-500 text-center py-8">
                                No blocks found. Create the first one to plug into the editor.
                            </p>
                        ) : (
                            filteredBlocks.map((block) => (
                                <div
                                    key={block.id}
                                    className="group p-2.5 rounded-lg bg-zinc-900/70 hover:bg-zinc-900 border border-zinc-800 hover:border-zinc-700 transition"
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        <button
                                            type="button"
                                            onClick={() => insertBlockAtCursor(block.slug)}
                                            className="text-left flex-1 min-w-0"
                                            title="Click to insert at cursor position"
                                        >
                                            <div className="text-xs font-medium text-zinc-100 truncate">
                                                {block.title}
                                            </div>
                                            <code className="text-[11px] text-emerald-400 block truncate mt-0.5">
                                                {`<${block.slug}>`}
                                            </code>
                                        </button>

                                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition">
                                            <button
                                                type="button"
                                                onClick={() => openEditBlockModal(block)}
                                                className="p-1 text-zinc-400 hover:text-zinc-100 rounded"
                                                title="Edit block"
                                            >
                                                <Pencil className="w-3.5 h-3.5" />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleDeleteBlock(block)}
                                                className="p-1 text-zinc-400 hover:text-red-400 rounded"
                                                title="Delete block"
                                            >
                                                <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                        </div>
                                    </div>

                                    <div className="mt-2 flex items-center justify-between">
                                        <span className="text-[10px] uppercase tracking-wide px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400">
                                            {block.category}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => insertBlockAtCursor(block.slug)}
                                            className="text-[11px] text-zinc-400 hover:text-emerald-400 transition"
                                        >
                                            + Insert
                                        </button>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </aside>

                {/* COLUMN 2: Markdown Editor (Raw) */}
                <section className="lg:col-span-5 border-r border-zinc-800 flex flex-col min-h-0">
                    <div className="p-3 border-b border-zinc-800 flex items-center gap-2">
                        <FileText className="w-4 h-4 text-zinc-500 shrink-0" />
                        <input
                            type="text"
                            value={skillTitle}
                            onChange={(e) => setSkillTitle(e.target.value)}
                            placeholder="Skill Title"
                            className="w-full bg-transparent text-sm font-semibold text-zinc-100 placeholder:text-zinc-600 focus:outline-none"
                        />
                    </div>

                    <textarea
                        ref={textareaRef}
                        value={rawContent}
                        onChange={(e) => setRawContent(e.target.value)}
                        spellCheck={false}
                        placeholder="Write your skill in Markdown and insert tags like <my_guardrail>..."
                        className="flex-1 w-full bg-zinc-950 p-4 font-mono text-sm text-zinc-200 leading-relaxed resize-none focus:outline-none"
                    />

                    <div className="px-4 py-2.5 border-t border-zinc-800 bg-zinc-900/40 flex items-center gap-2 flex-wrap min-h-[42px]">
                        <span className="text-[11px] text-zinc-500">Plugged blocks:</span>
                        {usedSlugs.length === 0 ? (
                            <span className="text-[11px] text-zinc-600">none</span>
                        ) : (
                            usedSlugs.map((slug) => (
                                <span
                                    key={slug}
                                    className="text-[11px] font-mono px-2 py-0.5 rounded bg-emerald-950/60 border border-emerald-800/60 text-emerald-300"
                                >
                                    {`<${slug}>`}
                                </span>
                            ))
                        )}
                    </div>
                </section>

                {/* COLUMN 3: Compiled Preview */}
                <section className="lg:col-span-4 flex flex-col min-h-0 bg-zinc-950">
                    <div className="p-3 border-b border-zinc-800 flex items-center justify-between gap-2">
                        <div className="inline-flex rounded-md bg-zinc-900 p-0.5 border border-zinc-800">
                            <button
                                type="button"
                                onClick={() => setPreviewMode("raw")}
                                className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded transition ${previewMode === "raw"
                                        ? "bg-zinc-800 text-zinc-100 font-medium"
                                        : "text-zinc-400 hover:text-zinc-200"
                                    }`}
                            >
                                <Code className="w-3.5 h-3.5" />
                                Markdown
                            </button>
                            <button
                                type="button"
                                onClick={() => setPreviewMode("rendered")}
                                className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded transition ${previewMode === "rendered"
                                        ? "bg-zinc-800 text-zinc-100 font-medium"
                                        : "text-zinc-400 hover:text-zinc-200"
                                    }`}
                            >
                                <Eye className="w-3.5 h-3.5" />
                                Preview
                            </button>
                        </div>

                        <div className="flex items-center gap-1.5">
                            <button
                                type="button"
                                onClick={handleCopy}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-md transition"
                            >
                                {copied ? (
                                    <>
                                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                                        Copied
                                    </>
                                ) : (
                                    <>
                                        <Copy className="w-3.5 h-3.5" />
                                        Copy
                                    </>
                                )}
                            </button>
                            <button
                                type="button"
                                onClick={handleDownload}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-md transition"
                            >
                                <Download className="w-3.5 h-3.5" />
                                .md
                            </button>
                        </div>
                    </div>

                    <div className="flex-1 overflow-y-auto p-4">
                        {previewMode === "raw" ? (
                            <pre className="font-mono text-xs text-zinc-300 whitespace-pre-wrap leading-relaxed">
                                {compiled}
                            </pre>
                        ) : (
                            <div className="space-y-3 text-sm text-zinc-200 leading-relaxed [&_h1]:text-xl [&_h1]:font-bold [&_h2]:text-lg [&_h2]:font-semibold [&_h3]:text-base [&_h3]:font-semibold [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_code]:bg-zinc-900 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded [&_pre]:bg-zinc-900 [&_pre]:p-3 [&_pre]:rounded-lg [&_pre]:overflow-x-auto [&_blockquote]:border-l-2 [&_blockquote]:border-emerald-500 [&_blockquote]:pl-3 [&_blockquote]:text-zinc-400">
                                <ReactMarkdown>{compiled}</ReactMarkdown>
                            </div>
                        )}
                    </div>
                </section>
            </div>

            {/* Modal: Create / Edit Block */}
            {blockModalOpen && (
                <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
                    <div className="w-full max-w-lg rounded-xl bg-zinc-900 border border-zinc-800 shadow-2xl overflow-hidden">
                        <div className="px-5 py-4 border-b border-zinc-800 flex items-center justify-between">
                            <h3 className="text-sm font-semibold">
                                {editingBlock ? "Edit Block" : "New Reusable Block"}
                            </h3>
                            <button
                                type="button"
                                onClick={() => setBlockModalOpen(false)}
                                className="text-zinc-400 hover:text-zinc-100"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <form onSubmit={handleSaveBlock} className="p-5 space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs text-zinc-400 mb-1">
                                        Title
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={blockTitle}
                                        onChange={(e) => setBlockTitle(e.target.value)}
                                        placeholder="e.g. Security Guardrail"
                                        className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-emerald-500"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs text-zinc-400 mb-1">
                                        Category
                                    </label>
                                    <select
                                        value={blockCategory}
                                        onChange={(e) => setBlockCategory(e.target.value)}
                                        className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-emerald-500"
                                    >
                                        {CATEGORIES.map((cat) => (
                                            <option key={cat} value={cat}>
                                                {cat}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs text-zinc-400 mb-1">
                                    Tag slug (optional — generated from title if empty)
                                </label>
                                <input
                                    type="text"
                                    value={blockSlug}
                                    onChange={(e) => setBlockSlug(e.target.value)}
                                    placeholder="e.g. security_guardrail"
                                    className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-3 py-2 font-mono text-xs text-emerald-400 focus:outline-none focus:border-emerald-500"
                                />
                            </div>

                            <div>
                                <label className="block text-xs text-zinc-400 mb-1">
                                    Markdown Content
                                </label>
                                <textarea
                                    required
                                    rows={8}
                                    value={blockContent}
                                    onChange={(e) => setBlockContent(e.target.value)}
                                    placeholder="## Security Rules&#10;- Never expose credentials..."
                                    className="w-full bg-zinc-950 border border-zinc-800 rounded-md p-3 font-mono text-xs text-zinc-200 focus:outline-none focus:border-emerald-500 resize-y"
                                />
                            </div>

                            <div className="flex justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setBlockModalOpen(false)}
                                    className="px-4 py-2 text-xs text-zinc-300 hover:text-white rounded-md"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={savingBlock}
                                    className="px-4 py-2 text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-zinc-950 rounded-md transition"
                                >
                                    {savingBlock ? "Saving..." : "Save Block"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}