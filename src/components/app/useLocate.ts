"use client";

/** Device location for the form, rounded to about 1 km, with a plain-language message when it is not shared. */
import { useCallback, useState } from "react";

const LOCATION_TIMEOUT_MS = 10_000;
const LOCATION_MAX_AGE_MS = 600_000;
/** Two decimals is about 1 km: enough for air quality, less precise than the device location. */
const COORD_DECIMALS = 2;
const round = (n: number) => Number(n.toFixed(COORD_DECIMALS));

/** Asks the browser for location once per tap and hands rounded coordinates to `onCoords`. */
export function useLocate(onCoords: (coords: { lat: number; lon: number }) => void) {
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  const locate = useCallback(() => {
    if (!("geolocation" in navigator)) {
      setLocationError("Your browser can't share location. Type your city instead.");
      return;
    }
    setLocating(true);
    setLocationError(null);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        onCoords({ lat: round(coords.latitude), lon: round(coords.longitude) });
        setLocating(false);
      },
      () => {
        setLocationError("Location was not shared. Type your city instead.");
        setLocating(false);
      },
      { timeout: LOCATION_TIMEOUT_MS, maximumAge: LOCATION_MAX_AGE_MS },
    );
  }, [onCoords]);

  return { locating, locationError, locate };
}
