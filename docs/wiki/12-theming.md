# Theming System

> 🇩🇪 [Deutsche Version](de/12-theming.md)

---

ITSWEBER Play features a 6-layer token architecture that enables live theme editing without page reloads. Every visual property — colors, radii, shadows, fonts — flows through a structured chain from raw values to rendered pixels.

---

## The 6 Layers

### Layer 1: Primitive Tokens

**Location:** `packages/theme/tokens.json`

Raw values with no semantic meaning. Colors, font families, border radii, shadow definitions. These are the foundation — they are **never used directly in components**. Components always reference semantic tokens (Layer 2).

```json
{
  "color": {
    "gray-900": "#0f0f0f",
    "gray-800": "#1a1a1a",
    "gray-100": "#f5f5f5",
    "brand-500": "#e05c1a",
    "brand-600": "#c44f14",
    "red-500": "#ef4444",
    "yellow-400": "#facc15"
  },
  "radius": {
    "sm": "0.25rem",
    "md": "0.5rem",
    "lg": "1rem",
    "full": "9999px"
  },
  "shadow": {
    "card": "0 2px 8px rgba(0,0,0,0.4)",
    "overlay": "0 8px 32px rgba(0,0,0,0.6)"
  },
  "font": {
    "sans": "'Inter', system-ui, sans-serif",
    "mono": "'JetBrains Mono', monospace"
  }
}
```

---

### Layer 2: Semantic Tokens

**Location:** `packages/theme/src/semantic.ts`

Semantic tokens map named roles — `bg`, `fg`, `brand`, `danger`, `warning` — to primitive values. Tailwind classes and component styles reference only these tokens, never raw hex values.

| Semantic Token | Role | Maps to (dark default) |
|---|---|---|
| `--color-bg` | Page background | `color.gray-900` |
| `--color-surface` | Card / panel background | `color.gray-800` |
| `--color-fg` | Primary text | `color.gray-100` |
| `--color-fg-muted` | Secondary text | `color.gray-400` |
| `--color-brand` | Accent / interactive | `color.brand-500` |
| `--color-brand-hover` | Hover state | `color.brand-600` |
| `--color-danger` | Errors, destructive actions | `color.red-500` |
| `--color-warning` | Warnings | `color.yellow-400` |
| `--radius-card` | Card corner radius | `radius.md` |
| `--shadow-card` | Card elevation | `shadow.card` |

```ts
// packages/theme/src/semantic.ts (excerpt)
export const semanticDark: SemanticTokens = {
  'color-bg':         tokens.color['gray-900'],
  'color-surface':    tokens.color['gray-800'],
  'color-fg':         tokens.color['gray-100'],
  'color-brand':      tokens.color['brand-500'],
  'color-danger':     tokens.color['red-500'],
  'radius-card':      tokens.radius['md'],
};
```

---

### Layer 3: Admin Live-Editor

**Path:** `/admin/theme`

A colorpicker and slider UI lets admins adjust semantic tokens at runtime. Changes are:

1. Persisted to the database table `theme_settings.tokens_override`
2. Broadcast to all connected clients via WebSocket

