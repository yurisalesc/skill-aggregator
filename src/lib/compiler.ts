export interface CompileResult {
    compiled: string;
    usedSlugs: string[];
}

export function compileSkill(
    rawContent: string,
    blocksMap: Record<string, string>
): CompileResult {
    const usedSlugs = new Set<string>();

    const compiled = rawContent.replace(/<([a-z0-9_-]+)>/gi, (match, slug) => {
        const key = slug.toLowerCase();
        if (Object.prototype.hasOwnProperty.call(blocksMap, key)) {
            usedSlugs.add(key);
            return blocksMap[key];
        }
        return match;
    });

    return {
        compiled: compiled,
        usedSlugs: Array.from(usedSlugs),
    }
}