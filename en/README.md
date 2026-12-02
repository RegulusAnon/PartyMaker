# Party Maker — political party infobox editor

An editor for **political party infoboxes** in the classic Wikipedia style, with a live preview and export to **high-resolution PNG**, wikitext, HTML, JSON and a shareable link. A sibling of [wikiboxmileditor](https://github.com/RegulusAnon/wikiboxmileditor) (military conflicts), inspired by [PartyBox](https://theameliamay.github.io/PartyBox/), with many more fields and options.

**Site:** https://regulusanon.github.io/PartyMaker/en/

**Languages:** [Português](../README.md) · English · [Español](../es/README.md) · [Français](../fr/README.md) · [Русский](../ru/README.md)

**Powered by Patheon Team**

---

## How to use

1. Open the site (or `en/index.html` straight from your disk — no server or installation needed).
2. Pick an example under **Examples…** or start fresh with **Clear**.
3. Edit the fields on the left; the box on the right updates with every keystroke.
4. Click a row in the box to jump straight to the matching field.
5. Click **Export PNG** and choose the resolution (2×, 3× or 4×) and margin.

Your project is saved automatically in the browser (`localStorage`). To move it to another computer, use **Save JSON** / **Open** or **Link**.

### Formatting in fields

| You type | Result in the box |
|---|---|
| `[[Social democracy]]` | blue link |
| `[[Party X\|PX]]` | blue link with the text "PX" |
| `'''bold'''` / `''italic''` | **bold** / *italic* |
| `<br />` or Enter (in text areas) | line break |

## Features

- **Live preview** on an article sheet (with an automatically generated lead paragraph) or in **Box only** mode; 150% zoom.
- **Faithful Wikipedia look:** `#a2a9b1` borders, `#f8f9fa` background, `#202122` text, `#3366cc` links, 3px `border-spacing`, width in `em`, sans-serif type (`-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Lato, Helvetica, Arial, sans-serif`), Vector 2022 (14.08px) or classic Vector (12.32px) sizes. With no party colour set, the header stays transparent, just like an empty `colorcode` on Wikipedia.
- **Header in the party colour** in three styles (filled, stripe, neutral), with automatic or manual text contrast.
- **Basic information:** name, native name, abbreviation, country, slogan, anthem, founding date, dissolution date, website.
- **Images:** logo, party flag and election symbol, by local upload (with thumbnail) or URL, with adjustable width, full width and caption.
- **Unlimited official and de facto colours** (picker + hex + name); the first official colour fills the header.
- **Dynamic lists** (add, remove, drag or move with arrows): positions and leaders, lineage (split, merger, predecessor, successor), ideologies, affiliations, wings, chambers, custom fields (row, header or wide text).
- **Political position** as text, with an optional **visual spectrum** and separate **social/fiscal** fields. Also optional: a two-axis **political compass** (economic left/right × social libertarian/authoritarian, −10 to +10) with coloured quadrants. Drag the dot or use the sliders. It appears in the box, in the PNG and, as a comment, in the wikitext.
- **Organisation:** headquarters, newspaper, think tank, membership + year, religion.
- **Representation:** chambers with a "seats / total" composition bar (adjustable bar colour).
- **Election results:** an editable table (free rows and columns) inside the box.
- **Section order** by drag and drop, with the option to hide each section or give it a coloured header.
- **Notes (optional):** one note per line, shown numbered at the bottom of the box and exported as `footnotes` in the wikitext.
- **Paramilitary wing / armed wing** among the wing suggestions, for real or hypothetical parties.
- **Show/hide empty fields.**
- **Undo/redo** (Ctrl+Z / Ctrl+Y) and **Clear**.
- **Exports:**
  - **PNG** at 2×/3×/4×, box only, white background, optional margin; download or copy to the clipboard.
  - Self-contained **HTML** with embedded CSS.
  - **Wikitext** for `{{Infobox political party}}` (+ a `wikitable` of results).
  - Project **JSON** (with embedded images) to save/open.
  - **Shareable link:** the project is compressed into the link itself (`#p=…`), no server involved.
- **Fictional examples:** Democratic Dawn Party, Liberal Conservative Union, Federal Green Alliance.
- **Real examples**, using data from the English Wikipedia infoboxes (December 2026): Communist Party of the Soviet Union, National Fascist Party, People's Action Party (Singapore), Liberal Democratic Party (Japan) and MPLA (Angola). They use every feature: colours, seats, election results, wings, spectrum, compass and notes. Compass positions are editorial estimates, not Wikipedia data.
- **Five languages:** Portuguese, English, Spanish, French and Russian, each with its own page (`/`, `/en/`, `/es/`, `/fr/`, `/ru/`) and README. The language picker switches pages without losing your project, and the box labels can use a different language from the interface.
- **Light/dark theme**, responsive layout (Editor/Preview tabs on mobile), keyboard navigation, accessible labels and visible focus.
- **Works offline**: no CDN; `html2canvas` lives in `vendor/`.

## How the PNG is made

The box is drawn off-screen with the same CSS as the preview and rasterised by [html2canvas](https://html2canvas.hertzen.com/) (local copy in `vendor/`). SVG logos are first converted to bitmaps at the chosen resolution so they don't distort. If html2canvas fails, a fallback SVG `foreignObject` renderer takes over.

Images loaded by **URL** only make it into the PNG if the source site allows CORS; otherwise the editor warns you. To be safe, download the image and use **Upload file**.

## Structure

```text
index.html                 Portuguese page (single source of the HTML)
en/ es/ fr/ ru/            each language's page and README (index.html is generated)
tools/gen-langs.py         generates en/ es/ fr/ ru/index.html from index.html
style.css                  interface styles
script.js                  state, editor, infobox (CSS in BOX_CSS), exports, translations (I18N)
vendor/html2canvas.min.js  html2canvas 1.4.1 (MIT)
```

The infobox CSS lives in `script.js` (the `BOX_CSS` constant) so the preview, the PNG and the exported HTML all use exactly the same rules.

The language pages share the root's `style.css`, `script.js` and `vendor/`. After changing `index.html`, run `python3 tools/gen-langs.py` to update them.

## Credits

- Development: **Patheon Team**.
- Inspiration: [PartyBox](https://theameliamay.github.io/PartyBox/) and [wikiboxmileditor](https://github.com/RegulusAnon/wikiboxmileditor).
- [html2canvas](https://github.com/niklasvh/html2canvas) © Niklas von Hertzen, MIT licence (`vendor/html2canvas.LICENSE`).
- Visual style based on Wikipedia infoboxes. An independent project with no affiliation to Wikipedia or the Wikimedia Foundation; none of their logos are used. The examples are fictional.

MIT licence — see `LICENSE`.

---

**Powered by Patheon Team**
