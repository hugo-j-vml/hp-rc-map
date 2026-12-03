# Changes since Figma v2

Everything the live prototype now does differently from the **v2 frames** in Figma ([Remote Communities Map](https://www.figma.com/design/PKAKHLevjAgWsfwa4gI0tF/Remote-Communities-Map), file key `PKAKHLevjAgWsfwa4gI0tF`). **The v3 frames have been built from this list** (section "v3 · Built from the live prototype (Nov 2026)", node `72:3749`, with kit `70:3703`). The client edits made after v3 are in the section **"Export for Jaz - 11 November"** (node `95:6750`, new components in kit `98:9083`), built on 11 November 2026 from a copy of v3. For changes after that, add them here and update that section. The prototype's code (`prototype/css/styles.css` in particular) is the exact spec. Values below are taken from it.

Colours are the v2 kit greys: grey 050 `#f7f7f7`, 100 `#eeeeee`, 200 `#dedede`, 300 `#c4c4c4`, 500 `#8a8a8a`, 700 `#4d4d4d`, 900 `#1f1f1f`. Corners are 4px unless stated.

## Whole page

| Figma v2 | Prototype now |
|---|---|
| Inter | **Beausite Classic** (HP brand font; Regular 400, Medium 500, Semibold 600, Bold 700). Inter is only the fallback. The v3 Figma frames still use Inter, as Beausite isn't available in Figma |
| Desktop side panel 400px (560px only for the rich profile) | **560px for every view** (home, filters, both profiles), so it never jumps width |

## Header (D01–D04 desktop, M01–M04 mobile)

Figma v2 had its own header: HP logo, "Remote Communities Map", About the program, Stories, Find your service provider, Share. The prototype now uses a **wireframe of the live HP Remote Communities site header** (remotecommunities.horizonpower.com.au):

- **Desktop:** 138px tall, padding 0 24 0 48.
  - **Logo:** placeholder box 150 × 40, grey 300, labelled "Horizon Power | Remote Communities logo".
  - **Top row (82px tall, 1px grey 300 line underneath):** utility links Contact us, Login and Search. 32px icon and 16px Medium text, grey 500, 32px apart.
  - **Bottom row:** main nav Program purpose, Community progress, Latest news and Community members. 16px Semibold, grey 900, 32px apart.
- **Mobile:** 81px tall.
  - **Logo:** the creative's logo lock-up, scaled to 24px tall (Nov 2026; desktop uses the creative's sizes). See "Header logo and map".
  - **Icons:** call, login (person) and search icons, then a menu icon. The "Menu" text label is gone.
- **Lost from the header:** the Figma header's Stories, Share and Find your service provider. Stories are in the side panel, Share is on each profile, and service providers are in Filters.

## Side panel: home (D01, D01b, M01)

- **Visual treatment (Nov 2026):** the heading is dark red `#780D02`; the search field, search button, Filters and the filters panel's "Show N communities" button follow HP's Design System (file `YO73hE2jQ5KwtoR9eYrnzj`: Buttons `7453:3951`, Input `7453:15863`); the story list sits in a sand band with the creative's torn top edge, running to the bottom of the panel. `CLAUDE.md` has the values. Where the lines below give older greys or sizes, those are superseded. **Not yet in Figma.**

- **No stats (client edit, Nov 2026):** the four stat tiles are gone. The intro leads straight into the search row, then the story list. **In the 11 November export.**
- **Search row:**
  - **Split (client edit, Nov 2026):** the search box takes the room and Filters is 120px wide (the story thumbnails' width, so they line up), growing when the count badge shows; 8px apart. (The 11 November export has the earlier 371px and 116px split.)
  - **Search box and button:** one 48px-high control: the Design System text input (white, 2px navy border to match the Filters button (client edit), 4px corners, 3px when active, navy 16px Regular text) wrapping the Core/Navy `#001E3C` search button (client edit, was orange; 24px white icon) on the right.
  - **Placeholder:** **"Search communities"** on desktop; just **"Search"** on mobile, where the longer one doesn't fit.
  - **Filters button:** has a **sliders (filter) icon** before the label. The kit has no filter icon; this one was drawn to match, so ask the designer for an official one. With filters active it also shows a small count badge.
  - **Search results:** typing shows a dropdown of matches (name, also known as, region) that overlays the content below, like a native select, so the story list doesn't jump (client edit, Nov 2026). It's as wide as the search field (input plus search button), 4px below it: white, 1px grey 300 border, 4px corners, shadow 0 4 12 at 12% black, rows 12 × 16px padding split by 1px grey 200 lines, at most 320px tall then it scrolls. It closes on Escape, or a click or tab outside the field, and reopens when you type or click back in. On mobile, typing opens the sheet to full height so the list isn't cut off. **Not yet in Figma.**
- **Story cards (the listing under the search row):**
  - The **"Read more →" link is gone**; the whole card is the link.
  - Title 18px Semibold, with the summary directly under it.
  - Image placeholder 120 × 90 on the right.
  - **States:** hover underlines the title, and keyboard focus puts a 3px grey 900 outline around the whole card.

## Side panel: filters (D02, M02)

- **Region tiles** are now HP's **four service areas** with counts: **Kimberley 78, Pilbara 17, Gascoyne/Mid West 8, Esperance/Goldfields 14**. Figma v2 had three regions: Kimberley 78, Pilbara & Mid West/Gascoyne 25, Goldfields-Esperance 14.
- **Service provider dropdown:** disabled, with the note "Service provider details are still to come from Horizon Power."
- **Footer:** Clear all, plus "Show N communities", where N is the live count. The footer splits into two equal halves, 12px apart, on every screen size (client edit, Nov 2026): Clear all (underlined text link) centred in the left half, and the primary button filling the right half with its text centred. On mobile the footer gap is 8px and the button text is 14px with 6px side padding, so it fits on one line at 360px wide and up (it wraps to two lines below that). **Not yet in Figma.**

## Map (all frames)

- **Regions:**
  - **Old drawing:** Figma's dashed region lines and three labels.
  - **New drawing:** **four shaded service areas**, traced from HP's "Service area" poster: Kimberley `#d9d9d9`, Pilbara `#e4e4e4`, Gascoyne/Mid West `#ededed`, Esperance/Goldfields `#e0e0e0`.
  - **Edges:** a 2px white line between areas, and the state outline in grey 500, 1.5px.
  - **South West:** the South West Interconnected System area is left **blank (white)**.
  - **Labels:** KIMBERLEY, PILBARA, GASCOYNE/MID WEST and ESPERANCE/GOLDFIELDS.
- **Markers:** sizes as v2.
  - **Community:** 14px, grey 700, with a 2px white border.
  - **Story:** 22px ring.
  - **Not in filter:** grey 300.
  - **Cluster:** 40px, grey 900, with a 3px white border.
  - **New: a cluster containing a story** gets an extra 2px grey 900 ring outside its white border.
- **Selected marker, tightened:** **26px overall.** That's a 22px grey 900 dot with a 3px white border and a 2px grey 900 ring hugging it (v2's outer ring was about 44px with a gap).
- **Community name labels:**
  - **Placement:** each name takes the first free spot around its dot: right, left, above, below, then the corners. Names never overlap other names or dots. So **some names sit left of, above or below their dot**, not always to the right.
  - **Resting:** 13px Medium, grey 700, 14px from the dot's centre, nudged 2px down so it centres optically.
  - **Hover, focus and selected:** the **name itself highlights in place**. Grey 900 background, white 13px Semibold text, 4px corners, 2px × 6px padding. It does **not** move or turn into a separate tooltip above the dot.
  - **Selected:** the name sits 25px from the centre, clear of the 26px ring.
  - **Clickable:** names select their community, just like the dot.
  - **Tooltip:** the floating dark tooltip above a dot now only appears when the dot has no visible name, for example when zoomed out.
- **Key:**
  - **On load:** shows open (as v2). It now has a chevron in its header row.
  - **After first use:** the first time someone uses the map, it **collapses to a "Key" pill** (fully rounded, 1px grey 500 border, chevron). The pill opens and closes it.
  - **Mobile:** it starts as the pill.
- **Zoom buttons (desktop):** unchanged, bottom right, 48 × 48.

## Header logo and map (Nov 2026)

- The header logo and the whole map now follow the creative's frames in `P9Y58ygtCG3Ap8DGGMThu2` (overview `121:7214`, D01 `129:10904`); see `CLAUDE.md` for the values. That file, not this list, is the visual spec for them. The wireframe export still shows the greyscale map and placeholder logo.

## Profiles (D03/D03b, D04/D04b, M03/M04)

- **Visual treatment (Nov 2026):** the profiles now follow the creative's D03b and D04b frames in the separate file `P9Y58ygtCG3Ap8DGGMThu2` (style only, with the prototype's content), so they are no longer greyscale. That file, not this list, is the visual spec for the profiles. The wireframe export ("Export for Jaz - 11 November") still shows the greyscale profiles; don't restyle the wireframes unless asked.

