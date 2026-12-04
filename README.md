# Portfolio

Next.js 16 (App Router, Cache Components) · TypeScript · SCSS Modules · Sanity (Studio inbäddad på `/studio`) · GSAP

## Kom igång

1. **Installera**
   ```bash
   npm install
   ```
2. **Skapa ett Sanity-projekt** på [sanity.io/manage](https://www.sanity.io/manage) → *Create project*.
   - Under **API → CORS origins**: lägg till `http://localhost:3000` med *Allow credentials* ✓ (och din produktionsdomän senare).
3. **Miljövariabler**
   ```bash
   cp .env.local.example .env.local
   ```
   Fyll i `NEXT_PUBLIC_SANITY_PROJECT_ID` (dataset `production` skapas automatiskt).
4. **Starta**
   ```bash
   npm run dev
   ```
   - Sajten: http://localhost:3000
   - Studio: http://localhost:3000/studio

## Innehåll i Sanity

| Dokument | Innehåll |
|---|---|
| **Site settings** | Namn, logotyper (mörk, ljus, SVG-källa), navigation, mejl, sociala länkar, orter, SEO |
| **Home page** | Hälsning ("Hello!"), utvalda projekt (max 4), about-teaser, LAB-etiketter |
| **Projects** | Kort (/work): titel, år, Design/Dev, omslagsbild, ordning · Case: etikett, intro, scope, stack, roll, länkar, hero, galleri (helbredd / två kolumner), utfall, Figma → kod, |
| **About page** | Rubrik, porträtt, positionering, Looking for, CV, tech-grupper, story, accordion, GitHub-användare |
| **Contact page** | Rubrik, steg i formuläret (val / text / textarea / e-post), tack-meddelande |

Singletons (settings, home, about, contact) kan inte skapas eller raderas — de finns alltid i menyn.

## Cache & publicering

All data hämtas via `sanityFetch` (`src/sanity/lib/fetch.ts`) med `'use cache'` och en cache-tagg per dokumenttyp.
För att ändringar ska synas direkt efter publicering i produktion:

1. Sätt `SANITY_REVALIDATE_SECRET` i `.env.local` / Vercel.
2. I sanity.io/manage → **API → Webhooks**: URL `https://<domän>/api/revalidate`, trigger på create/update/delete, projection `{_type}`, samma secret.

## Struktur

```
sanity.config.ts            Studio-konfiguration
src/
  app/
    (site)/                 Sajten: /, /work, /work/[slug], /about, /contact
    studio/[[...tool]]/     Inbäddad Sanity Studio
    api/revalidate/         Webhook → revalidateTag
  components/               Nav, Footer, ProjectCard, PageHeading, ContactForm, SanityImage
  sanity/
    schemaTypes/            Alla content-scheman
    lib/                    client, fetch, queries, data, image
    types.ts                TS-typer för queries
  styles/                   tokens, mixins, globals (SCSS)
  fonts/                    Inter (självhostad); Geist Mono kommer från paketet `geist`
```

## Kodkonventioner

- **Importer via alias:** `@/…` pekar på `src/`, `@root/…` på projektroten. Relativa importer (`./`, `../`) stoppas av ESLint.
- **SCSS:** `@use 'styles/mixins' as *;` fungerar från alla moduler (`sassOptions.loadPaths` i `next.config.ts`).
- **Ingen `any`:** `@typescript-eslint/no-explicit-any` är satt till `error`. Använd riktiga typer, eller `unknown` + narrowing.

## Att göra

- [ ] Intro: ASCII-logo → riktig logo → landar i nav (GSAP ScrollTrigger)
- [ ] LAB 01 mikrokomponenter · LAB 02 3D-logo (R3F) · LAB 03 ASCII-fält
- [ ] Koppla ContactForm till mejlutskicket från portfolio 2.1
- [ ] GitHub-statistik på /about (hämtas vid build)
- [ ] Inner parallax på projektkort
