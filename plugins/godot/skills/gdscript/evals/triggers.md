# Trigger battery — gdscript

Run each query in a clean session with only the description visible. Record
fired / did not fire. The negatives below check that this skill's own
description doesn't over-fire on requests that belong to a sibling.

## Should trigger

1. "Add type hints to this .gd file." — the plainest positive; typing is this
   skill's core subject.
2. "What does UNUSED_PARAMETER mean?" — names a specific warning by its
   project-settings identifier, with no other domain word in the query.
3. "How do I show this variable in the inspector?" — never says GDScript,
   `.gd`, or `@export`; the intent (expose a script variable to the editor
   UI) is what should key the match.
4. "Why is my `@onready var enemy := get_node(\"Enemy\")` typed as `Node` and
   not `Enemy`?" — a symptom report, not a feature request; answered by the
   `get_node()` inference trap in `references/static-typing.md`.
5. "Should I turn on unsafe_cast checking?" — a warning-configuration
   question phrased as a yes/no, not "what is."
6. "My script won't compile — Error: onready_with_export." — a raw warning
   name pasted from the editor, no other context.
7. "What's the difference between `%s` and `.format()` in GDScript?" — format
   strings, one of the five topics in this skill's description.

## Should not trigger (near misses that belong elsewhere)

1. "Why does my scene fail to load?" → `godot-scene-files` (the `.tscn` file
   and its `uid://` references, not the script attached to it).
2. "Run my game and check for errors." → `godot-testing-and-debugging` (the
   headless run/verify loop, not the script's own syntax or style).
3. "Convert this script to C#." → no skill in this plugin (a different language
   entirely, even though the source is a `.gd` file).
4. "What Godot version added typed dictionaries?" → release-note trivia, not
   a writing/reviewing/fixing request this skill's description scopes itself
   to.
5. "Format this JSON file with two-space indentation." → a generic
   formatting request with no Godot or GDScript content at all; the trap is
   that this skill's own description contains "the official style guide,"
   which shares vocabulary with "formatting" but not subject matter.

Items 1–2 are the load-bearing ones: this skill's description explicitly
carves out scene files and running/checking code by name specifically so
a request that only superficially touches "Godot" or "a script" doesn't pull
in the wrong skill. None of these five queries should fire *this* skill — a
false positive on 1–2 would mean the description's carve-out clauses aren't
doing their job.

## Recorded results

Not run. All four skills now ship, so the battery can be run with the siblings
installed.