- **Width:** both profile types are now 560px wide on desktop (D04 was 400px).
- **No tabs (client edit, Nov 2026):** the rich profile's Overview / Story / Work / Yarn with us tabs are gone. The content just scrolls down the panel: facts, story, work, Yarn with us, nearby communities. The "Community story" tag still scrolls the panel to the story. **In the 11 November export.**
- **Hear the name (client edit, Nov 2026):** a round 40px speaker button sits 8px after the community name in both profile types (28px icon, 1.5 stroke, drawn to match the set). Hover fills it grey 100; while the clip plays it is solid grey 900 with a white icon. It is labelled "Hear how to say [name]". There are no recordings yet, so it shows a placeholder message. **In the 11 November export.**
- **Closing (client edit, Nov 2026):** the cross closes the profile and zooms the map back out to the opening view. (Behaviour only; worth a prototype note.)
- **No "All communities" link (client edit, Nov 2026):** the profile bar holds only Share and Close, right-aligned. **In the 11 November export.**
- **About box (client edit, Nov 2026):** the facts (Population, Languages spoken, Traditional Owners, Service provider; or Region and Service provider on simple profiles) move into a grey 100 box like the service provider one: 24px padding (20px on mobile), 4px corners, no visible heading (client edit: the "About [name]" label was removed; screen readers still get "About [name]"), the facts grid, then the transition milestones with no heading (the list is labelled "Transition milestones" for screen readers): white rows, 4px apart, 12 × 16px padding: a 32px status icon (completed = grey 900 circle with a white tick; in progress or not started = crossed-box placeholder), the milestone title (16px Semibold) and its status (14px grey 700: "Completed [dd mmm yy]" or "In progress · Due [completion date]"). **Only completed and in-progress milestones show**; not-started ones are hidden, as HP is sensitive about work that hasn't started. The five milestones come from the client's mock-up; it shows five cards across, but here they stack, as five across doesn't fit the panel. On simple profiles with no works data it replaces the "works will show here" note. **In the 11 November export, except that the export still has the "About [name]" label.**
- **No tags under the name (client edit, Nov 2026):** the "Our team visited · [Month 2026]" and "Community story" tags are gone from the story profile. The name (and "Also known as") now sits straight above the About box. **In the 11 November export.**
- **Story photos and text (Nov 2026):** the five flagships (Papulankutja, Kiwirrkurra, Cockatoo Springs, Chile Creek, Four Mile) now have HP's headlines, text and a photo each. The photo fills the profile hero (desktop 560 × 280) and the side-panel card thumbnail (120 × 90, 4px corners, cover crop); each card's summary is the story headline. Four Mile replaces "Four Mile or Embulgun (TBC)". Cockatoo Springs is also known as Ngunulum. Only Papulankutja keeps the video, quote, photos and before-and-after placeholders. **Not yet in Figma.**
- **News article link (Nov 2026):** Papulankutja's story text is followed by a link to HP's article. 16px below the paragraph, with no label above it (client edit), the article title "Renewable power secures energy future for Blackstone community" as a link (16px semibold, grey 900, underlined, 3px offset) ending in the 24px arrow-right icon. Then the video placeholder as before. **Not yet in Figma.**
- **Layout:** otherwise unchanged from v2.
- **No image on simple profiles (client edit, Nov 2026):** the simple profile (D04) has no hero image or placeholder; the name block sits straight under the profile bar. Not yet in the creative's Figma, which shows a photo.
- **No works yet (client edit, Nov 2026):** every profile, simple ones included, has the "What we've done and what's planned" heading. For communities with no works it's followed by "Planning in progress" (16px regular, navy, line height 1.45). Not yet in the creative's Figma.
- **Nearby communities:** the list uses real distances, e.g. "Munget · 1 km away".

