# Skill Aggregator

Build reusable, composable AI skills in Markdown.

Skill Aggregator is a modular Markdown skill builder where you create reusable blocks (guardrails, personas, contexts, formats) and compose complete skills using tag-based placeholders like `<block_slug>`.

## Why Skill Aggregator

Writing large prompts repeatedly is slow and hard to maintain. Skill Aggregator helps you:

- Reuse building blocks across multiple skills
- Keep your prompt structure consistent
- Preview compiled results instantly
- Export clean, final Markdown in one click

## Core Features

- Reusable Block Library: Create, edit, categorize, and search reusable Markdown blocks
- Modular Skill Composition: Assemble full skills using placeholder tags such as `<slug>`
- Live Compilation and Preview: View compiled output in both raw Markdown and rendered modes
- Selective Tag Replacement: Only known saved tags are replaced; other XML and HTML tags remain untouched
- Saved Skills and Blocks: Persist and revisit your authored content at any time
- User Accounts: Isolated workspaces per user with authenticated access
- Quick Export: Copy compiled output or download it as a `.md` file

## How It Works

```mermaid
flowchart LR
	A[Create markdown blocks] --> B[Write skill template with tags]
	B --> C[Compile skill]
	C --> D[Preview output]
	D --> E[Copy or download final markdown]
```

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE).