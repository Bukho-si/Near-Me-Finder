import { createContext, useContext, useState, useCallback } from "react";

export interface LocationCoords {
  lat: number;
  lng: number;
}

export type LocationStatus = "idle" | "loading" | "granted" | "denied" | "manual";

interface LocationState {
  coords: LocationCoords | null;
  label: string;
  status: LocationStatus;
  hasPrompted: boolean;
}

interface LocationContextValue extends LocationState {
  requestLocation: () => void;
  clearLocation: () => void;
  dismissPrompt: () => void;
}

const STORAGE_KEY = "nearme_location_v1";

function loadFromStorage(): LocationState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as LocationState;
  } catch {}
  return { coords: null, label: "", status: "idle", hasPrompted: false };
}

function saveToStorage(state: LocationState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {}
}

const LocationContext = createContext<LocationContextValue | null>(null);

export function LocationProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<LocationState>(() => loadFromStorage());

  const update = useCallback((partial: Partial<LocationState>) => {
    setState(prev => {
      const next = { ...prev, ...partial };
      saveToStorage(next);
      return next;
    });
  }, []);

  const requestLocation = useCallback(() => {
    if (!("geolocation" in navigator)) {
      update({ status: "denied", hasPrompted: true });
      return;
    }
    update({ status: "loading", hasPrompted: true });
    navigator.geolocation.getCurrentPosition(
      pos => {
        update({
          coords: { lat: pos.coords.latitude, lng: pos.coords.longitude },
          label: "Near me",
          status: "granted",
          hasPrompted: true,
        });
      },
      () => {
        update({ status: "denied", hasPrompted: true });
      },
      { timeout: 10000, maximumAge: 300000 }
    );
  }, [update]);

  const clearLocation = useCallback(() => {
    update({ coords: null, label: "", status: "idle" });
  }, [update]);

  const dismissPrompt = useCallback(() => {
    update({ hasPrompted: true });
  }, [update]);

  return (
    <LocationContext.Provider value={{ ...state, requestLocation, clearLocation, dismissPrompt }}>
      {children}
    </LocationContext.Provider>
  );
}

export function useUserLocation() {
  const ctx = useContext(LocationContext);
  if (!ctx) throw new Error("useUserLocation must be used within LocationProvider");
  return ctx;
}
