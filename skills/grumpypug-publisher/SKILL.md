---
name: grumpypug-publisher
description: Prepare, validate and publish Markdown entries for grumpypug.dev projects, wiki, log and research.
---

Choose the collection and a stable lowercase slug. Call `list_content` to find existing entries, check for collisions and verify each internal link. Preserve an existing slug when revising an entry.

Write a two-sentence `tldr` that states the subject and the concrete result. Use descriptive section headings, accurate tags and verifiable claims. Preserve the source and canonical URLs on imports. Keep unknown identifiers, dates and affiliations out of the draft.

Use the collection's fields in `src/content/config.ts`. Call `validate_entry` with the frontmatter and body. Resolve every reported error. Send the validated entry to `publish_entry` in PR mode by default. Use draft mode for review-in-progress. Use direct mode only when the user explicitly requests a commit to main.

If MCP is unavailable, return the proposed repository path and a single copy-pasteable Markdown document with YAML frontmatter. Identify any links or fields that still need verification.
