# CFAC School Website — UI & UX Redesign Plan & Mobile/Desktop Audit (Vercel v0 Brief)

> **Purpose of This Document**
> Round 1 of the redesign has been pulled (`app/site/[slug]/*`). Backend, auth, routing, and ERP portals remain intact.
> This updated specification gives **Vercel v0 exact Round 2 instructions** to fix the **mobile layout, text alignment, desktop grid glitches, and modal bugs** audited live on `/site/ankanneer`, while preserving all working API integrations and institutional design goals.

---

## 0. STRICT GUARDRAILS FOR VERCEL v0 (READ FIRST)

> [!CAUTION]
> **DO NOT TOUCH THE BACKEND, DATABASE, AUTH, ROUTING, OR ERP PORTALS.**
> Every data-fetching endpoint, ERP form upload API, wildcard subdomain router, and admin/school portal is already live in production (`https://cfac.in/api`).

### Strictly DO NOT Modify / Delete / Replace
- **DO NOT touch any backend or server files**: `app.js`, `app-new.js`, `app-backup.js`, `backend-app.js`, `backend-app.pre-session-engine.js`, `course_progressions_backup.json`, `switch-env.js`, or any Express endpoints.
- **DO NOT create mock APIs or change live API URLs**: Keep calling `https://cfac.in/api/...` (via `process.env.NEXT_PUBLIC_CFAC_API || 'https://cfac.in/api'`).
- **DO NOT modify routing, middleware, or config files**: `middleware.js`, `next.config.js`, `next.config.mjs`, `package.json`, `postcss.config.mjs`, `jsconfig.json`, `tsconfig.json`, `firebase.js`, `capacitor.config.ts`, `.env.local`.
- **DO NOT modify `app/site/[slug]/lib.js`** data-fetching contract (`fetchSchoolSiteOrRedirect`, `getSiteBasePath`, `resolveMediaUrl`, `buildPolicyContact`).
- **DO NOT modify any ERP/Admin/Portal routes**: `app/portal/*`, `app/dashboard/*`, `app/school-portal/*`, `app/examiner/*`, `app/api/*`, `app/data-deletion/*`.
- **DO NOT break compliance routes**: Keep `app/site/[slug]/terms/page.jsx`, `app/site/[slug]/privacy/page.jsx`, and `app/site/[slug]/refunds/page.jsx` working seamlessly via `PolicyPageShell` in `SiteChrome.jsx`.
- **DO NOT delete existing assets** in `public/` (`logo.png`, `logo2.png`, `course-images/*`, `facility-images/*`) or `app/site/[slug]/course-art/*.webp`.
- **DO NOT install new dependencies**. `next@16.1.6`, `react@19.2.3`, `tailwindcss@4`, `framer-motion@^12.38.0`, and `lucide-react@^1.37.0` are already installed.

### ONLY Edit Within This Scope
- `app/site/[slug]/layout.jsx`
- `app/site/[slug]/SiteChrome.jsx`
- `app/site/[slug]/SiteLanding.jsx`
- `app/site/[slug]/SiteMotion.jsx`
- `app/site/[slug]/CourseTracksShowcase.jsx`
- `app/site/[slug]/FacilitiesShowcase.jsx`
- `app/site/[slug]/AdmissionModal.jsx`
- `app/site/[slug]/courseHelpers.js`

---

## 1. DESIGN DIRECTION & INSTITUTIONAL BRANDING

- **Institutional Cultural Vibe — NOT Corporate SaaS or Business Agency**:
  - Educational & cultural fine-arts academy website (*Visual Arts, Classical Dance, Vocal & Instrumental Music, Drama, Craft, Yoga*) in association with **Contemporary Foundation for Art and Craft (CFAC)**.
  - Warm daylight palette ONLY: Crisp White (`#FFFFFF`), Warm Gallery Ivory (`#FAF8F5`), Soft Sky-Mist (`#F3F7FC`), Hairline Borders (`rgba(15, 23, 42, 0.08)`), Ink (`#0F172A`), Slate Body (`#334155`). Zero dark `bg-slate-950` slabs or dark overlays.
  - Typography: `Playfair Display` headings + `Plus Jakarta Sans` UI/body.
