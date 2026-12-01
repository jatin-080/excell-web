# EXCELL — Project Rules & Roadmap

> Platform: excell.in | Indian Technical Education Resource Platform

---

## 1. Brand & Legal Rules

- **Brand-neutral**: The platform must NOT mention any specific university, institution, degree name (e.g., B.E., B.Tech, M.Tech), or affiliated body in any marketing copy, UI text, or public-facing content.
- **Original content only**: All PYQs, notes, and study material published must be original or sufficiently modified to avoid copyright issues. Do NOT reproduce verbatim exam papers.
- **No fake social proof**: No fake student counts, download counters, or testimonials. Use only verifiable metrics once available.
- **Privacy-first**: Collect only the minimum data required. Indian IT Act and DPDP Act compliance is required from Phase 2 onward.

---

## 2. UI Design Direction

### Philosophy
Clean, restrained, utility-first academic interface. Inspired by calm productivity tools, not dashboards.

### Rules
- **Color palette**: Calm, low-saturation. Prefer off-white backgrounds, slate/stone text, and a single muted accent (indigo/slate-blue). No neons, no harsh contrast.
- **Typography**: System-safe or a single Google Font (Inter preferred). Body text ≥ 16px, adequate line-height for reading.
- **Motion**: Subtle only. Hover transitions max 200ms. No auto-playing animations, no scroll-jacking.
- **Mobile-first**: All layouts must work on a 360px viewport. Indian smartphone users are the primary audience.
- **Whitespace**: Generous. Avoid dense card grids. Prefer breathing room.
- **Components**: Functional and clear. No decorative elements that don't serve the user.

### Tailwind / CSS
- Use Tailwind CSS v4 (CSS-first config via `@import "tailwindcss"`).
- Design tokens are defined in `src/app/globals.css` using CSS custom properties.
- Keep component styles in Tailwind utility classes. Avoid inline styles.

---

## 3. Technology Stack

| Layer | Choice |
|-------|--------|
| Framework | Next.js 15+ (App Router, TypeScript) |
| Styling | Tailwind CSS v4 |
| Fonts | Google Fonts (Inter) |
| Database | Supabase (Phase 2+) |
| File Storage | Cloudflare R2 (Phase 2+) |
| Auth | Supabase Auth (Phase 2+) |
| Hosting | Vercel |

---

## 4. Phased Roadmap

### Phase 1 — Electronics & Electrical Engineering (Current)
- [ ] Homepage shell with search bar and stream category cards
- [ ] Subject taxonomy: EE and ECE subjects, organized by year/semester
- [ ] PYQ browser: subject → year → paper → view/download
- [ ] Notes browser: subject → topic → notes
- [ ] Engineering Calculators: basic circuit, unit conversion, formula tools
- [ ] Admin panel: upload PYQs/notes (authenticated, role-based)
- [ ] `.env` and infrastructure groundwork (Supabase + R2)

### Phase 2 — Auth, Database, & Storage
- [ ] Supabase Auth (email/OTP sign-in for Indian mobile-first users)
- [ ] PostgreSQL schema: streams → subjects → topics → resources
- [ ] Cloudflare R2 for PDF/file storage
- [ ] User bookmarks and history
- [ ] Admin panel: resource management, tagging, approval workflow

### Phase 3 — Expansion (Other Streams)
- Dynamic taxonomy: easy addition of Civil, Mechanical, CS, etc.
- Subject config driven from database (no code change per new stream)
- Community Q&A, discussion threads (moderated)

### Phase 4 — Monetization & Analytics (Future)
- Premium notes/study packs (Razorpay integration)
- Institutional partnerships (read-only)
- Analytics dashboard for admins

---

## 5. File & Code Conventions

- Use `src/data/` for all static config arrays (categories, subjects, etc.) until database is ready
- Use `src/components/` for all shared UI components
- Use `src/app/` for pages (App Router)
- All new components must be typed with TypeScript interfaces
- Keep `page.tsx` files thin — push logic into components
- No `any` types. Use `unknown` or proper types.