## Mobile (M01–M04)

- **Key and zoom buttons:** moved from the top of the map to the **bottom right, just above the bottom sheet**. The zoom buttons are stacked in the corner, with the Key pill to their left. The key opens upwards.
- **Profiles:** when a profile opens, the sheet takes 71% of the screen and the buttons move up with it.
- **Sheet heights:** home 40%, profile 71%. Filters are full screen.

## New layout options (prototype-only experiments, behind Shift + O)

This one is being compared, and the client is to choose.

- **Goldfields takes in the NG lands** (`?ngLands=1`): an alternative region drawing where Esperance/Goldfields extends north along the border to cover the 11 Ngaanyatjarra lands communities. There's an open question for the client: which drawing is right?

Floating story cards, pinned story cards and progress bars were tried here and **removed after client review (Nov 2026)**. The v3 option frames O1 (floating cards), O2 (pinned cards) and O4 (progress bars) are out of date, and aren't in the 11 November export.

The options panel itself (black, bottom right) is a prototype tool, not part of the design.

## Unchanged from v2

Filter tile styles (program tiles with descriptions, selected = solid fill), facts, story sections (video, quote, photos, before and after), the "What is a smart meter?" explainer, the "Yarn with us" contact block, the work items with status tags, and the map's grey background (`#f5f5f5`).