- **Strict Terminology Rule**: Never display `Affiliate`, `Affiliated`, or `Affiliation` — always use **`Associate`**, **`Associated`**, **`Association`** (`sanitizeAssociation(...)` stays mandatory).
- **Zero Public Fee Info**: Keep `#fees` and `Fee Policy` removed completely (only `"Online School Fee Payment & Instant Receipts"` inside Section 4's My CFAC app facilities list without rupee prices or fee schedules).
- **Prominent Co-Branding**: Keep `/logo.png` crest beside school identity in navbar/hero, and `/logo2.png` horizontal lockup in **"Powered by CFAC"** Facilities spotlight & custom light footer.

---

## 2. AUDIT FINDINGS TO FIX IN ROUND 2 (BUGS, MOBILE LAYOUT & TEXT ALIGNMENT)

> **Audit Basis**: Live inspection of Round 1 (`f936b1c`) on `http://localhost:3001/site/ankanneer` at **Mobile (`375x812`)** and **Desktop (`1280x800`)**, plus full code review of `app/site/[slug]/*`.

### Priority 1 — Mobile Layout Overhaul (`360px–640px`)

1. **Courses Section Is 9,634px Tall on Mobile (Must Collapse Cleanly)**:
   - **Current Problem**: All 9 Art & Craft tracks (`Early Foundation` through `Applied Design Diploma (DADP)`) stack vertically as 9 huge full-height cards (`~9,634px` section height = ~12 mobile screens of repetitive scrolling!).
   - **Required Fix (`CourseTracksShowcase.jsx`)**:
     - Switch Mobile (`< 1024px`) to **Expandable Track Accordion Cards** (only Track #0 open by default; tapping any track row expands its level pills + syllabus card and smoothly collapses/toggles):
       - **Collapsed Row (`~76px–88px` tall)**: Crisp `64x64` (`h-16 w-16 rounded-xl`) course thumbnail on left + Stage/Stream micro-label + Track Title + `"X levels"` pill + chevron icon on right.
       - **Expanded Body**: Interactive horizontal clickable Level Pills (`Beginner-I`, `Beginner-II`...) -> Selected Level Syllabus Panel -> Full-width **`Apply for {Level}`** button.
     - Target mobile `#courses` height: **~1,100px–1,400px max** (an **85% height reduction**!) so parents can scan all offered tracks in seconds.

2. **Hero Mobile Hierarchy & Uneven Side-by-Side CTAs (`SiteLanding.jsx`)**:
   - **Current Problem**:
     - On mobile (`< 640px`), the trust badge wraps across multiple cramped lines, the banner image sits *above* all CTA buttons (pushing `"Admission Open"` down near the bottom), and `"Explore Courses"` (1 line) sits next to `"WhatsApp Inquiry"` (**wrapped onto 2 lines**) inside an uneven flex row.
   - **Required Fix**:
     - Tighten top hero spacing on mobile (`pt-5 pb-8 sm:py-10`).
     - Keep the association pill concise (`text-[11px] leading-snug rounded-2xl sm:rounded-full px-3 py-2`) so multi-line locations never look squeezed inside a tall capsule.
     - Show **Headline (`h1`) -> Concise Tagline -> Primary Action Buttons** *before* the compact mobile preview card (or keep the mobile image compact at `aspect-[16/9]` / `h-44` cleanly below the action cluster) so parents see the School Name + `Admission Open` CTA immediately on first glance!
     - Fix the secondary action row on mobile: wrap `"Explore Courses"` and `"WhatsApp"` inside a matched **`grid grid-cols-2 gap-2.5`** with **`whitespace-nowrap`** and concise label `"WhatsApp"` on `< 640px` (`<span className="sm:hidden">WhatsApp</span><span className="hidden sm:inline">WhatsApp Inquiry</span>`) so both buttons are identical single-line height (`min-h-[48px]`).

3. **Mobile Header Wrapping & Missing Header CTA (`SiteChrome.jsx`)**:
   - **Current Problem**:
     - At `375px`, `Ankan Neer Art School` wraps awkwardly onto 2 lines above `CFAC Associated`, while `Admission Open` inside the header has `hidden sm:inline-flex` (completely hidden on phones) and the CFAC crest (`/logo.png`) disappears on mobile top bar (`hidden lg:flex`).
   - **Required Fix**:
     - Make mobile top header (`h-16`) clean and intentional:
       - Left: School crest (`36x36` rounded-lg) + **single-line truncated School Name** (`truncate max-w-[145px] xs:max-w-[180px]`) + tiny crisp inline sub-row `[miniature CFAC /logo.png 14x14] CFAC Associated`.
       - Right: Compact mobile **`Apply`** / **`Admission`** pill (`inline-flex sm:hidden min-h-[38px] px-3 text-xs font-bold rounded-full`) + **`44x44` Hamburger Drawer button** (expanding cleanly to `Admission Open` pill on `sm+`).

4. **Principal's Desk Mobile Alignment & Tower Spacing (`SiteLanding.jsx`)**:
   - **Current Problem**: On mobile, the `w-48 aspect-[4/5]` portrait and Name are **centered**, then switch abruptly to a **left-aligned** blockquote and bio below — creating visual misalignment and excessive vertical scroll when only a monogram fallback is present.
   - **Required Fix**:
     - **On Mobile (`< lg`)**: Render a cohesive **left-aligned Editorial Author Row**: `[Compact 80x96 portrait / monogram badge]` + `[Principal Name + "Principal • School Name" left-aligned right next to it]`, followed directly by the left-bordered quote (`border-l-2 site-primary-border pl-4 text-xl`) and bio. Keep the large `aspect-[4/5]` arched showcase intact for **Desktop (`lg+`)**!

5. **Facilities Showcase ("Powered by CFAC") Mobile Rhythm (`FacilitiesShowcase.jsx`)**:
   - **Current Problem**:
     - On mobile, the dark `180px` Google Play badge floats left-aligned above a `w-full` (`320px`) `"Launch Web Student Portal"` button (`flex-wrap`), looking unaligned.
     - Each of the 6 Facility Bento cards has a large `h-36` centered grey/cream box above left-aligned text (`~2,000px` tall on mobile!), and card mockups mix `mx-auto` centered elements with left-aligned titles/icons.
     - The bottom `Powered by CFAC` footer strip uses `rounded-full` around 3 lines of wrapping text (`max-w-2xl rounded-full px-5 py-2.5`), creating an awkward puffy pill on `375px`.
   - **Required Fix**:
     - Top App Spotlight CTAs on mobile: Wrap the Play Store button in a crisp dark `#0F172A` / Google Play styled pill link (`w-full sm:w-auto justify-center flex items-center`) OR align `[Play Store Badge]` and `[Web Student Portal]` evenly centered (`flex-col items-stretch sm:flex-row sm:items-center`) with matching visual weight!
     - On mobile (`< md`): Trim Bento card artwork preview height from `h-36` to `h-24` (`py-3 px-4`), left-align the preview containers (`mx-0`) on mobile so card visual + icon + heading + copy share **one crisp left reading edge**, and tighten padding (`p-4 sm:p-5`).
     - Change bottom CFAC ecosystem strip from `rounded-full` to **`rounded-2xl sm:rounded-full text-left sm:text-center`** so wrapped copy fits cleanly inside a structured architectural pill on phones.

6. **Hall of Fame Gallery Mobile Grid (`SiteMotion.jsx`)**:
   - **Current Problem**: `grid-cols-1` stacks 8 huge gallery cards one-by-one vertically (~8 screen-heights to scroll past).
   - **Required Fix**:
     - Use **`grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4`** so phones show crisp **2-column matted art frames** (`p-2 sm:p-3`), compact badge on mobile (`text-[9px] px-2 py-0.5`), 1-line truncated Artwork Title (`text-sm sm:text-base`), and 1-line compact Student Attribution (`By {student_name}`), cutting mobile gallery height in half while showcasing art beautifully side-by-side!

---

### Priority 2 — Desktop Layout, Text Alignment & Copy Glitches

1. **Desktop Courses Grid Orphan 9th Card & Uneven Card Heights (`CourseTracksShowcase.jsx`)**:
   - **Current Problem**: At `1280px`, `lg:grid-cols-2` with 9 Art & Craft tracks leaves the 9th card (`Applied Design Diploma (DADP)`) stranded alone across half a row with dead empty space beside it! Meanwhile, `DDP I` has no `Syllabus topics` list in DB (`syllabus_catalog`), leaving an uneven empty block beside `ACCDC I`.
   - **Required Fix**:
     - Switch **Desktop (`lg+`)** to a **Master-Detail Interactive Studio Layout (`lg:grid-cols-12`)**:
       - **Left Column (`lg:col-span-4` — Scannable Track Directory)**: Compact sticky vertical list of all assigned tracks (`Early Foundation`, `Beginner`, `Primary`, `Junior`, `Kala Visharad`, `Kala Praveen`, `FAD`, `ACCDC`, `DDP`, `DADP`) showing mini thumbnail, track title, level count badge, and active indicator. Zero orphan rows regardless of whether a school has 2, 5, 9, or 14 tracks!
       - **Right Column (`lg:col-span-8` — Focused Track Stage)**: Rich wide artwork banner (`h-52`–`h-60`), Track Title & Stage, clickable Level Progression Pills (`1st Year → 2nd Year → ...`), Age/Duration/Standard bar, full Syllabus description, Topics pills (plus a clean default focus line like `"Guided practicals & annual assessment readiness"` when `level.topics.length === 0` so no card ever looks bare), and `"Apply for {Level}"` button!
       - Keep the **"Art course admission guidance"** accordion neatly tucked below.

2. **Desktop Admission Banner Button Text Wrapping (`SiteLanding.jsx` line 415)**:
   - **Current Problem**: At `1280px`, `"Admission Open — Start Application"` wraps onto 2 lines inside the rounded-full CTA pill.
   - **Required Fix**: Shorten label to **`Admission Open — Apply Now`** and add **`whitespace-nowrap`** so it always sits cleanly on a single crisp pill line.

3. **Address Punctuation Glitch & Code Line-Break Split (`courseHelpers.js`, `SiteLanding.jsx`, `SiteChrome.jsx`)**:
   - **Current Problem**:
     - DB postal address renders `"Madhya Nayapara , Dharmanagar, North Tripura 799250"` with an extra space before the comma.
     - Mobile footer copyright breaks `AKN-101` mid-token across lines (`AKN-` / `101`).
   - **Required Fix**:
     - Add `formatCleanAddress(str)` in `courseHelpers.js`: `.replace(/\s+,/g, ',').replace(/,\s*,+/g, ', ').replace(/\s{2,}/g, ' ').trim()`. Apply to `fullAddress` / `summary` in `SiteLanding.jsx` and `SiteChrome.jsx`.
     - Add **`whitespace-nowrap`** on `{school.code}` inside footer copyright, top bar, and contact cards.
     - Align mobile footer bottom copyright row **`text-left sm:flex-row sm:items-center`** so it aligns cleanly with the footer columns above instead of jumping to `text-center` only on the last 2 lines!

4. **Uniform Mobile Left Alignment Rule**:
   - Standardize text alignment across mobile (`< 640px`): headings, subtitles, principal details, facility mockups, gallery frames, contact cards, and footer copyright should consistently anchor left (`text-left`), eliminating random left/center alternating jumps while scrolling.

---

### Priority 3 — Interactive Modal & Runtime Glitches (`AdmissionModal.jsx` & DOM)

1. **Modal Subtitle Truncation on `375px` (`AdmissionModal.jsx` line 381)**:
   - **Current Problem**: `"Official Admission • Associated with CFAC (AKN-101)"` truncates to `"Official Admission • Associated with C..."` on mobile, hiding the school code.
   - **Required Fix**: Use concise **`CFAC Associated • Code: {school.code}`** on mobile (`sm:` can add `Official Admission`), with `min-w-0 truncate` keeping the code visible on narrow screens.

2. **Modal Step Persistence & Single-Stream Selection Flash (`AdmissionModal.jsx` lines 131–169)**:
   - **Current Problem**:
     - Reopening the modal after closing (without submitting) from a different `"Admission Open"` button opens on the previous step (`Step 3`) instead of resetting cleanly or resetting errors.
     - When `streams.length === 1`, initial render briefly shows `stream: ''` before `useEffect` populates it, causing a layout jump on mobile Step 1.
   - **Required Fix**:
     - Initialize single-stream selection synchronously on open (or compute `defaultStream = streams.length === 1 ? streams[0] : ''`), and when `open` transitions from `false -> true`:
       - If opened with an explicit `course` prop: pre-select `stream` + `class_grade` and set `step = 1`, `errors = {}`.
       - If closed via backdrop / `X` without receipt: reset `step = 1` and `errors = {}` cleanly on reopen (keeping typed text inputs only if appropriate, or resetting cleanly unless actively continuing, while ensuring `Step 1` always displays selected Stream & Level without flash).

3. **Zero Empty `<img src="">` Elements**:
   - Ensure no component renders an `<img src="">` or unresolvable image URL into the DOM; wrap image renders cleanly in `{imageSrc && <img ... />}`.

---

## 3. EXISTING DATA & LIVE ADMISSION SUBMISSION CONTRACT (DO NOT BREAK)

- **Public Site Payload (`GET https://cfac.in/api/public/site/:slug` via `lib.js`)**:
  - `school`: `{ code, name, slug, city, state, postal_address, institution_type, contact_phone, contact_email, principal_name, streams, courses, active_students, teacher_count }`
  - `website`: `{ primary_color, accent_color, logo_url, hero_banner_url, hero_title, tagline, about_text, principal_photo_url, principal_quote, principal_bio, achievements, gallery_images, social_links, section_toggles, course_details, timings }`
  - `syllabus_catalog`: `{ [rawCourse]: { description, target_age, duration, topics } }`
  - `hall_of_fame`: `[{ id, title, category, image_url, student_name?, class_grade? }]`
  - `recent_events`: `[{ id, title, start_date, venue, description }]`
- **Live Admission Form Submission (`POST https://cfac.in/api/students` via `FormData`)**:
  - Exact keys required: `name`, `email`, `stream`, `class_grade`, `contact_phone`, `father_name`, `mother_name`, `gender`, `dob`, `father_occupation`, `mother_occupation`, `address`, `age_proof_type`, `password`, `school_code` (`school.code`), `enrollment_status` (`'Pending'`), `photo` (`File`), `age_proof` (`File`). Returns `{ reference_no }`.

---

## 4. ROUND 2 VERIFICATION CHECKLIST FOR VERCEL v0

- [ ] **Untouched Guardrails**: Zero edits outside `app/site/[slug]/*` (`lib.js`, `middleware.js`, `package.json`, backend, and portals untouched).
- [ ] **Mobile (`375px`) Height & Ergonomics**: `#courses` uses expandable Accordion Track rows (`< 1,400px` total height instead of `9,634px`), `#gallery` uses a clean `2-column` art grid, Principal's Desk uses compact left-aligned author card, Hero puts CTA buttons promptly with equal `WhatsApp` & `Explore Courses` buttons, and bottom sticky dock never overlaps footer links.
- [ ] **Desktop (`1280px+`) Balance**: `#courses` uses Master-Detail left track directory + right interactive canvas (zero orphan 9th card, consistent card height even when `topics` array is empty), Banner CTA `"Admission Open — Apply Now"` stays single-line.
- [ ] **Text Alignment & Clean Formatting**: Strictly consistent left alignment on mobile cards/sections, `"Madhya Nayapara, Dharmanagar..."` normalized (no ` , `), `AKN-101` wrapped in `whitespace-nowrap`, `Powered by CFAC` strip uses `rounded-2xl` on mobile.
- [ ] **Modal Cleanliness**: Subtitle displays full `school.code` on `375px`, opens cleanly on Step 1 without stream flicker, submits live `FormData` cleanly to `POST https://cfac.in/api/students`.
- [ ] **Terminology & Cleanliness**: Zero `"affiliated"` wording anywhere, zero `#fees` / pricing leaks, zero broken images or console errors.
