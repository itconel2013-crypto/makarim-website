'use client';

import { useState } from 'react';
import { useCMS } from '@/components/cms/CMSProvider';
import { PublishBar } from '@/components/cms/PublishBar';
import { TripCardCMS } from '@/components/cms/TripCardCMS';
import { LivePreviewPane } from '@/components/cms/LivePreviewPane';
import { ReisenPreview } from '@/components/cms/previews/ReisenPreview';
import { Trip } from '@/lib/content-schema';
import { moveTripInList, reiseEnde, tripPeriod } from '@/lib/utils';
import { useDeleteTrip } from '@/components/cms/useDeleteTrip';

const FILTER_TABS = [
  { key: 'aktuell',      label: 'Aktuell' },
  { key: 'umrah',        label: 'Umrah' },
  { key: 'hajj',         label: 'Hajj' },
  { key: 'kulturreisen', label: 'Kulturreisen' },
  { key: 'draft',        label: 'Entwürfe' },
  { key: 'abgelaufen',   label: 'Abgelaufen' },
] as const;

type Filter = typeof FILTER_TABS[number]['key'];

/**
 * Abgelaufene Reisen (Rückreisetag vorbei) stehen NUR unter „Abgelaufen" — in allen
 * anderen Ansichten sind sie ausgeblendet, damit die Arbeitsliste kurz bleibt.
 * Gelöscht oder unveröffentlicht wird dabei nichts: der Schalter „Veröffentlicht"
 * bleibt, wie er ist, und die Reise lässt sich jederzeit wieder hervorholen.
 */
function filterTrips(trips: Trip[], filter: Filter): Trip[] {
  if (filter === 'abgelaufen') {
    // Zuletzt zurückgekehrte zuerst — die braucht man am ehesten noch.
    return trips
      .filter((t) => tripPeriod(t) === 'abgelaufen')
      .sort((a, b) => (reiseEnde(b)?.getTime() ?? 0) - (reiseEnde(a)?.getTime() ?? 0));
  }
  const laufend = trips.filter((t) => tripPeriod(t) !== 'abgelaufen');
  if (filter === 'aktuell') return laufend;
  if (filter === 'draft')   return laufend.filter((t) => t.published === false);
  return laufend.filter((t) => t.category === filter);
}

function newTrip(category: 'umrah' | 'hajj' | 'kulturreisen'): Trip {
  const id = `${category.slice(0, 2)}-${Date.now()}`;
  const typMap = { umrah: 'Umrah', hajj: 'Hajj', kulturreisen: 'Kulturreisen' } as const;
  return {
    vg: id, name: 'Neue Reise', title: 'Neue Reise', slug: id,
    category, typ: typMap[category], description: '', text: '',
    date: '', nights: 0, price: 0, status: 'verfügbar',
    startseite: false, published: false, seats: 0, waitlist: false,
    hotels: [], program: [],
  };
}

export default function ReisenManager() {
  const { store, updateSection } = useCMS();
  const [filter, setFilter] = useState<Filter>('aktuell');
  // Hook muss vor dem frühen Return stehen (Regeln der Hooks).
  const { requestDelete, dialog } = useDeleteTrip(store?.c.trips ?? [], updateSection);
  if (!store) return null;

  const trips = filterTrips(store.c.trips, filter);
  const parkplatz = filter === 'abgelaufen';
  const anzahlAbgelaufen = filterTrips(store.c.trips, 'abgelaufen').length;

  const addTrip = () => {
    const cat = (filter === 'umrah' || filter === 'hajj' || filter === 'kulturreisen') ? filter : 'umrah';
    updateSection('trips', [...store.c.trips, newTrip(cat)]);
  };

  const moveTrip = (vg: string, dir: 'up' | 'down') => {
    updateSection('trips', moveTripInList(store.c.trips, trips, vg, dir));
  };

  return (
    <>
      <PublishBar
        title="Reisen"
        subtitle={`${store.c.trips.length - anzahlAbgelaufen} aktuelle · ${anzahlAbgelaufen} abgelaufene Reisen`}
        showCRMSync
      />

      <div className="flex flex-1 overflow-hidden">
        <div className="flex-1 flex flex-col overflow-auto">
          {/* Filter tabs + Add button */}
          <div className="px-7 pt-5 flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1 flex-wrap">
              {FILTER_TABS.map(({ key, label }) => {
                const active = filter === key;
                // Zähler aus derselben Funktion wie die Liste — sonst zeigt der
                // Reiter eine andere Zahl, als man darunter sieht.
                const count = filterTrips(store.c.trips, key).length;
                return (
                  <button
                    key={key}
                    onClick={() => setFilter(key)}
                    className="px-4 py-2 rounded-button text-sm font-medium transition-colors flex items-center gap-2"
                    style={{
                      backgroundColor: active ? '#16242B' : 'white',
                      color: active ? 'white' : '#5A5448',
                      border: '1px solid',
                      borderColor: active ? '#16242B' : '#E2DBCF',
                    }}
                  >
                    {label}
                    <span
                      className="font-mono text-xs rounded-full px-1.5"
                      style={{
                        backgroundColor: active ? 'rgba(255,255,255,0.2)' : '#F4F1EA',
                        color: active ? 'white' : '#9A9082',
                      }}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Im Parkplatz kein „Neue Reise": die neue Reise wäre aktuell und damit
                sofort unsichtbar — das sähe aus, als wäre sie nicht angelegt worden. */}
            {!parkplatz && (
              <button
                onClick={addTrip}
                className="px-4 py-2 rounded-button text-sm font-medium transition-colors"
                style={{ backgroundColor: '#C2724A', color: 'white', border: 'none', cursor: 'pointer' }}
              >
                + Neue Reise
              </button>
            )}
          </div>

          {/* Trip cards */}
          <main className="p-7 space-y-4">
            {parkplatz && trips.length > 0 && (
              <p className="text-body-light text-sm">
                Reisen, deren Rückreisetag vorbei ist. Sie bleiben vollständig erhalten und
                stehen weiter in der Reihenfolge, in der sie zurückkamen — zuletzt zurück zuerst.
              </p>
            )}
            {trips.length === 0 ? (
              <div className="text-center py-16 rounded-card bg-white" style={{ border: '1px solid #EAE3D8' }}>
                <p className="text-body-light text-sm">
                  {parkplatz ? 'Noch keine abgelaufene Reise.' : 'Keine Reisen in dieser Ansicht.'}
                </p>
              </div>
            ) : (
              trips.map((trip, idx) => (
                <TripCardCMS
                  key={trip.vg}
                  trip={trip}
                  // Im Parkplatz keine Pfeile: dort entscheidet das Reisedatum die
                  // Reihenfolge, nicht die im CMS gepflegte.
                  onMoveUp={parkplatz ? undefined : () => moveTrip(trip.vg, 'up')}
                  onMoveDown={parkplatz ? undefined : () => moveTrip(trip.vg, 'down')}
                  canMoveUp={!parkplatz && idx > 0}
                  canMoveDown={!parkplatz && idx < trips.length - 1}
                  onDelete={() => requestDelete(trip)}
                />
              ))
            )}
          </main>
        </div>

        <LivePreviewPane url="makarim.de/umrah-reisen" fill noScale>
          <ReisenPreview />
        </LivePreviewPane>
      </div>

      {/* Bestätigungs-Dialog beim Löschen (eigenes Fenster, keine Browser-Meldung) */}
      {dialog}
    </>
  );
}
