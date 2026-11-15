import Link from 'next/link';
import Image from 'next/image';
import { Trip, getAvailability } from '@/lib/content-schema';
import { hasPrice, tripPath } from '@/lib/utils';
import { RichText } from './RichText';

// Alle Hinweise auf der Kachel holen ihre Farben hier — ein Zustand, eine Zeile.
// `border` ist überall gesetzt (bei den gefüllten gleich dem Hintergrund), damit
// der Umriss von „Warteliste" die Pille nicht höher macht als die anderen.
const PILL_TONE = {
  green:      { bg: '#EAF0E8', color: '#3E6B52', border: '#EAF0E8' },
  amber:      { bg: '#FEF3C7', color: '#92400E', border: '#FEF3C7' },
  red:        { bg: '#FEE2E2', color: '#991B1B', border: '#FEE2E2' },
  // Warteliste = ausgebucht, aber man kann sich anmelden. Umriss in Petrol:
  // hebt sich durch die Form ab, ohne eine Ampelfarbe zu belegen.
  wait:       { bg: '#FFFFFF', color: '#14617A', border: '#14617A' },
  terracotta: { bg: '#F0E4DC', color: '#A8542F', border: '#F0E4DC' },
} as const;

function Pill({ label, tone }: { label: string; tone: keyof typeof PILL_TONE }) {
  const c = PILL_TONE[tone];
  return (
    <span style={{ fontSize: '11px', fontWeight: 600, borderRadius: '6px', padding: '4px 10px', backgroundColor: c.bg, color: c.color, border: `1px solid ${c.border}` }}>
      {label}
    </span>
  );
}

function StatusPill({ trip }: { trip: Trip }) {
  const a = getAvailability(trip);
  return <Pill label={a.label} tone={a.tone} />;
}

interface TripCardProps {
  trip: Trip;
}

