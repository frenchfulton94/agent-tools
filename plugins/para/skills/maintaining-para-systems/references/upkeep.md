# Upkeep: the inbox plan and reading drift

## A plan that sweeps the inbox

One plan, rooted at the **real** root:

    {
      "root": "/Users/me/Documents",
      "groups": [
        {
          "id": "g1",
          "rule": "matches \"client-redesign\" in PARA.md",
          "reason": "added to the project list since the last pass",
          "destination": "1-Projects/client-redesign",
          "count": 2,
          "samples": ["0-Inbox/brief.pdf", "0-Inbox/wireframes.sketch"],
          "files": ["0-Inbox/brief.pdf", "0-Inbox/wireframes.sketch"]
        }
      ]
    }

## Drift worth reporting

| Symptom | Likely meaning |
|---|---|
| Folder under `1-Projects`, no `PARA.md` entry | A project started outside the system |
| `PARA.md` entry, no folder | Finished, or never started |
| Project untouched for months | Probably finished, or was an area all along |
| `0-Inbox` growing every pass | The project list is too thin to match against |

That last row is the important one. A growing inbox is usually not a sorting
failure — it means the vocabulary is missing entries, and the fix is in
`PARA.md`, not in more aggressive classification.
