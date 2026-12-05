import { useEffect, useMemo, useRef, useState } from 'react';
import {
  APILoadingStatus,
  APIProvider,
  AdvancedMarker,
  ColorScheme,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';

const CAMPUS_QUERY = 'Atharva College of Engineering, Malad West, Mumbai';
const ATTRIBUTION_ID = 'gmp_mcp_codeassist_v1_aistudio';

interface CampusPlaceData {
  id: string;
  displayName: string;
  formattedAddress: string;
  location: google.maps.LatLngLiteral;
  googleMapsURI: string;
}

type SearchByTextPromise = ReturnType<typeof google.maps.places.Place.searchByText>;

function dispatchQuotaExceededIfNeeded(err: unknown): void {
  if (!err) return;
  const text =
    err instanceof Error
      ? `${err.name} ${err.message}`
      : typeof err === 'object'
        ? JSON.stringify(err)
        : String(err);
  const upper = text.toUpperCase();
  if (
    upper.includes('RESOURCE_EXHAUSTED') ||
    upper.includes('OVER_QUERY_LIMIT') ||
    upper.includes('QUOTAEXCEEDED') ||
    upper.includes('OVERQUOTAMAPERROR') ||
    upper.includes('429')
  ) {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  }
}

function CampusMapView() {
  const apiStatus = useApiLoadingStatus();
  const placesLib = useMapsLibrary('places');

  const [campus, setCampus] = useState<CampusPlaceData | null>(null);
  const [campusLoading, setCampusLoading] = useState(true);
  const [campusError, setCampusError] = useState<string | null>(null);
  const [lookupNonce, setLookupNonce] = useState(0);

  const [infoOpen, setInfoOpen] = useState(false);
  const [campusMarkerRef, campusMarker] = useAdvancedMarkerRef();

  const lastCampusKeyRef = useRef<string | null>(null);
  const inFlightCampusRef = useRef<{ key: string; promise: SearchByTextPromise } | null>(null);

  useEffect(() => {
    if (!placesLib) return;

    const key = `${CAMPUS_QUERY}::${lookupNonce}`;
    if (lastCampusKeyRef.current === key) return;

    let cancelled = false;
    const reusesInFlight = inFlightCampusRef.current?.key === key;
    let activePromise: SearchByTextPromise;

    if (reusesInFlight && inFlightCampusRef.current) {
      activePromise = inFlightCampusRef.current.promise;
    } else {
      activePromise = placesLib.Place.searchByText({
        textQuery: CAMPUS_QUERY,
        fields: ['id', 'displayName', 'formattedAddress', 'location', 'googleMapsURI'],
        region: 'IN',
        language: 'en',
        maxResultCount: 1,
        internalUsageAttributionIds: [ATTRIBUTION_ID],
      });
      inFlightCampusRef.current = { key, promise: activePromise };
    }

    setCampusLoading(true);
    setCampusError(null);

    activePromise
      .then(({ places }) => {
        if (cancelled) return;
        if (inFlightCampusRef.current?.key === key) {
          inFlightCampusRef.current = null;
        }
        lastCampusKeyRef.current = key;
        setCampusLoading(false);

        const match = places?.[0];
        if (!match || !match.location) {
          setCampusError('Unable to locate Atharva College on Google Maps.');
          return;
        }

        const lat = match.location.lat();
        const lng = match.location.lng();
        const displayName = match.displayName ?? 'Atharva College of Engineering';
        const formattedAddress = match.formattedAddress ?? '';
        const googleMapsURI =
          match.googleMapsURI ??
          `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(displayName)}&query_place_id=${encodeURIComponent(match.id)}`;

        setCampus({
          id: match.id,
          displayName,
          formattedAddress,
          location: { lat, lng },
          googleMapsURI,
        });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (inFlightCampusRef.current?.key === key) {
          inFlightCampusRef.current = null;
        }
        lastCampusKeyRef.current = key;
        setCampusLoading(false);
        dispatchQuotaExceededIfNeeded(err);
        setCampusError('Unable to load campus map right now.');
      });

    return () => {
      cancelled = true;
    };
  }, [placesLib, lookupNonce]);

  const directionsUrl = useMemo(() => {
    if (!campus) {
      return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(CAMPUS_QUERY)}`;
    }
    const params = new URLSearchParams({
      api: '1',
      destination: campus.formattedAddress || campus.displayName,
      destination_place_id: campus.id,
    });
    return `https://www.google.com/maps/dir/?${params.toString()}`;
  }, [campus]);

  if (apiStatus === APILoadingStatus.FAILED || apiStatus === APILoadingStatus.AUTH_FAILURE) {
    return (
      <div className="flex-1 rounded-md bg-surface-container/60 border border-outline-variant/60 p-4 flex flex-col justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <span className="material-symbols-outlined text-primary text-lg shrink-0" aria-hidden="true">
            location_on
          </span>
          <div className="flex flex-col gap-1 min-w-0">
            <span className="font-title text-label-lg text-on-surface">
              Atharva College of Engineering
            </span>
            <p className="font-body text-xs text-on-surface-variant">
              Interactive map could not be loaded. Open Google Maps directly for campus location and
              directions.
            </p>
          </div>
        </div>
        <a
          href={directionsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="min-h-[40px] rounded-md bg-primary text-on-primary font-label text-xs font-semibold px-3.5 py-2 inline-flex items-center justify-center gap-1.5 hover:opacity-95 transition-opacity"
        >
          <span>Directions</span>
          <span className="material-symbols-outlined text-sm" aria-hidden="true">
            directions
          </span>
        </a>
      </div>
    );
  }

  return (
    <div className="flex-1 rounded-md bg-surface-container/60 border border-outline-variant/60 overflow-hidden flex flex-col">
      {/* Interactive Campus Map Viewport */}
      <div className="relative w-full flex-1 min-h-[210px] sm:min-h-[240px] bg-surface-container-lowest border-b border-outline-variant/60">
        <div className="absolute inset-0">
        {campus ? (
          <GoogleMap
            defaultCenter={campus.location}
            defaultZoom={16}
            mapId="DEMO_MAP_ID"
            colorScheme={ColorScheme.DARK}
            gestureHandling="cooperative"
            mapTypeControl={false}
            streetViewControl={false}
            fullscreenControl={true}
            internalUsageAttributionIds={[ATTRIBUTION_ID]}
            style={{ width: '100%', height: '100%' }}
          >
            <AdvancedMarker
              ref={campusMarkerRef}
              position={campus.location}
              title={campus.displayName}
              onClick={() => setInfoOpen((prev) => !prev)}
            >
              <Pin
                background="#00F0FF"
                borderColor="#050814"
                glyphColor="#050814"
                scale={1.12}
              />
            </AdvancedMarker>

            {infoOpen && campusMarker && (
              <InfoWindow anchor={campusMarker} onCloseClick={() => setInfoOpen(false)} maxWidth={230}>
                <div className="text-slate-900 p-0.5 flex flex-col gap-1">
                  <strong className="text-xs font-bold leading-snug">{campus.displayName}</strong>
                  {campus.formattedAddress && (
                    <span className="text-[11px] text-slate-700 leading-snug">
                      {campus.formattedAddress}
                    </span>
                  )}
                  <a
                    href={campus.googleMapsURI}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[11px] font-semibold text-cyan-700 hover:underline mt-0.5 inline-flex items-center gap-1"
                  >
                    Open in Google Maps
                  </a>
                </div>
              </InfoWindow>
            )}
          </GoogleMap>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-2 px-4 text-center">
            {campusLoading ? (
              <>
                <span className="w-6 h-6 rounded-full border-2 border-primary/30 border-t-primary animate-spin" />
                <span className="font-mono text-[11px] text-on-surface-variant">
                  LOCATING CAMPUS MAP...
                </span>
              </>
            ) : (
              <>
                <span className="font-body text-xs text-on-surface-variant">
                  {campusError ?? 'Map unavailable.'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    lastCampusKeyRef.current = null;
                    setLookupNonce((n) => n + 1);
                  }}
                  className="px-3 py-1.5 rounded bg-surface-container border border-outline-variant font-mono text-[11px] text-primary hover:border-primary"
                >
                  Retry Map
                </button>
              </>
            )}
          </div>
        )}
        </div>
      </div>

      {/* Campus Address & Directions Button */}
      <div className="p-3 sm:p-3.5 flex flex-wrap min-[350px]:flex-nowrap items-center justify-between gap-2.5 sm:gap-3">
        <div className="flex items-start gap-2 min-w-0">
          <span
            className="material-symbols-outlined text-base text-primary shrink-0 mt-0.5"
            aria-hidden="true"
          >
            location_on
          </span>
          <div className="flex flex-col min-w-0">
            <span className="font-title text-xs sm:text-sm text-on-surface leading-snug truncate">
              {campus?.displayName ?? 'Atharva College of Engineering'}
            </span>
            {campus?.formattedAddress && (
              <span className="font-body text-[11px] text-on-surface-variant leading-snug line-clamp-2">
                {campus.formattedAddress}
              </span>
            )}
          </div>
        </div>

        <a
          href={directionsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="shrink-0 inline-flex items-center gap-1.5 rounded bg-primary/15 border border-primary/45 px-3 py-2 font-mono text-[11px] font-semibold text-primary hover:bg-primary hover:text-on-primary transition-colors whitespace-nowrap"
        >
          <span>Directions</span>
          <span className="material-symbols-outlined text-sm" aria-hidden="true">
            directions
          </span>
        </a>
      </div>
    </div>
  );
}

export function CampusLocationMap() {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;

  if (!apiKey) {
    return (
      <div className="flex-1 rounded-md bg-surface-container/60 border border-outline-variant/60 p-4 flex flex-col justify-between gap-3">
        <div className="flex flex-col gap-1">
          <span className="font-title text-label-lg text-on-surface">
            Atharva College of Engineering
          </span>
          <span className="font-body text-xs text-on-surface-variant">
            Configure Google Maps API key to render the interactive campus map.
          </span>
        </div>
        <a
          href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(CAMPUS_QUERY)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="min-h-[40px] rounded-md bg-primary text-on-primary font-label text-xs font-semibold px-3.5 py-2 inline-flex items-center justify-center gap-1.5"
        >
          <span>Directions</span>
          <span className="material-symbols-outlined text-sm" aria-hidden="true">
            directions
          </span>
        </a>
      </div>
    );
  }

  return (
    <APIProvider apiKey={apiKey} language="en" region="IN">
      <CampusMapView />
    </APIProvider>
  );
}
