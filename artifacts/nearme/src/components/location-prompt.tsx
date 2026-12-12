import { Navigation, MapPin, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useUserLocation } from "@/context/location";

export function LocationPrompt() {
  const { hasPrompted, status, requestLocation, dismissPrompt } = useUserLocation();

  if (hasPrompted || status === "granted" || status === "manual" || status === "loading") {
    return null;
  }

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-4">
      <div className="bg-card rounded-2xl shadow-2xl p-6 max-w-sm w-full relative animate-in slide-in-from-bottom-4 sm:zoom-in-95 duration-200">
        <button
          onClick={dismissPrompt}
          className="absolute top-4 right-4 text-muted-foreground hover:text-foreground transition-colors"
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex flex-col items-center text-center gap-4">
          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
            <Navigation className="w-8 h-8 text-primary" />
          </div>

          <div>
            <h2 className="text-lg font-bold mb-1.5">Find listings near you</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Allow NearMe to use your location so we can show you the closest listings first.
            </p>
          </div>

          <div className="flex flex-col gap-2 w-full">
            <Button onClick={requestLocation} className="w-full gap-2">
              <MapPin className="w-4 h-4" />
              Use my location
            </Button>
            <Button variant="ghost" onClick={dismissPrompt} className="w-full text-muted-foreground text-sm">
              Not now
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
