---
name: bem-css
description: 'Names CSS classes with BEM (Block Element Modifier). Use when the user mentions BEM, wants a class naming convention or maintainable component CSS, asks what to call a class, or needs existing CSS converted to BEM or its class names reviewed. Also use when writing hand-written CSS classes for a UI component, even if the user never says BEM. For utility-class markup use styling-with-tailwind.'
---

# Writing CSS with BEM

BEM (Block, Element, Modifier) gives every class a single, flat, predictable name
instead of relying on nesting, tag selectors, or the cascade. Blocks then stay
modular and reusable, and a class name alone tells you what its rule does.

## The three concepts

**Block** — a standalone, meaningful component that would still make sense if you lifted it out and dropped it elsewhere: `menu`, `header`, `search-form`, `button`, `card`.

**Element** — a part of a block with no meaning outside it: the `__title` of a card, the `__item` of a menu, the `__input` of a search form.

**Modifier** — a flag that changes a block's or element's appearance, state, or behavior. It comes in two forms:

- **Boolean** — the flag is either present or not: `--disabled`, `--highlighted`, `--checked`, `--fixed`.
- **Key–value** — a property set to a value, written `block--key-value`: `--size-big`, `--color-yellow`, `--state-success`. getbem states the rule as **`block--modifier-value` syntax**, so reach for the key–value form whenever a modifier represents one option out of several (sizes, colors, themes, states).

Because BEM styles everything by class, a block or element can be built with **any HTML tag** — `.button` works equally on a `<button>`, an `<a>`, or a `<div>`. The class carries the meaning, not the tag.

## Naming syntax

```
.block                     /* block */
.block__element            /* element: block + TWO underscores + element */
.block--modifier           /* modifier on a block: block + TWO hyphens + modifier */
.block__element--modifier  /* modifier on an element */
```

- Separator between block and element is **two underscores** (`__`).
- Separator before a modifier is **two hyphens** (`--`).
- Within any single name (block, element, or modifier), multiple words are joined with a **single hyphen** (kebab-case): `search-form`, `__nav-item`, `--is-loading`.

**Example — a button with state modifiers** (the canonical getbem example; note the key–value `--state-success` form and that the base `.button` class is always present):

```html
<button class="button">Normal button</button>
<button class="button button--state-success">Success button</button>
<button class="button button--state-danger">Danger button</button>
```

```css
.button {
	/* shared button styles: padding, border, font, etc. */
}
.button--state-success {
	/* only the success overrides */
}
.button--state-danger {
	/* only the danger overrides */
}
```

**Example — a search form** (shows elements and an element modifier):

```html
<form class="search-form">
	<div class="search-form__content">
		<input class="search-form__input" type="text" />
		<button class="search-form__button search-form__button--disabled">Search</button>
	</div>
</form>
```

## How to decompose a UI into BEM

When you're handed a component or a design, work top-down:

1. **Name the block.** What is this reusable thing? That name prefixes everything inside it. (`card`, `site-nav`, `pricing-table`.)
2. **Find the elements.** What are its meaningful parts? Each becomes `block__part`. A card might have `__image`, `__title`, `__body`, `__cta`.
3. **Find the modifiers.** What variations or states exist? Each becomes a `--modifier` on the block or element it varies. A card might be `card--featured`; its button might be `card__cta--disabled`.
4. **Ask "is this still part of the same block, or is it its own block?"** If a part is complex and reusable in its own right (e.g., the button inside a card is really just a `button` component), make it its own block rather than an element. Elements are for parts that only make sense here.

## Core rules

These are what make BEM actually work. Breaking them reintroduces the problems BEM exists to prevent.

### 1. Style with classes only — no tag or ID selectors

Every BEM rule targets a class. No `#id`, no `ul li`, no `.card h2`. This keeps **specificity flat** (every rule is a single class, so rules are easy to override and order-independent) and keeps blocks portable (a rule tied to a tag breaks the moment the markup changes).

```css
/* Bad — depends on tag/structure, specificity varies */
.card h2 {
}
ul.menu li {
}

/* Good — flat, explicit */
.card__title {
}
.menu__item {
}
```

### 2. Elements are named relative to the block, never to other elements

There is **no** `block__el1__el2`. Even when an element is nested inside another element in the DOM, its class is still `block__` + its own name. The block is the only prefix.

```html
<!-- Bad: element of an element -->
<nav class="nav">
	<ul class="nav__list">
		<li class="nav__list__item">...</li>
		<!-- WRONG -->
	</ul>
</nav>

<!-- Good: every element is prefixed by the block only -->
<nav class="nav">
	<ul class="nav__list">
		<li class="nav__item">...</li>
	</ul>
</nav>
```

This keeps names short and lets you rearrange the DOM without renaming everything.

### 3. A modifier never appears without its base class

A modifier only tweaks; it doesn't define the whole thing. Always keep the base class next to it so the shared styles still apply.

```html
<!-- Bad: modifier alone, base styles are lost -->
<button class="button--primary">Go</button>

<!-- Good: base + modifier -->
<button class="button button--primary">Go</button>
```

### 4. Keep modifier styles additive

A modifier rule contains only the properties that _change_. `.button--primary` sets the color; `.button` still provides padding, font, border-radius.

### 5. Blocks don't set their own outer geometry

A block shouldn't hardcode its margins or position for one specific spot on the page, or it stops being reusable. Positioning a block within a layout is the parent's job — often via a **mix** (next rule).

## Mixes: putting more than one BEM entity on one node

You can place multiple BEM classes on a single element to combine behaviors. The most common use is letting a parent block position a child block without the child knowing about it: the node is simultaneously an **element of the outer block** and **a block of its own**.

```html
<header class="header">
	<!-- this node is BOTH header__search (positioned by header)
       AND search-form (a reusable block) -->
	<form class="header__search search-form">...</form>
</header>
```

```css
.header__search {
	margin-left: auto;
} /* placement only */
.search-form {
	/* the reusable component's own styles */
}
```

This is how BEM keeps blocks reusable: `search-form` never contains layout-specific margins; the `header__search` element supplies them.

## Converting existing CSS to BEM

When refactoring:

1. Identify the reusable component and give it a block name.
2. Replace descendant/tag selectors (`.card h2`, `.card > .btn`) with element classes (`.card__title`, `.card__btn`).
3. Replace state classes and variant selectors (`.card.active`, `.card.large`) with modifiers (`.card--active`, `.card--large`), and add the base class in the markup.
4. Remove ID selectors; convert to classes.
5. Flatten specificity — after conversion every selector should be a single class.
6. Move any layout-specific margins/positioning out of the block onto a mix element in the parent.

## Before you finish

The work is done when every selector is a single class, every class in the markup
follows the naming syntax, and each of the five core rules holds for every block.