export function TripCard({ trip }: TripCardProps) {
  const href = tripPath(trip);   // interner Schlüssel → öffentliche URL

  // Reiseleiter-Fotos: Liste (altes Einzelfeld als Fallback). Bei mehreren stehen
  // sie leicht überlappend nebeneinander und werden etwas kleiner, damit Balken
  // (links) und Preis-Badge (oben rechts) frei bleiben.
  const leaders = (trip.leaderPhotos?.length
    ? trip.leaderPhotos
    : trip.leaderPhoto ? [trip.leaderPhoto] : []
  ).slice(0, 3);
  const multi = leaders.length > 1;

  // Ausgebucht = keine Plätze mehr. Ist die Warteliste erlaubt, bleibt die Reise „handlungsfähig".
  const soldOut = (trip.seats ?? 0) <= 0;
  const waitlistOpen = soldOut && !!trip.waitlist;

  return (
    <Link
      href={href}
      style={{
        background: '#fff',
        border: '1px solid #EAE3D8',
        borderRadius: '18px',
        overflow: 'hidden',
        boxShadow: '0 6px 22px rgba(40,30,20,0.05)',
        display: 'flex',
        flexDirection: 'column',
        cursor: 'pointer',
        textDecoration: 'none',
        color: 'inherit',
      }}
      className="group hover:shadow-card-lg transition-shadow duration-300"
    >
      {/* Image area */}
      <div style={{ position: 'relative', height: '188px', background: '#F4F1EA', overflow: 'hidden' }}>
        {/* Bild + Reiseleiter */}
        <div style={{ position: 'absolute', inset: 0 }}>
          {trip.url ? (
            <Image
              src={trip.url}
              alt={`${trip.title} – Reisebild`}
              fill
              className="object-cover group-hover:scale-105 transition-transform duration-500"
            />
          ) : (
            <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg, #2D4A3E 0%, #16242B 100%)' }}>
              <span style={{ fontSize: '64px', opacity: 0.3 }}>{trip.heroIcon ?? '🕋'}</span>
            </div>
          )}

          {/* Reiseleiter-Fotos (freigestellt) — unten rechts, angeschnitten, leicht überlappend */}
          {leaders.length > 0 && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                alignItems: 'flex-end',
                justifyContent: 'flex-end',
                pointerEvents: 'none',
              }}
            >
              {leaders.map((src, i) => (
                <img
                  key={i}
                  src={src}
                  alt="Reiseleiter"
                  style={{
                    height: multi ? '62%' : '68%',
                    width: 'auto',
                    maxWidth: multi ? '36%' : '50%',
                    objectFit: 'contain',
                    objectPosition: 'bottom',
                    marginLeft: i > 0 ? '-14px' : 0,   // leichte Überlappung
                    position: 'relative',
                    zIndex: i,                          // spätere Person steht vorn
                  }}
                />
              ))}
            </div>
          )}
        </div>

        {/* Banner — left:0, top:42px, no border-radius, Quicksand font */}
        {trip.banner?.enabled && (trip.banner.line1 || trip.banner.line2) && (
          <div style={{
            position: 'absolute',
            left: 0,
            top: '42px',
            background: trip.banner.color ?? '#C2724A',
            color: '#fff',
            padding: '9px 18px 9px 16px',
          }}>
            {trip.banner.line1 && (
              <div style={{ fontFamily: "'Quicksand', sans-serif", fontWeight: 700, fontSize: '22px', lineHeight: 1, letterSpacing: '0.04em', textTransform: 'uppercase' }}>
                {trip.banner.line1}
              </div>
            )}
            {trip.banner.line2 && (
              <div style={{ fontFamily: "'Quicksand', sans-serif", fontWeight: 600, fontSize: '12px', lineHeight: 1, opacity: 0.92, marginTop: '4px', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                {trip.banner.line2}
              </div>
            )}
          </div>
        )}

        {/* Price badge — top-right. Ohne Preis (z. B. Hajj → Nusuk) niemals „0 €". */}
        <div style={{
          position: 'absolute',
          top: '12px',
          right: '12px',
          background: '#F4F1EA',
          color: '#A8542F',
          fontWeight: 700,
          fontSize: '13px',
          borderRadius: '20px',
          padding: '6px 14px',
          boxShadow: '0 3px 10px rgba(0,0,0,0.14)',
          whiteSpace: 'nowrap',
        }}>
          {hasPrice(trip.price) ? `ab ${trip.price.toLocaleString('de-DE')} €` : 'wird in Kürze veröffentlicht'}
        </div>
      </div>

      {/* Card body */}
      <div style={{ padding: '20px 20px 22px', display: 'flex', flexDirection: 'column', flex: 1 }}>
        {/* Status pill + Hinweis auf Vorreservierung (Reise noch nicht bestätigt) */}
        <div style={{ marginBottom: '12px', display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
          {waitlistOpen ? (
            <Pill label="Warteliste offen" tone="wait" />
          ) : (
            <StatusPill trip={trip} />
          )}
          {trip.vorreservierung && <Pill label="Vorreservierung" tone="amber" />}
        </div>

        {/* Title */}
        <h3 style={{ fontFamily: "'Newsreader', serif", fontWeight: 500, fontSize: '21px', color: '#16242B', lineHeight: 1.22, margin: '0 0 9px' }}>
          {trip.title}
        </h3>

        {/* Date */}
        <div style={{ fontSize: '13.5px', fontWeight: 600, color: '#41494A', fontVariantNumeric: 'tabular-nums', marginBottom: '11px' }}>
          {trip.date}
          {trip.nights > 0 && <span style={{ color: '#9A9082', fontWeight: 400, marginLeft: '8px' }}>· {trip.nights} Nächte</span>}
        </div>

        {/* Description */}
        <p style={{ fontSize: '14px', lineHeight: 1.55, color: '#6B6457', margin: '0 0 20px', overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
          <RichText text={trip.description || trip.text} />
        </p>

        {/* CTA Button — NOT full-width, left-aligned. Zustandsabhängig: buchbar / Warteliste / ausgebucht.
            Die ganze Karte ist ein Link zur Detailseite; der Button ist die sichtbare Handlungsaufforderung. */}
        {waitlistOpen ? (
          <button
            style={{ marginTop: 'auto', alignSelf: 'flex-start', height: '44px', padding: '0 22px', background: '#2D5A42', border: 'none', borderRadius: '11px', color: '#fff', fontSize: '14px', fontWeight: 600, cursor: 'pointer' }}
            className="group-hover:opacity-90 transition-opacity"
          >
            Auf die Warteliste
          </button>
        ) : (
          <button
            style={{ marginTop: 'auto', alignSelf: 'flex-start', height: '44px', padding: '0 22px', background: '#C2724A', border: 'none', borderRadius: '11px', color: '#fff', fontSize: '14px', fontWeight: 600, cursor: 'pointer' }}
            className="group-hover:opacity-90 transition-opacity"
          >
            Jetzt entdecken
          </button>
        )}
      </div>
    </Link>
  );
}
