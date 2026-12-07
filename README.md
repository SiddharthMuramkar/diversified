# Diversified

An app for learning finance step by step, ending with diversification. A learner moves through five Topics in order. Each Topic is a numbered list of Lessons, and a Lesson pairs a written Tutor with Widgets the learner moves. The words Topic, Lesson, Lesson status, Widget and Tutor are defined in [GLOSSARY.md](GLOSSARY.md) and used exactly, in the code, the docs and every page.

Twelve of 40 Lessons are Available. Topic 1 starts with eleven accounting Lessons on financial statements, cash flows, margins, returns, debt and adjustments to reported numbers. Its four statistics Lessons are In progress. Topic 2 · Lesson 2, "What is future money worth today?", shows how a discount rate changes the value today of a fixed future payment. The other In progress Lessons each have a page that says what they will teach.

## Pages

| Address | What it is |
|---|---|
| `/` | Landing page: the tagline, four Widgets to try, the five Topics, how a Lesson works |
| `/about` | Why Diversified exists, how a Lesson works, principles, roadmap, what it is not |
| `/topics` | The five Topics in order |
| `/topics/<topic>` | One Topic: what you will be able to do, and its Lessons |
| `/topics/<topic>/<lesson>` | One Lesson. An Available Lesson opens its workspace (Tutor pane and Widgets). An In progress Lesson shows its goals, Key ideas and any minutes set, and points to a Lesson that can be taken now |

Every page shares a skip link and the top bar with the Topics menu. Browsing pages and Lesson previews also have the site footer. An Available Lesson opens the focused workspace.

## One catalogue drives every Topic and Lesson

[lib/catalogue.ts](lib/catalogue.ts) holds every Topic and Lesson with its order, slug, title, copy, Lesson status and optional minutes. The pages, the Topics menu, the footer, the counts ("12 of 40 Lessons available across 5 Topics"), "Topic N · Lesson M", the breadcrumbs and previous and next are all read from it and from nowhere else. Adding or editing a Lesson there changes every page that mentions it. [lib/site-nav.ts](lib/site-nav.ts) builds the addresses.

### Making a Lesson Available

1. Author a definition with a stable Lesson id and version, ordered Key ideas, Widget settings, Checkpoint choices and hint, and review. [Company accounts](lib/accounting/company-accounts.ts) is the example. Add it to [the engine registry](lib/engine-lessons.ts).
2. Follow the [Widget checklist](docs/WIDGETS.md#13-checklist-for-a-new-widget). Review the In progress workspace at its catalogue URL in local development or on Vercel Preview. For Company accounts, open `/topics/numbers-and-stats/company-accounts`.
3. Change the catalogue status to Available when it is ready for production. The engine uses the shared [Lesson frame](docs/DESIGN.md#42-unified-two-pane-lesson-workspace) and keeps browser progress by Lesson version.

The workspace check in `npm test` requires a workspace for each Available Lesson. The present-value Lesson has its own versioned definition and workspace.

Before publishing, check the workspace at desktop and phone widths. Resize and reset the split, test the jump to Workspace, and verify that the completion link appears only when another Available Lesson follows. Check the Widget's explanation and colors in both themes.

## Local development

Use Node.js 24. Run `npm ci` and `npm run dev`. Public Lessons need no `.env` file or external services. Widgets and Checkpoints run in the browser, and progress stays in the same browser when storage is available; it is not synced between devices. To test sign-in (Google, Apple, Microsoft, GitHub or an emailed code), see [sign-in setup and verification](docs/workos-auth.md). For the Lesson 1 live Tutor, see [corpus setup, retrieval evaluation and the adaptive walkthrough](docs/tutor-live.md).

```sh
npm run check
npm test
npm run build
```

`npm test` runs the `node:test` files in `test/`: the Topic catalogue, navigation, Widget calculations, and Lesson progression. Check the layout and interactions in the browser after building.

## Where things are

| What | Where |
|---|---|
| How the site looks and behaves: tokens, type, layout, every page pattern, motion | [docs/DESIGN.md](docs/DESIGN.md) |
| How a Widget is built, and the four landing Widgets | [docs/WIDGETS.md](docs/WIDGETS.md) |
| Present-value Lesson settings and Checkpoint grading | [lib/lesson.ts](lib/lesson.ts) |
| Copy that more than one page shows | [lib/brand.ts](lib/brand.ts) (tagline, not-advice note), [lib/lesson-guide.ts](lib/lesson-guide.ts) (how a Lesson works) |
| Widget maths, with no dependencies | [lib/widget-maths.ts](lib/widget-maths.ts) |
| The site frame, the Topic and Lesson pieces, the landing Widgets | `app/_frame/`, `app/_topics/`, `app/_landing/` |

The browser-tab icon, home-screen icon and share image are drawn by `app/icon.tsx`, `app/apple-icon.tsx` and `app/opengraph-image.tsx`, using the fonts in [assets/fonts](assets/fonts/README.md).

## Hosted environments

Build and serve the site with `npm run build` and `npm start`, or deploy it to a host that supports Next.js. For sign-in, set the [environment variables](docs/workos-auth.md#environment-variables) and [WorkOS settings](docs/workos-auth.md#workos-dashboard-per-environment). Set `metadataBase` in `app/layout.tsx` when the public address is known so links can show a share image.
