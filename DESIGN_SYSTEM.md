# DESIGN_SYSTEM.md — CreatorHub

**Status:** Approved by the owner on 2026-12-20. See it live at `http://localhost:3100/design` (development only).

The values live in `frontend/src/app/globals.css`. This file explains how to use them.

## 1. The idea

**The app is ink on paper. Color belongs to the communities.**

Every community has one of eight colors, shown as a **tab**, like the tab of an index card. A post sits under the tab of its community, so in a mixed feed you always see where a post comes from. Everything around it stays quiet, so the content and the communities are what you notice.

Rules that follow from this:
- Never use a community color for general UI, such as a save button.
- Never use color alone. The tab always contains the name of the community.
- Only content with a community gets a tab. Posts on a personal profile have none.

## 2. Colors

| Token | Light | Dark | Use |
|---|---|---|---|
| `canvas` | `#F4F3F7` | `#17141C` | Page background |
| `surface` | `#FFFFFF` | `#211D28` | Posts, menus, inputs |
| `ink` | `#241B2F` | `#EFECF4` | Text |
| `muted` | `#645C70` | `#AAA2B8` | Secondary text |
| `line` | `#E2DFE8` | `#37313F` | Dividers |
| `line-strong` | `#8A8297` | `#7F768D` | Input borders |
| `primary` | `#4A2350` | `#D9B8E0` | Main action, active navigation, focus |
| `primary-soft` | `#EEE6F0` | `#362B3B` | Selected background |
| `signal` | `#C2255C` | `#FF9DBC` | Unread and live only |
| `danger` | `#B3261E` | `#F2A39B` | Errors, deleting |
| `success` | `#2F6F4A` | `#86CDA3` | Confirmation, online |

### Community colors

`moss`, `lake`, `brick`, `marigold`, `plum`, `pine`, `rose`, `slate`. Set `data-hue="moss"` on an element. Inside it, `bg-hue`, `text-on-hue` and `bg-hue-soft` have the right color.

## 3. Type

| Font | Use | Why |
|---|---|---|
| Gabarito | Headings, community tabs, logo | Round, friendly and confident at heavy weights |
| Atkinson Hyperlegible Next | Everything else | Made for legibility: `l`, `I`, `1` and `O`, `0` look different, which matters for usernames |

Sizes: 14 small, 16 body, 18 lead, 22 section, 28 page title, 28–52 landing headline. Body text is never smaller than 14 px. Lines stay below about 70 characters.

## 4. Shape and spacing

- Spacing uses Tailwind's 4 px steps.
- Radius by role, not the same everywhere: `rounded-control` 8 px (buttons, inputs), `rounded-panel` 14 px (posts, menus), full (avatars only).
- Posts have a border and no shadow. Shadows are only for things that float: menus and dialogs.

## 5. Layout

- From 1024 px: navigation on the left (240 px), content column of up to 640 px, room for a side panel.
- From 640 to 1023 px: narrow navigation with icons and accessible names.
- Below 640 px: top bar and bottom navigation.

## 6. Components (`components/ui`)

| Component | Notes |
|---|---|
| `Button` | `primary`, `secondary`, `quiet`, `danger`. Also works as a link with `href`. `isLoading` blocks double clicks |
| `TextField` | Label, hint and error are connected for screen readers. An error replaces the hint |
| `TextField isMultiline` | For longer texts |
| `SelectField` | A list of choices. Same frame as `TextField` (`Field`) |
| `LoadMore` | "Show more" at the end of a list from `usePagedList`. With `isAutomatic` it loads by itself near the end |
| `LinkTabs` | A few links where one is the current one |
| `PasswordField` | `TextField` with a button that shows the password |
| `Avatar` | Image, or initials |
| `CommunityTab` | The colored tab |
| `Notice` | Success or error message, for example in a form |
| `ConfirmDialog` | Asks before something important. Uses the browser's `<dialog>` |
| `EmptyState` | Title, one sentence, optional action |
| `ErrorState` | What happened and a "Try again" button |
| `Skeleton` | Loading shape for content |
| `Icon` | Own small SVG set. Decorative unless it has a `label` |

## 7. Motion

Only as an answer to an action, 120–200 ms. Off when the device asks for reduced motion.

## 8. Accessibility

- Text contrast at least 4.5:1, borders of inputs at least 3:1, in both themes.
- Everything works with the keyboard and has a visible focus ring.
- Touch targets at least 44 px on phones.
- Icon-only buttons have a label.

## 9. Words

- Simple, active, sentence case. A button says what it does: "Publish post", not "Submit".
- Same word everywhere: publish → "Post published". Join / leave a community, follow / unfollow a person.
- Errors say what happened and what to do: "This image is 12 MB. The limit is 8 MB."
- Empty pages invite: "You haven't saved any posts yet. Tap the bookmark on a post to keep it here."
- Don't say "recommended for you" or "AI" for simple sorting (PRD §6.10).

## 10. Avoid

Gradients, glow, glass effects, identical card grids, capital-letter labels, fake numbers, fake testimonials, buttons that do nothing.
