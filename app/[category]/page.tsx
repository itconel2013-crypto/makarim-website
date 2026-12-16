import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import Link from 'next/link';
import { loadContent } from '@/lib/db';
import { TripYearSections } from '@/components/website/TripYearSections';
import { categoryFromSlug, type CategoryKey } from '@/lib/utils';
import { pageMetadata, istBildpfad } from '@/lib/seo';
import { kategorieStrukturdaten } from '@/lib/structured-data';

const typMap: Record<CategoryKey, 'Umrah' | 'Hajj' | 'Kulturreisen'> = {
  umrah: 'Umrah',
  hajj: 'Hajj',
  kulturreisen: 'Kulturreisen',
};

const seoKeyMap: Record<CategoryKey, 'umrah' | 'hajj' | 'kultur'> = {
  umrah: 'umrah',
  hajj: 'hajj',
  kulturreisen: 'kultur',
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string }>;
}): Promise<Metadata> {
  const { category } = await params;
  const cat = categoryFromSlug(category);   // z. B. "umrah-reisen" → "umrah"
  if (!cat) return {};

  const content = await loadContent();
  const seo = content.c.seo[seoKeyMap[cat]];
  const kategorie = content.c.categories.find((k) => k.key === cat);

  return pageMetadata({
    title: seo?.title ?? content.c.seo.siteName,
    description: seo?.desc ?? content.c.seo.defaultDesc,
    path: `/${category}`,
    image: istBildpfad(kategorie?.imageUrl) ? kategorie?.imageUrl : content.c.home?.heroUrl,
    siteName: content.c.seo.siteName,
  });
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category } = await params;
  const cat = categoryFromSlug(category);   // öffentliches Segment → interner Schlüssel
  if (!cat) notFound();

  const content = await loadContent();
  const typ = typMap[cat];

  const categoryData = content.c.categories.find((c) => c.key === cat);
  if (!categoryData) notFound();

  // „Nicht gelistet" fliegt hier raus — die Reise bleibt über ihre Adresse
  // erreichbar, steht aber in keiner Liste (und damit auch nicht in den
  // strukturierten Daten weiter unten, die genau diese Liste auszeichnen).
  const trips = content.c.trips.filter(
    (t) => t.published !== false && !t.unlisted && t.typ === typ
  );

  // Strukturierte Daten: Brotkrumenpfad, Liste der Reisen, Veranstalter.
  // Erzeugt aus denselben Daten, die unten auf der Seite stehen — siehe
  // lib/structured-data.ts.
  const strukturdaten = kategorieStrukturdaten({
    content: content.c,
    kategorieTitel: categoryData.title,
    kategoriePfad: `/${category}`,
    trips,
  });

  return (
    <main className="min-h-screen bg-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(strukturdaten) }}
      />

      {/* Category header */}
      <section className="bg-white border-b border-border-light">
        <div className="container-max py-14">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm text-body hover:text-primary transition-colors mb-8"
          >
            ← Zurück zur Startseite
          </Link>

          <p className="text-kicker font-mono text-primary-dark uppercase mb-4 tracking-widest">
            Alle Termine
          </p>

          <h1
            className="font-serif font-normal text-ink mb-6"
            style={{ fontSize: 'clamp(28px, 4vw, 46px)', lineHeight: '1.2' }}
          >
            {categoryData.headline?.trim() || categoryData.title}
          </h1>

          <p className="text-body-lg text-body-dark max-w-2xl leading-relaxed">
            {categoryData.text}
          </p>
        </div>
      </section>

      {/* Trips grid */}
      <section className="py-section">
        <div className="container-max">
          {trips.length === 0 ? (
            <div className="text-center py-20 px-8 bg-white rounded-card shadow-card max-w-xl mx-auto">
              <p className="text-kicker font-mono text-primary-dark uppercase mb-4 tracking-widest">
                Demnächst
              </p>
              <h2 className="font-serif font-normal text-ink text-3xl mb-4">
                Bald verfügbar
              </h2>
              <p className="text-body text-body-dark mb-8">
                Wir arbeiten gerade an neuen Angeboten für {categoryData.title}.
                Melde dich direkt bei uns — wir beraten dich gerne.
              </p>
              <Link
                href="/"
                className="inline-block bg-primary text-white rounded-button-md px-8 py-3 font-medium hover:bg-primary-dark transition-colors"
              >
                Zur Startseite
              </Link>
            </div>
          ) : (
            <TripYearSections trips={trips} />
          )}
        </div>
      </section>
    </main>
  );
}
