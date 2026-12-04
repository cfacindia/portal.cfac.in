# CFAC School Website — UI & UX Redesign Plan (Vercel v0 Brief)

> **Purpose of This Document**
> This is the master frontend UI/UX specification for redesigning the public institutional website hosted at `/site/[slug]` (served on wildcard subdomains `<slug>.cfac.in`).
> You are redesigning **only the public school landing page UI & UX** inside this existing Next.js project.

---

## 0. STRICT GUARDRAILS FOR VERCEL v0 (READ FIRST)

> [!CAUTION]
> **DO NOT TOUCH THE BACKEND, DATABASE, AUTH, ROUTING, OR ERP PORTALS.**
> Every single data-fetching route, ERP form submission endpoint, wildcard subdomain router, and admin/school portal is already live in production (`https://cfac.in/api`). Breaking or replacing them with mock data will break the live system.

### Strictly DO NOT Modify / Delete / Replace
- **DO NOT touch any backend or server files**: `app.js`, `app-new.js`, `app-backup.js`, `backend-app.js`, `backend-app.pre-session-engine.js`, `course_progressions_backup.json`, `switch-env.js`, or any Express endpoints.
- **DO NOT create mock APIs or change live API URLs**: Keep calling `https://cfac.in/api/...` (via `process.env.NEXT_PUBLIC_CFAC_API || 'https://cfac.in/api'`).
- **DO NOT modify routing, middleware, or config files**: `middleware.js`, `next.config.js`, `next.config.mjs`, `package.json`, `postcss.config.mjs`, `jsconfig.json`, `tsconfig.json`, `firebase.js`, `capacitor.config.ts`, `.env.local`.
- **DO NOT modify any ERP/Admin/Portal routes**: `app/portal/*`, `app/dashboard/*`, `app/school-portal/*`, `app/examiner/*`, `app/api/*`, `app/data-deletion/*`.
- **DO NOT modify SSR data-fetching & redirect logic in `app/site/[slug]/lib.js`** (keep `fetchSchoolSiteOrRedirect`, `getSiteBasePath`, `resolveMediaUrl`, `buildPolicyContact` intact).
- **DO NOT break compliance sub-routes**: Keep `app/site/[slug]/terms/page.jsx`, `app/site/[slug]/privacy/page.jsx`, and `app/site/[slug]/refunds/page.jsx` working seamlessly via `PolicyPageShell` in `SiteChrome.jsx`.
- **DO NOT delete existing assets** in `public/` (`logo.png`, `logo2.png`, `course-images/*`, etc.).
- **DO NOT install heavy new packages** unless strictly necessary. `next@16.1.6`, `react@19.2.3`, `tailwindcss@4`, `framer-motion@^12.38.0`, and `lucide-react@^1.37.0` are already installed.

### ONLY Work Within This Scope
- `app/site/[slug]/layout.jsx` (fonts & light editorial CSS keyframes/utilities)
- `app/site/[slug]/page.jsx` (metadata + rendering `SiteLanding` — normalize any `"Affiliated"` metadata text to `"Associated"`)
- `app/site/[slug]/SiteChrome.jsx` (top light announcement strip, sticky co-branded navbar, custom light footer, light `SiteNotFound` & `PolicyPageShell`)
- `app/site/[slug]/SiteLanding.jsx` (main single-page institutional website sections)
- `app/site/[slug]/SiteMotion.jsx` (client motion wrappers, mobile drawer + light bottom bar, exhibition gallery + lightbox, animated reveals)
- `app/site/[slug]/courseHelpers.js` (keep `resolveCourseConceptImage` working with `public/course-images/*`, and add progression-chart grouping helpers)
- **New modular UI components inside `app/site/[slug]/`** (recommended clean split):
  - `app/site/[slug]/CourseTracksShowcase.jsx` — merged progression-chart course section
  - `app/site/[slug]/FacilitiesShowcase.jsx` — **"Powered by CFAC"** student & parent facilities + My CFAC Play Store spotlight
  - `app/site/[slug]/AdmissionModal.jsx` — custom multi-step branded student admission form modal wired to `POST https://cfac.in/api/students`
