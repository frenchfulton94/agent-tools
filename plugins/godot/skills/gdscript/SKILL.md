---
name: gdscript
description: Writes and reviews GDScript for Godot 4 — static typing, the official style guide, the warning system, @export annotations, doc comments, and format strings. Use when writing, reviewing, or fixing a .gd file, when a GDScript warning or parse error needs interpreting, or when exposing a variable to the inspector. For the scene files a script attaches to, use godot-scene-files; for running or checking the code, use godot-testing-and-debugging.
license: MIT
compatibility: Godot 4.x. The optional gdformat/gdlint tools ship separately as gdtoolkit and are never assumed present.
---

# GDScript

## Static typing

Typing is optional, but annotate anyway: untyped code gets no completion after
a dot and no compile-time check when the wrong type flows into a function, and
typed operations compile to faster opcodes.

The inference trap is `@onready var x := get_node(...)`. It resolves to the
generic `Node`, not the node's real class, because the scene isn't loaded yet
when the compiler looks. State the type of anything fetched through
`get_node()` or `$Node`: `@onready var bar: ProgressBar = get_node("UI/Bar")`.
If the node's type is wrong, that form errors when the scene loads, while an
`as` cast assigns `null` and fails later, at first use.

Read `references/static-typing.md` before annotating a nontrivial script. It
covers `:=` versus explicit types, `as` versus `is`, clearing the `UNSAFE_*`
warnings, the limits of typed arrays and dictionaries, the two constructs
GDScript can never type-hint, and overriding methods with different types.

## Style

The script editor already applies the mechanical defaults (tabs, LF, no BOM).
On review, enforce what it doesn't:

- **Code order:** `@export` before plain `var`, `_init`/`_ready` before other
  methods, public before private.
- **Naming:** snake_case files and members, PascalCase classes and nodes,
  CONSTANT_CASE constants and enum members, past-tense signals.
- **Trailing commas** on every multi-line array, dictionary, and enum.

Read `references/style-and-warnings.md` when writing a new script or reviewing
one for style. It has every formatting rule and the full 17-item code order.

## Warnings

Each warning is set in **Project Settings → Debug → GDScript** (enable
**Advanced Settings** to see it) to Ignore, Warn, or **Error**; Error means the
project won't run until every instance is fixed. Most ship at Warn. The ones
typed code needs most ship at **Ignore**: `untyped_declaration`, `unsafe_cast`,
`unsafe_property_access`, `unsafe_method_access`, and `unsafe_call_argument`.
In a project committed to static typing, turn these on, or the compiler won't
say where dynamic-style code crept back in.

Silence one instance with `@warning_ignore("name")` above the line, or a region
with `@warning_ignore_start("name")` / `@warning_ignore_restore("name")`.

To interpret a warning by name, look it up in the table in
`references/style-and-warnings.md`: every name, its default level, and what
triggers it.

## `@export`

An exported member needs a constant-expression default or an explicit type;
with neither, it's a syntax error. Two gotchas at runtime:

- Reading an exported value inside `_init()` gives its *default*, not what the
  scene file set, because scene values apply after construction. Read it in
  `_ready()` or a setter.
- Changing an exported value from a `@tool` script doesn't refresh the
  inspector until you call `notify_property_list_changed()`.

Read `references/exports-and-docs.md` when a plain `@export` field isn't enough:
it lists each variant (`@export_range`, `@export_flags`, `@export_file`,
`@export_group`, `@export_storage`, `@export_custom`, …) with the inspector
widget it produces.

## Doc comments

A `##` comment (not `#`) immediately before a member becomes its entry in the
generated class help and, on an exported variable, its inspector tooltip.
`references/exports-and-docs.md` has the syntax: script-level structure,
`@deprecated` and `@experimental` tags, cross-reference and formatting tags,
and how underscore-prefixed members are treated.

## Building strings

`"%s" % value` and `"{0}".format([value])` both beat `+`, which requires
wrapping every non-string in `str()`. Use `%` to control how a number renders:
it supports padding, precision, and hex, octal, and vector placeholders
(`%10.3f`, `%x`, `%v`), with `%%` for a literal percent. Use `.format()` for
text that will be localized or has many placeholders, because its named or
indexed ones (`{name}`, `{0}`) can be reordered in translation.

## Upstream source

`${CLAUDE_PLUGIN_ROOT}/godot-docs/gdscript/` has the verbatim upstream pages on
typing, style, exports, and the warning mechanism, for detail the references
leave out.