## Base plate and Back to top (Nov 2026, not yet in Figma wireframes)

- The home and profile panes now end with the creative's base plate (`166:10023` in the creative's file) and a "Back to top" bar that scrolls the pane to the top. Panel width only. Not in the 11 November export.

## Works list replaces the milestones in the About box (client edit, Nov 2026)

The transition milestone rows are gone. "What we've done and what's planned" (now an eyebrow label "Works", 14px navy like Region and Service provider, replacing the heading; then works grouped by program with icon, title, program and date, and a Completed, In progress or Planned tag) now sits inside the About band, under the facts, on both profiles. It is no longer a separate section further down. Every community has works: Papulankutja and Kiwirrkurra the sample ones, the rest two or three placeholders. This supersedes the About box paragraph above. Not yet in the Figma wireframes.

## Works as red blocks (client edit, Nov 2026)

The works list uses the milestone rows' tight style: 12 × 16px padding, 4px apart, 4px corners, a 40px hand-drawn works icon, the title (16px Semibold) and a 14px "program · date" line. Completed is Desert/Dark `#780D02` with white text and a white icon; in progress is `#FEF1E7` with a 1px `#780D02` border and red text; planned is transparent with a 1px `#D44A31` border and red text. Order is completed, in progress, planned, with no program headings or status tags. Not yet in the Figma wireframes.

Every community's works also start with a completed "Initial visit and safety inspection" ("Completed 2025", no program), using the ticked-circle icon in the dark red block. Not yet in the Figma wireframes.

Map pins are 30% larger than the design (20px pin becomes 26px; the 18 × 25 story and selected pin becomes 23.4 × 32.5) and place names are 14px instead of 13px (client edit). The key's own pins are unchanged. Not yet in the Figma wireframes.

Community names and the highlighted and tooltip labels are 16px (client edit; design: 13px). Region names stay at the design's 10px (16px was tried and looked out of place). The numbers in group circles stay at 14px. Not yet in the Figma wireframes.