- **Clean SVG / custom facility visuals** (inline React SVGs or clean images placed under `public/facility-images/` — e.g. crisp Play Store badge SVG and custom app/facility showcase illustrations).

---

## 1. DESIGN DIRECTION & ATMOSPHERE ("INSTITUTIONAL, NOT A BUSINESS SITE")

### Visual Philosophy — Crucial Instruction
This is **NOT** a corporate startup, B2B SaaS product, tech agency, or dark-mode portfolio.
This is an **official educational & cultural training institution** (Visual Arts, Classical Dance, Vocal & Instrumental Music, Drama, Craft, Yoga) operating in formal association with **Contemporary Foundation for Art and Craft (CFAC)**.

Parents, school principals, and students of all ages visit this website to judge **credibility, warmth, heritage, creative standards, and child-friendly professionalism**.

- **Warm, Sunlit, Institutional Personality**: Think refined conservatory / modern heritage fine-arts academy — crisp bright surfaces, balanced breathing room, subtle cultural warmth, dignified serif headlines (`Playfair Display`), highly legible humanist body UI (`Plus Jakarta Sans`), museum-matted artwork framing, and calm hover elevation.
- **Strictly Light Mode Only (NO DARK LOOK)**:
  - **NEVER** use dark `bg-slate-950`, `bg-gray-900`, or near-black gradients for the top bar, hero section, feature cards, or footer.
  - Surface palette: Crisp White (`#FFFFFF`), Warm Ivory Paper (`#FAF8F5`), Soft Sky-Mist (`#F3F7FC`), Warm Sand Borders (`rgba(15, 23, 42, 0.08)`).
  - Ink palette: Deep Slate Ink (`#0F172A`) for headings, Warm Slate (`#334155`) for body text, Muted Slate (`#64748B`) for labels.
  - Accent harmony: Blend the school's dynamic `website.primary_color` / `website.accent_color` seamlessly alongside **CFAC's brand colors** derived from its official crest: Deep Cerulean Blue (`#015889`) and Warm Marigold Amber (`#F59E0B`).
- **Both PC (`1024px–1440px+`) & Mobile (`360px–430px`) First-Class Polish**: Zero horizontal overflow, zero bottom-clipped hero cards above the fold on `1366x768` laptops, clean stacking grids, `44px+` mobile tap targets.

---

## 2. MANDATORY COPY, BRANDING & CONTENT RULES

1. **Terminology Rule — NEVER Use "Affiliate / Affiliated / Affiliation"**:
   - Always use **`Associate`**, **`Associated`**, **`Association`** (e.g., `"CFAC Associated Institution"`, `"Associated with CFAC"`, `"CFAC Associate Code: AKN-101"`).
   - **Important**: Even if strings returned from the live backend (`website.tagline`, `website.about_text`) currently contain `"Affiliated"` or `"affiliated with"`, sanitize them at render time in a small helper (e.g. `.replace(/\baffiliat(ed|ion|e)\b/gi, ...)`) so `"Affiliated"` never renders anywhere on screen!
2. **Prominent Yet Harmonious CFAC Branding**:
   - Since CFAC provides this website and digital platform to associated schools, CFAC's brand must stand prominently alongside the institution's brand without overpowering the school:
     - **Verified Static Logos in `public/`**:
       - `/logo.png` — Square CFAC crest emblem (blue & amber sun-book emblem). Ideal for Navbar co-brand seal and hero badge.
       - `/logo2.png` — Horizontal full CFAC lockup (`"CONTEMPORARY FOUNDATION FOR ART AND CRAFT"`). Ideal for **"Powered by CFAC"** Facilities spotlight header and Custom Light Footer card.
     - Place CFAC co-branding naturally in:
       1. Top institutional trust ribbon (`[CFAC /logo.png] CFAC Associated Institution • {school.code}`)
       2. Sticky Navbar right beside the school crest/title (`School Logo + Name | CFAC Crest • Associated`)
       3. Hero verification badge pill
       4. Section 4 (`#facilities`): **"Powered by CFAC"** ecosystem banner with `/logo2.png`
       5. Custom Light Footer: Dedicated **Powered by CFAC** architectural co-branding block with `/logo2.png`.
