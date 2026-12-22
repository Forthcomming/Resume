# Rich Text Bold Hint Design

## Background

`RichTextInput` already supports bold formatting through `Ctrl+B` on Windows/Linux and `Cmd+B` on macOS. The editor currently gives no visible indication that this capability exists, so users are unlikely to discover it.

The goal is not to add a formatting toolbar or expand rich-text capabilities. The goal is only to make the existing shortcut discoverable in the place where bold formatting is most useful: resume achievement bullets.

## Decision

Use an empty-input placeholder hint.

Only bullet inputs in `BulletList` change their placeholder from:

```text
一条成就或职责描述
```

to:

```text
一条成就或职责描述，Ctrl/⌘+B 可加粗重点
```

The shortcut is written as `Ctrl/⌘+B` so the same static copy works for Windows, Linux, and macOS without user-agent or platform detection.

## Scope

In scope:

- Update the bullet placeholder copy in `components/resume/editor/forms/fields.tsx`.
- Adjust `RichTextInput` placeholder visibility so empty fields keep showing placeholder text while focused, matching standard input behavior.
- Add a focused regression test for the new bullet placeholder copy.
- Verify that the longer placeholder does not overflow the two-line bullet input at desktop and mobile widths.

Out of scope:

- No floating selection toolbar.
- No persistent editor-wide hint strip.
- No changes to summary fields, personal advantage fields, or short single-line fields.
- No changes to bold parsing, preview rendering, PDF export, or stored markdown format.
- No OS-specific runtime detection.

## UX Behavior

Placeholder visibility follows the standard native-input mental model:

1. When the field is empty and unfocused, the placeholder is visible.
2. When the field is empty and focused, the placeholder remains visible.
3. Once the field contains content, the placeholder disappears.

This changes the existing `RichTextInput` behavior where placeholders disappeared immediately on focus. The change applies consistently to all `RichTextInput` instances, but it does not alter any placeholder copy outside bullet inputs.

## Implementation Notes

`RichTextInput` currently computes visibility with `showPlaceholder = Boolean(placeholder) && !filled && !focused`. Remove the `!focused` condition while keeping the existing `focused` state, because focus state is still needed to avoid rewriting `innerHTML` and losing the caret while typing.

The longer placeholder should remain inside the input bounds. If necessary, constrain the placeholder overlay with a right inset so it wraps within the multiline input instead of overflowing horizontally.

## Testing

Add or update a focused test that renders a bullet list and asserts that the placeholder includes `Ctrl/⌘+B 可加粗重点`.

Verification expectations:

- `npm test` passes.
- `npm run lint` passes.
- A production build passes if the implementation touches shared editor rendering behavior.
- Manual visual inspection confirms the placeholder wraps cleanly in a two-line bullet input on desktop and a narrow mobile viewport.
