---
description: Organize a directory into the PARA structure, with an approve-before-move plan
argument-hint: [directory, e.g. ~/Downloads]
---

Organize this directory into PARA: **$ARGUMENTS**

Use the `organizing-files-with-para` skill and follow its seven steps in order.
Nothing moves until the user has approved the rendered plan, and that includes
a user who says "just do it": the plan is what the approval is about.

If no directory was given, ask for one. Do not default to the home directory;
the scripts refuse `$HOME`.