No deployment or restart is required. See [Live Update Mechanism](#live-update-mechanism) below.

---

### Layer 4: Preset Themes

Built-in named presets that cover the full semantic token set. Switchable in the admin panel with a single click. Custom presets can be created and stored in the database.

| Preset | Description | Best for |
|---|---|---|
| `itsweber-dark` | Default dark theme with orange brand accent | General use |
| `itsweber-light` | Light background, dark text, orange accent | Bright environments |
| `high-contrast` | Maximum foreground/background contrast | Accessibility |
| `retro` | Warm amber tones, serif-style headings | Personal/niche instances |

---

### Layer 5: Custom CSS

Freeform CSS input in the admin sandbox. Applied after all token layers, giving full override power. Features:

- **Versioned:** last 20 revisions retained, each restorable
- **Validated:** syntax is checked before apply; invalid CSS is rejected with an error message
- **Scoped:** applied inside a single `<style>` tag, no framework classes required

See [Custom CSS Tips](#custom-css-tips) for common patterns.

---

### Layer 6: Layout Blocks

The homepage and landing pages are composed from reorderable blocks in the admin panel. Available block types:

| Block | Description |
|---|---|
| Hero | Full-width banner with title, subtitle, CTA button |
| Category-Chips | Scrollable category filter row |
| Video-Grid | Configurable grid of recent/featured videos |
| Channel-Spotlight | Highlighted channel card row |
| CTA-Banner | Call-to-action strip with custom text and link |
| Custom-HTML | Freeform HTML block (sanitized) |

Drag-and-drop reordering is supported. Changes take effect immediately without a page reload.

---

## Live Update Mechanism

When an admin saves a theme change, the update propagates to all open browser sessions instantly:

```
Admin change → tRPC theme.update → DB save + WebSocket broadcast
Frontend: replaces <style id="theme-vars"> with new CSS variables
Result: instant update, no React rerender required
```

The frontend listens on a dedicated WebSocket channel. On receiving a `theme.updated` event, it swaps the contents of the `<style id="theme-vars">` element. Because CSS variables cascade, every element using those variables updates in place — no component state change, no navigation.

---

## Token Mapping Example

```json
// tokens.json (primitives)
{
  "color": {
    "brand-500": "#e05c1a"
  }
}
```

```ts
// semantic.ts (semantic mapping)
'color-brand': tokens.color['brand-500']
// → emits: --color-brand: #e05c1a
```

```css
/* component usage */
.btn-primary {
  background-color: var(--color-brand);
}
.btn-primary:hover {
  background-color: var(--color-brand-hover);
}
```

An admin overriding `color-brand` to `#3b82f6` (blue) in the live editor writes `{ "color-brand": "#3b82f6" }` to `theme_settings.tokens_override`, which merges over the default semantic layer at render time.

---

## Logo Filter Presets

The instance logo supports 10 CSS filter presets, applied via `var(--logo-filter)`. This allows the logo to adapt to light/dark backgrounds without requiring separate image assets.

| Preset | CSS filter value | Use case |
|---|---|---|
| none | `none` | Default — no modification |
| drop-shadow | `drop-shadow(0 2px 4px rgba(0,0,0,0.6))` | Adds depth on dark backgrounds |
| brightness-up | `brightness(1.3)` | Lightens for dark themes |
| brightness-down | `brightness(0.7)` | Darkens for light themes |
| saturate | `saturate(2)` | Boosts color vibrancy |
| desaturate | `saturate(0.3)` | Muted, monochrome effect |
| invert | `invert(1)` | Full color inversion |
| grayscale | `grayscale(1)` | Black-and-white logo |
| sepia | `sepia(0.8)` | Warm vintage tone |
| contrast | `contrast(1.5)` | Higher contrast edges |

---

## Custom CSS Tips

### Background gradient on the page

```css
body {
  background: linear-gradient(135deg, var(--color-bg) 0%, #1a0a00 100%);
}
```

### Font override

```css
:root {
  --font-sans: 'Nunito', system-ui, sans-serif;
}
```

### Card radius adjustment

```css
:root {
  --radius-card: 1.5rem;
}
```

### Full-bleed hero background

```css
.hero-block {
  background-image: url('/api/assets/hero-bg.jpg');
  background-size: cover;
  background-position: center;
}
```

**Safety:** Custom CSS is sandboxed to the instance's own origin. `@import` rules pointing to external origins are stripped. JavaScript inside `<style>` tags is not executed. Invalid CSS is rejected before saving.

---

© Benjamin Weber · ITSWEBER — [play.itsweber.net](https://play.itsweber.net) · [GitHub](https://github.com/ITSWEBER-OFFICIAL/itsweber-play)