3. **Remove ALL Fee Information**:
   - **DO NOT** render `#fees` section, `Fee Policy` navbar link, `fee_highlights`, `fee_summary`, tuition tables, or rupee/pricing numbers anywhere on the public school page.
   - *(Note: Mentioning "Pay School Fees Online & Instant Digital Receipts" strictly as a mobile app convenience inside Section 4's Student Facilities showcase—without displaying any prices or fee policy schedules—is required and appropriate.)*

---

## 3. EXISTING BACKEND DATA CONTRACT & ASSET MAP (READ-ONLY REFERENCE)

The Server Component (`app/site/[slug]/page.jsx`) fetches live JSON from `GET https://cfac.in/api/public/site/:slug` via `fetchSchoolSiteOrRedirect(slug)` and passes `data` into `<SiteLanding data={data} basePath={basePath} />`.

### `data` Payload Shape (Do Not Alter Backend Contract)
- `data.school`:
  - `code` (string, e.g. `"AKN-101"`)
  - `name` (string, e.g. `"Ankan Neer Art School"`)
  - `slug` (string)
  - `city`, `state`, `postal_address`, `institution_type`
  - `contact_phone`, `contact_email`, `principal_name`
  - `streams` (`string[]`, assigned broad streams)
  - `courses` (`string[]`, **ONLY courses assigned to this school**, e.g. `["Art & Craft - Beginner-I", "Art & Craft - Beginner-II", "Art & Craft - Primary I", ..., "Art & Craft - 7th Year", "Art & Craft - FAD I", ...]`)
  - `active_students` (`number`)
  - `teacher_count` (`number`)
- `data.website`:
  - `theme_preset`, `primary_color`, `accent_color`
  - `logo_url`, `hero_banner_url` (always run external/API paths through `resolveMediaUrl(...)` from `./lib`)
  - `hero_title`, `tagline`, `about_text`
  - `principal_photo_url`, `principal_quote`, `principal_bio`
  - `achievements`: `[{ title, year, description }]`
  - `gallery_images`: `[{ url, caption }]`
  - `social_links`: `{ facebook, instagram, youtube, whatsapp }`
  - `section_toggles`: `{ show_principal, show_courses, show_achievements, show_hall_of_fame, show_gallery, show_student_portal, show_facilities }`
  - `course_details`: `{ [rawCourseName]: { summary, custom_image } }`
- `data.syllabus_catalog`:
  - `{ [rawCourseName]: { description, target_age, duration, topics: string[] } }`
- `data.hall_of_fame`:
  - `[{ id, title, category, image_url, student_name?, class_grade? }]` *(Always render `student_name` & `class_grade` gracefully when provided without breaking if empty on older cached responses.)*
- `data.recent_events`:
  - `[{ id, title, start_date, venue, description }]`
- `data.progression_rules` *(optional if provided)*: `{ stream_name, current_course, next_course, is_graduation, sort_order }[]`

### Existing Verified Images in `public/course-images/` (Reuse Directly)
Every assigned course resolves cleanly via `courseHelpers.js` (`resolveCourseConceptImage`):
- `art-foundation.jpg`, `art-fine-painting.jpg`, `art-design-craft.jpg`
- `kathak.jpg`, `bharatnatyam.jpg`, `odissi-kuchipudi.jpg`, `rabindra-nritya.jpg`, `contemporary-dance.svg`, `urban-hiphop.svg`, `bollywood-freestyle.svg`
- `classical-vocal.jpg`, `sugam-folk-vocal.jpg`
- `guitar.jpg`, `keyboard-piano.jpg`, `harmonium.jpg`, `tabla-dholak.svg`, `drums.svg`
- `drama-acting.svg`, `stagecraft-direction.svg`, `yoga-wellness.svg`, `elocution-recitation.svg`

---

## 4. SINGLE-PAGE NAVIGATION BAR SPECIFICATION (`SiteChrome.jsx`)

Replace the current dark `#020617` header/topbar completely.

### 1. Top Institutional Strip (`>= 768px`, Soft Light Tint)
- Background: `bg-[#F4F7FB] border-b border-slate-200/80 text-slate-700 text-xs`
- Left: Phone link (`tel:`) + Email link (`mailto:`)
- Right: Pill badge containing miniature `/logo.png` crest + `"CFAC Associated Institution • Code: {school.code}"`

### 2. Sticky Main Navbar (`bg-white/95 backdrop-blur-md border-b border-slate-200/80 h-18`)
Keep center navigation tight at **5 crisp links** so links never wrap at `1024px–1280px` alongside the co-branded logo:

| Order | Item | Target / Action | Visibility Rule |
| :--- | :--- | :--- | :--- |
| **Brand Left** | School Logo (`44x44` white crest frame) + School Name + `1px` vertical divider + **CFAC Crest (`/logo.png`) + `"Associated"` micro-tag** | Scroll `#top` / `basePath || '/'` | Always |
| **Link 1** | **About** | Smooth scroll `#about` *(leads directly into Principal's Desk & Achievements)* | Always |
| **Link 2** | **Courses** | Smooth scroll `#courses` | Only when `show_courses !== false && courses.length > 0` |
| **Link 3** | **Facilities** | Smooth scroll `#facilities` | Only when `show_facilities !== false` *(default visible)* |
| **Link 4** | **Gallery** | Smooth scroll `#gallery` | Only when `(show_hall_of_fame !== false && hall_of_fame.length > 0) || (show_gallery !== false && gallery_images.length > 0)` |
| **Link 5** | **Contact** | Smooth scroll `#contact` | Always |
| **Action 1** | **Student Login** *(outlined secondary pill)* | Opens `https://portal.cfac.in/portal` (or `/portal`) | When `show_student_portal !== false` |
| **Action 2** | **Admission Open** *(primary institutional pill + subtle live open indicator)* | **Opens `AdmissionModal` right on the landing page** | Always |

> **Forbidden in Navbar**: Do NOT render `Fee Policy`, `Pricing`, or `Plans` anywhere in desktop or mobile navbars.

### 3. Mobile Navigation (`< 1024px`)
- **Top Mobile Bar (`h-16`)**:
  - Left: School Logo + single-line truncated School Name + subtle `"CFAC Associated"` sub-caption.
  - Right: Compact `"Admission Open"` button + Hamburger Drawer button (`min-w-[44px] min-h-[44px]`).
- **Slide-Down Light Drawer**:
  - Header showing dual School + CFAC badge.
  - `48px`-tall clean rows for active sections (`About & Principal`, `Courses`, `Student Facilities`, `Hall of Fame`, `Contact`), plus `My CFAC Student App` quick card and `Student Login` link.
  - Full-width **`Admission Open — Apply Now`** CTA + Call / WhatsApp action buttons.
- **Sticky Mobile Bottom Dock (`md:hidden fixed bottom-0 bg-white/95 backdrop-blur border-t border-slate-200`)**:
  - 3 balanced thumb buttons: `Call / WhatsApp`, `Student Login`, and primary **`Admission Open`** modal trigger.

---

## 5. SINGLE-PAGE SECTION ARCHITECTURE (TOP TO BOTTOM)

Build the landing page as **7 thoughtful, airy institutional sections**:

### Section 1: Bright Editorial Hero (`#top`)
- **Surface**: Sunlit warm white-to-ivory background (`#FFFFFF` to `#FAF8F5`) with subtle soft watercolor-style ambient accents in the school's theme hue (zero dark overlay, zero heavy purple/black blocks).
- **2-Column Layout (`lg:grid-cols-12`, comfortable vertical padding so everything fits cleanly above the fold on `1366x768` laptops without clipping)**:
  - **Left Column (`lg:col-span-7`)**:
    - **Association Badge**: Soft frosted pill with `/logo.png` icon + `"{resolvedInstitutionType} • CFAC Associated ({school.code}) • {city, state}"`.
    - **Headline (`Playfair Display`)**: `{website.hero_title || school.name}` (`text-3xl sm:text-4xl lg:text-[3.1rem] font-bold text-slate-900 leading-[1.12]`).
    - **Tagline (`Plus Jakarta Sans`, `text-slate-600`)**: Sanitized `"Associated"` copy highlighting streams & city.
    - **CTA Cluster**:
      1. **`Admission Open — Apply Online`** (Primary CTA — opens `AdmissionModal`)
      2. **`Explore Courses`** (Secondary outlined pill -> `#courses`)
      3. **`WhatsApp Inquiry`** (Soft green-tinted pill when `contact_phone` exists)
    - **Institutional Trust Strip (Clean Elevated White Cards, `overflow-visible`)**:
      - `Associate Code`: `{school.code}`
      - `Structured Tracks`: `{trackCount} Programs` (or `{courses.length} Levels`)
      - `Student Community`: `{active_students}+ Learners` *(fallback to `"Mentored Batches"` if `< 10`)*
      - `Student App`: `My CFAC App Ready`
  - **Right Column (`lg:col-span-5`)**:
    - **Framed Campus / Atelier Hero Image Card**: Uses `resolveMediaUrl(website.hero_banner_url)` when uploaded; when blank, **automatically selects the high-res image matching the school's primary stream** from `/course-images/` (e.g., `/course-images/art-fine-painting.jpg` or `/course-images/kathak.jpg`) inside a sunlit museum-style rounded frame with subtle floating badge (`"Admissions Open 2026–27"` + small CFAC crest seal).

### Section 2: About Institution & Principal's Desk & Achievements (`#about`, `#principal`, `#achievements`)
- **2A — About Institution (`#about`, Clean White Surface)**:
  - Left column: Clean institutional narrative (`about_text` sanitized to `"associated"`) + assigned Stream pills (strictly `school.streams`).
  - Right column: **4 Institutional Commitments** (crisp light bordered cards):
    1. *Official CFAC Associated Curriculum*
    2. *Structured Practical & Theory Training*
    3. *Annual CFAC Exams & Certification*
    4. *My CFAC Parent & Student Digital Access* *(Note: no fee ledger marketing here)*
- **2B — Principal's Desk (`#principal`, toggleable via `show_principal !== false`, Warm Cream `#FAF8F5`)**:
  - Dignified editorial card featuring arched/rounded Principal Portrait (`resolveMediaUrl(principal_photo_url)` with warm monogram placeholder if absent), prominent serif pull-quote (`principal_quote`), Principal Name & Designation, and bio (`principal_bio`).
- **2C — Institutional Achievements (`#achievements`, toggleable via `show_achievements !== false`, only rendered if `achievements.length > 0`)**:
  - 3-column light milestone cards displaying award emblem, year pill, achievement title, and summary.

### Section 3: Merged Progression-Chart Courses (`#courses` — Assigned Only, Compact Design)
> **Critical Requirement**: Do NOT list 24+ individual course cards vertically. Follow CFAC's progression chart to **merge courses into track stacks**, showing **ONLY courses present in `school.courses`**.

1. **Course Stacking / Merging Logic (`courseHelpers.js`)**:
   - Parse each `rawCourse` in `school.courses` into `(stream, levelName)`.
   - Group assigned levels per stream into logical **Progression Tracks** ordered by CFAC progression rules (`Kg Ii → Std-5`, `Beginner-I → Beginner-II → Primary I → Primary II → Primary III`, `1st Year → 2nd Year → ... → 7th Year`, `FAD I → FAD II → FAD III → FAD IV`, `ACCDC I → ACCDC II`, `DADP I → IV`, `DDP I → II`; plus `Foundation / Primary` & `Diploma Years` for Dance, Vocal Music, Instrumental Music, Drama, Yoga, Elocution).
   - **Rule of Strict Assignment**: Never invent or display an unassigned level! If a school only teaches `Beginner-I`, `Primary I`, `1st Year`, and `2nd Year`, only those exact 4 levels appear inside their respective track cards. Hide any track with zero assigned levels.
2. **UI Layout (`CourseTracksShowcase.jsx`)**:
   - **Stream Filter Tabs**: Display filter tabs (`All Streams`, `Art & Craft`, `Dance`, etc.) **only if the school has 2+ streams** (skip redundant single-tab bar if school offers only 1 stream).
   - **Merged Track Card Grid (`grid-cols-1 lg:grid-cols-2`, yielding 2–5 rich cards instead of 24+)**:
     - Each Track Card displays:
       - Top/Left representative visual artwork from `/course-images/` (plus `object-cover` clean crop, zero broken URLs)
       - Track Title (e.g. `Early Foundation Track`, `Preparatory Art Track`, `7-Year Senior Diploma Track`, `Fine Arts Diploma (FAD)`, `Craft & Design Certificate (ACCDC)`) + Assigned Levels Count pill
       - **Interactive Progression Pill Chain**: Compact horizontal clickable pills connected cleanly by tiny `→` chevrons (`[Beginner-I] → [Beginner-II] → [Primary I] ...`). Clicking any pill immediately updates the card's **Active Level Syllabus Preview** panel!
       - **Active Level Syllabus Preview (inline inside card)**: Shows chosen level's `description`, `target_age`, `duration`, up to 4 syllabus `topics` tags from `syllabus_catalog` (plus `course_details` overrides if present), and a quick **`Apply for {Level}`** button that launches `AdmissionModal` with that Stream & Level pre-selected!

### Section 4: Student & Parent Facilities — **"Powered by CFAC"** (`#facilities`)
This showcase explains every student & parent digital advantage of joining a CFAC Associated school:

1. **Top Co-Branded App Spotlight Card**:
   - Eyebrow: **`POWERED BY CFAC DIGITAL ECOSYSTEM`** paired cleanly with **`/logo2.png`** horizontal CFAC wordmark.
   - Headline: *"Modern Facilities Every Student Enjoys at {school.name}"*
   - Explanation: Enrolled students receive verified access to the **My CFAC Student & Parent Companion App** on Android & Web—uniting structured traditional training with effortless parent transparency.
   - **Action Row**:
     - Crisp Google Play Badge (`public/facility-images/google-play-badge.svg` — official Play prism icon + *"GET IT ON Google Play"*) linking to `https://play.google.com/store/apps/details?id=in.cfac.portal` (`target="_blank"`).
     - Secondary pill: **`Launch Web Student Portal`** -> `/portal`.
   - **Right Visual**: Clean bright custom illustration/mockup (`public/facility-images/my-cfac-app-showcase.png` or layered clean editorial mobile UI showcase card) illustrating Student Profile, Weekly Lesson Plan card, Hall of Fame preview, and Digital Admit Card.
2. **6 Visual Student Facility Cards (`grid-cols-1 md:grid-cols-2 lg:grid-cols-3`, bright elevated cards with custom illustrations/rich visual headers)**:
   1. **Weekly Lesson Plans & Guided Syllabus** — Follow weekly class topics, practice milestones, and structured course progress cleanly from home.
   2. **Online School Fee Payment & Instant Receipts** — Convenient one-tap UPI/card payments for parents inside My CFAC with instant downloadable verified receipts *(highlight convenience only—never show school fee tables or currency rates here)*.
   3. **Hall of Fame Student Art Gallery** — Curated showcase spotlighting outstanding student artworks across the school's website and national CFAC Hall of Fame.
   4. **Digital Student ID, Admit Cards & Live Results** — Instant downloadable ID cards, exam admit cards, marksheets, and annual CFAC diplomas.
   5. **National Art Olympiad, Events & Notices** — Seamless access to national competitions, exhibitions, holidays, and real-time notice board alerts.
   6. **12+ Indian Languages & Push Updates** — Accessible in Bengali, Hindi, English, Assamese, Tamil, Telugu, Marathi, and more so every parent stays informed.
3. **Co-Branded Bottom Trust Strip**: Centered subtle pill showing `/logo.png` + `"Student Portal, Syllabus & Digital Services Powered by Contemporary Foundation for Art and Craft (CFAC)"`.

### Section 5: Auto-Synced Hall of Fame & Gallery (`#gallery`, Warm Museum Cream `#FAF8F5`)
- Display filter pills (`All Showcase`, `Hall of Fame`, `Campus Gallery`) only when both `hall_of_fame` and manual `gallery_images` exist.
- **Museum Frame Card for Every Hall of Fame Item**:
  - White outer matte (`bg-white p-3 rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-md transition`).
  - `aspect-[4/3]` artwork preview with gentle hover zoom + subtle `"Hall of Fame"` ribbon pill + category badge.
  - Below artwork:
    - **Artwork Title**: bold serif/sans (`item.title || 'Featured Student Artwork'`)
    - **Student Attribution Row**: Subtle avatar badge + **`By {item.student_name}`** (when available) + **`{item.class_grade}`** level pill (gracefully omit if absent on older payloads; never show blank `"By "`!).
- **Exhibition Lightbox Modal**:
  - Bright white/frosted backdrop modal showing large framed artwork, full Title, Student Name, Class Level, Category badge, Previous/Next keyboard & click controls, and Close button.

### Section 6: Admission Open Banner & Custom Multi-Step Admission Modal (`#admissions`)
> **Critical Requirement**: Clicking ANY `"Admission Open"` / `"Apply Online"` button opens a **custom, beautiful, school-branded form right on this page**—NOT a redirect to the plain legacy `/apply/[school_code]` page.

1. **Mid-Page Admission Callout Section (`#admissions`)**:
   - Warm daylight invitation banner (`bg-gradient-to-r from-[#EFF6FF] via-white to-[#FFFBEB] border border-slate-200 rounded-3xl`).
   - Eyebrow: `ADMISSIONS OPEN • CURRENT ACADEMIC SESSION`
   - Title: *"Apply Online for Admission at {school.name}"*
   - Quick Highlights: Assigned CFAC Courses • Personal Faculty Guidance • Instant My CFAC App Access
   - Large Prominent CTA Button: **`Admission Open — Start Application`** -> opens `AdmissionModal`.
2. **Custom Branded Multi-Step Modal (`AdmissionModal.jsx`)**:
   - **Header**: School Crest + `{school.name}` + vertical rule + `/logo.png` `"Official Admission • Associated with CFAC ({school.code})"` + 3-Step Visual Progress Bar (`1. Program & Student` -> `2. Family & Address` -> `3. Documents & Submit`).
   - **Step 1 — Program & Student Profile**:
     - Interactive visual **Stream pills** + **Assigned Level dropdown/pills** filtered strictly from `school.courses` (auto-selected if opened from a specific Course Track pill!).
     - Student Full Name, Gender segmented pills (`Male / Female / Other`), Date of Birth, Mobile/WhatsApp Number, Email ID, and Portal Login Password field (with eye toggle).
   - **Step 2 — Parent / Guardian & Residential Details**:
     - Father's Name & Occupation, Mother's Name & Occupation, Complete Residential Address.
   - **Step 3 — Documents Preview & Review**:
     - Clean Passport Photo upload dropzone with circular live preview + Age Proof type pills (`Birth Certificate`, `Aadhaar Card`, `School ID / Marksheet`) + Age Proof file preview.
     - Concise Review Summary (Selected Course, School Name, Applicant Name).
   - **Live Submission Contract (Exact Match to Existing Untouched Backend)**:
     - Sends `POST` with `multipart/form-data` (`FormData`) to `${API_BASE}/students` (`https://cfac.in/api/students`).
     - Required `FormData` keys:
       `name`, `email`, `stream`, `class_grade`, `contact_phone`, `father_name`, `mother_name`, `gender`, `dob`, `father_occupation`, `mother_occupation`, `address`, `age_proof_type`, `password`, `school_code` (`school.code`), `enrollment_status` (`'Pending'`), `photo` (`File`), `age_proof` (`File`).
     - **Success Receipt View**: Celebratory confirmation card showing assigned Application Reference Number (`resData.reference_no`), applied Stream & Level, `"Pending School Approval"` status pill, `"Print Summary"` action, and `"Go to Student Portal"` link.

### Section 7: Contact Desk & Custom Light Footer (`#contact`)
- **Contact Desk**:
  - 2-column light grid:
    - Left: Direct Desk Cards — Campus Address (+ Google Maps link if postal/city exists), Phone (`tel:`), Email (`mailto:`), WhatsApp instant chat button (`https://wa.me/...`).
    - Right: Bright **"Visit or Enquire"** campus summary card showing institution code, social links (when present), and secondary `"Open Admission Form"` button.
- **Custom Light Architectural Footer (`SiteFooter` in `SiteChrome.jsx`, Replacing `bg-slate-950`)**:
  - Background: Light crisp mist `bg-[#F7F9FC] border-t border-slate-200 text-slate-700`.
  - **4-Column Layout**:
    1. **Institution**: School crest + Name + `"Associated Institution • {school.code}"` + short summary + Social icon pills.
    2. **Navigation**: `About`, `Principal's Desk`, `Courses`, `Student Facilities`, `Hall of Fame`, `Contact`, `Admission Open` (opens modal).
    3. **Student & Parent Ecosystem**: `Student Portal Login` (`/portal`), Play Store download badge (`My CFAC App`), Helpdesk contact info.
    4. **Powered by CFAC Card**: Elevated white bordered card featuring **`/logo2.png`**, `"Curriculum, Certification & Digital Student Ecosystem Powered by Contemporary Foundation for Art and Craft (CFAC)"`, and `Visit CFAC.in` link.
  - **Bottom Compliance Strip**:
    - `{school.name} • CFAC Associate ID: {school.code}`
    - Clean Razorpay compliance links: `Terms` (`/terms`), `Privacy` (`/privacy`), `Refund Policy` (`/refunds`).

---

## 6. VERIFICATION CHECKLIST FOR VERCEL v0 BEFORE FINISHING

Before concluding UI/UX edits, verify every item below:
- [ ] **Zero Backend / Config Changes**: `app.js`, `middleware.js`, `lib.js`, `package.json`, `next.config.*`, `/portal/*`, `/dashboard/*`, and `/school-portal/*` remain 100% untouched.
- [ ] **Light Institutional Look**: Zero dark `bg-slate-950` bars, zero dark hero overlays, zero dark footers; bright, refined arts-institution warmth throughout.
- [ ] **Zero "Affiliate" Wording**: Search all edited components for `affiliat` -> must yield 0 matches; `"Associated"` used everywhere (including runtime fallback normalizer on API tagline/about text).
- [ ] **Zero Public Fee Info**: No `#fees`, no `Fee Policy` nav item, no fee tables, no tuition amounts anywhere on the public school page.
- [ ] **Assigned Courses Stacked by Progression Chart**: `CourseTracksShowcase` merges levels into progression tracks and renders **only** courses in `school.courses`.
- [ ] **Facilities Showcase Complete**: Includes `My CFAC` Google Play Store badge + Play prism logo, Weekly Lesson Plans, Online Fee Payments, Hall of Fame, Admit Cards/ID/Results, Notices/Events, 12+ Languages, all framed under **"Powered by CFAC"** (`/logo2.png`).
- [ ] **Hall of Fame Attribution**: Gallery cards & lightbox clearly display artwork title, category, and student name/class (when returned by API).
- [ ] **Custom Admission Modal Works Live**: All `"Admission Open"` CTAs open `AdmissionModal` with school-scoped streams/levels and post real `FormData` cleanly to `POST https://cfac.in/api/students`.
- [ ] **Responsive Check**: Clean layout at `375px` mobile (with bottom sticky dock) and `1280px–1440px` desktop (zero hero clipping, zero horizontal scroll).
