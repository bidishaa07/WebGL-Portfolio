---
description: Granular git commit discipline — commit after every logical step
---

# Repository Rules

- **Commit every logical step**: After completing each discrete, verified change (or file/feature step), create a focused git commit with a concise message and push to `origin/main` rather than batching unrelated steps into one commit.
- Never commit untracked scratch/temp folders, secrets, or assets exceeding 25 MB.
- Keep this behavior active by default until the user explicitly changes it.