The landing Filters button is Core/Navy `#001E3C` (2px outline, text and count badge) instead of orange, to go with the navy search field; it darkens to Desert/Dark on hover (client edit). Not yet in the Figma wireframes.

## Version 2 (prototype-v2, from 25 Nov 2026)

- **Map markers:** unselected communities are 14px Mid 1 (`#D44A31`) dots with a white ring instead of red pins; the selected community keeps the large outlined pin. Story communities are dots until selected. The Key lists Community, Selected community, Not in current filter and Group of communities.
- **Sentence case:** region names on the map are sentence case, not all caps.
- **Place names appear earlier:** community names show from 1.4 × the state view (was 3.5 ×), two zoom-button presses earlier.
- **Region labels:** 16px (was 10px) in Desert/Dark `#780D02` (was navy), still semibold with 4% letter spacing and a 1px white outline.
- **Region labels dodge things:** the four region names move from their designed spots to the nearest clear spot (no overlap with groups, dots, place names, the Key or zoom buttons; inside their own region's land and the map). They return to the designed spots when nothing is in the way.
- **Smooth zoom:** the wheel and +/- buttons ease over about a quarter of a second instead of jumping 1.6 × in one frame; not a visual change to any frame.
- **Names hold still while zooming:** place names, groups and region names slide with the map during a zoom and are redone once it stops, rather than jumping between spots each frame.
- **Details under the name:** the facts (Region, Service provider and so on) sit under the place name, above the torn sand band; the band holds only the works.
- **High content (story) nodes:** a 22px bush green (`#4C6A48`) dot with a white ring and a further 2px green ring outside it (the selected green pin has the same ring) (groups containing one are bush green too), larger than the 14px Mid 1 community dots; the Key lists it as Community with a story.
- **Story nodes, selected:** a selected high content (story) community uses a bush green pin and a bush green highlighted name; other communities keep the red pin and dark red name.
- **Service provider and names:** the Service provider fact shows the region's provider (Kimberley Regional Service Providers for Kimberley, Meta Maya Services for Pilbara and Gascoyne/Mid West, Ngaanyatjarra Services for Esperance/Goldfields), always in full with no abbreviations; Traditional Owners and Languages spoken are comma-separated lists, with `[Traditional Owner group]` and `[Traditional language]` as placeholders.
- **Filters:** each group (Region, Service provider, Program, Type of work, Status) is a folded-up 56px button with the name, an "N selected" badge and a chevron; click to open its tiles. Service provider is a live filter with three tiles (78, 25 and 14 communities).
- **Works heading:** the "Works" label above the works list in the sand band is gone on both profiles.
- **Photos:** a plain gallery of six placeholder tiles, three across, with no "View all" link or "+ more" tile.
- **Low content profile details:** the simple profile's details are Region, Languages spoken, Traditional Owners and Service provider, in the same two-column grid as the story profile.
- **Profile details aligned:** both profiles list Region, Service provider, Traditional Owners and Languages spoken in that order (two columns); the story profile adds Population on a third row.
- **Filtered-out nodes:** communities outside the current filter are hidden on the map (no blue dots or blue groups), and the Key has no "Not in current filter" row.
- **Filter styling:** options are indented 24px under their heading; an open heading has a 2px `#780D02` outline with a `#FEF1E7` fill; option buttons are outlined `#D44A31` with `#780D02` text when off, and `#780D02` with white text when on, like the works blocks.
- **Profile details reordered:** both profiles now list Traditional Owners and Languages spoken on the first row, then Region and Service provider; the story profile still adds Population on a third row.
- **Search and Filters colour:** the search field (border, text, placeholder, button) and the Filters button (outline, text, icon, count circle) are `#780D02` instead of navy; hover is `#C54630` on the search button and a `#FEF1E7` fill on Filters.
- **Info icon:** the circled "i" is removed everywhere (explainer headings and the emergency line); the text stands alone.
- **Option: region colours** (Shift + O, off by default): flat region fills with no outlines: Kimberley `#D5E7C7`, Pilbara `#E8F6F6`, Gascoyne/Mid West `#FCF0D8`, Esperance/Goldfields `#DFEDFF`; SWIS area blank; map background (sea) `#F3F3F4`.
- **Options:** the "Goldfields takes in the NG lands" option is removed; Esperance/Goldfields is always the poster's drawing.
- **Option: RC palette colours** (Shift + O, off by default; alternative to region colours): flat fills, no outlines: Kimberley `#9EA790`, Pilbara `#F2B63E`, Gascoyne/Mid West `#F07A3F`, Esperance/Goldfields `#4C6A48` with a white name; sea `#F3F3F4`.
- **Name in the profile header, with phonetics:** the community name (32px, Desert/Dark, bold) sits at the left of the profile bar, with Share and Close at the right, and the bar no longer sticks when the panel scrolls. Under it is a phonetic spelling (Inter 16/24 regular, navy, `[fuh-NET-iks PLAYSS-hohl-duh]` as a placeholder on every community), with the speaker button (40px) beside it, then any "Also known as" line (15px). A high content profile then shows its photo, then the details (24px above them); a low content profile shows the details straight after (16px above). Phonetics are respelled in syllables with the stressed one in capitals, as Australian media do.
- **Option: content pane layout variant** (Shift + O, off by default): on restores the earlier profile layout (sticky bar of Share and Close only; name, speaker button and other names below the photo; no phonetics). Off is the layout above.
- **Service provider block under the details:** Service provider is removed from the details (Population takes its place on high content profiles; low content leaves that spot blank). Directly under the details is a block with no band, torn edges or "Yarn with them..." text, set like the details (32px sides, 16px on phones; "Regional service provider" label 14/20 navy over the provider's real name 18/24 semibold Desert/Dark), then Call and Email buttons and "In an emergency, call 000". The earlier layout option keeps the old band near the end.
- **Explainers in line:** the "What is ...?" explainers on low content profiles have no side padding, so they line up with the details and the nearby communities (they were indented a further 20px). The earlier layout option keeps the indent.
- **Explainer headings:** the "What is ...?" headings are h3s at 18px semibold Desert/Dark, the same as "Nearby communities" (they were h4s at 15px). The earlier layout option keeps 15px.
- **Story headline:** the story headline is an h3 at 18px semibold Desert/Dark like every other h3 in the panel (it was 22px bold). The earlier layout option keeps 22px bold.
- **Type scale of the Remote Communities site:** section headings in the profile pane (story headline, Photos, Before and after, explainers, Nearby communities) follow the site's h4 step: 24/30 weight 500 from 1024px, 20/26 weight 600 from 768px, 18/24 weight 600 below, with no letter spacing; prose (story text, explainer text and links, "Also known as") is 16/22. No extra letter spacing anywhere in the pane. The community name stays 32px bold. The earlier layout option keeps its sizes. The site's scale: h1 50/56, h2 40/46, h3 32/38, h4 24/30 (each steps down at 1024px and 768px); body 16/22; body large 18/24; small 14/22.
- **Explainer spacing and white nearby section:** explainers are 32px apart (they were 64px). "Nearby communities" is a white section with the torn top edge (`edge-top.svg` with its fill changed to white, `edge-top-white.svg`) above it. There is no bottom edge: the white carries on down to the base plate (64px of white above it, and the no-backing plate artwork so no sand shows). The earlier layout option is unchanged.
- **Filters have no show more:** opening Type of work lists all 10 options; the "Show 5 more" / "Show fewer" link is removed.
- **Filter options one size:** Program options' icons are 32px like Type of work's (were 48px); the 72px minimum height is gone, so tiles are 56px or as tall as their description needs.
- **Type of work placeholders:** options without an icon show a dashed crossed box (32px) in the icon's place so labels line up.
- **Square service-area corners:** the four service areas are plain polygons with square corners (the design rounds them 4px, which left notches where areas meet). The coastline is unchanged.
