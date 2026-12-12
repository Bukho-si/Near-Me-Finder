import { useLocation } from "wouter";
import { MapPin, MessageCircle, ShieldCheck, Calendar, Shield, Users, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ShareButton } from "@/components/share-button";

function formatDistance(km: number): string {
  return km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`;
}

export interface PersonalListing {
  id: number;
  title: string;
  categoryName?: string;
  categoryIcon?: string;
  suburb?: string;
  city?: string;
  province?: string;
  whatsappNumber?: string;
  isPromoted?: boolean;
  ownerIsVerified?: boolean;
  expiresAt?: string | null;
  distanceKm?: number | null;
  personalDetails?: {
    intent?: string | null;
    eventDate?: string | null;
    lookingFor?: string | null;
    ageRange?: string | null;
    safetyPreference?: string | null;
  } | null;
}

function formatWhatsApp(number: string) {
  const clean = number.replace(/\D/g, "");
  const withCode = clean.startsWith("27") ? clean : clean.startsWith("0") ? `27${clean.slice(1)}` : `27${clean}`;
  return `https://wa.me/${withCode}`;
}

function formatEventDate(dateStr: string) {
  try {
    return new Date(dateStr).toLocaleDateString("en-ZA", { day: "numeric", month: "short", year: "numeric" });
  } catch {
    return dateStr;
  }
}

function formatExpiry(expiresAt: string): { label: string; urgent: boolean } {
  const now = new Date();
  const expiry = new Date(expiresAt);
  const diffMs = expiry.getTime() - now.getTime();

  if (diffMs <= 0) return { label: "Expired", urgent: true };

  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  if (diffHours < 1) {
    const diffMins = Math.floor(diffMs / (1000 * 60));
    return { label: `Expires in ${diffMins}m`, urgent: true };
  }
  if (diffHours < 8) return { label: `Expires in ${diffHours}h`, urgent: true };
  if (diffHours < 24) return { label: `Expires in ${diffHours}h`, urgent: false };
  const diffDays = Math.floor(diffHours / 24);
  return { label: `Expires in ${diffDays}d`, urgent: false };
}

const LOOKING_FOR_COLORS: Record<string, string> = {
  "Friend": "bg-blue-50 text-blue-700 border-blue-100",
  "Group": "bg-green-50 text-green-700 border-green-100",
  "Plus-one": "bg-pink-50 text-pink-700 border-pink-100",
  "Activity partner": "bg-orange-50 text-orange-700 border-orange-100",
  "Date": "bg-rose-50 text-rose-700 border-rose-100",
  "Travel buddy": "bg-sky-50 text-sky-700 border-sky-100",
  "Study partner": "bg-amber-50 text-amber-700 border-amber-100",
};

export function PersonalCard({ listing }: { listing: PersonalListing }) {
  const [, navigate] = useLocation();
  const pd = listing.personalDetails;
  const lookingForColor = pd?.lookingFor ? (LOOKING_FOR_COLORS[pd.lookingFor] ?? "bg-violet-50 text-violet-700 border-violet-100") : "";
  const expiryInfo = listing.expiresAt ? formatExpiry(listing.expiresAt) : null;

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => navigate(`/listing/${listing.id}`)}
      onKeyDown={e => e.key === "Enter" && navigate(`/listing/${listing.id}`)}
      className="group bg-card border rounded-xl overflow-hidden hover:shadow-lg hover:border-violet-300 transition-all h-full flex flex-col cursor-pointer"
    >
      {/* Image placeholder */}
      <div className="relative bg-gradient-to-br from-violet-50 via-purple-50 to-violet-100 aspect-[4/3] shrink-0 flex items-center justify-center overflow-hidden">
        <Users className="w-14 h-14 text-violet-200" />

        {/* Top-left: 18+ + promo */}
        <div className="absolute top-2 left-2 flex flex-col gap-1">
          <span className="bg-violet-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded w-fit">
            18+
          </span>
          {listing.isPromoted && (
            <span className="bg-primary text-primary-foreground text-[10px] font-bold px-1.5 py-0.5 rounded w-fit">
              Promoted
            </span>
          )}
        </div>

        {/* Top-right: verified + expiry */}
        <div className="absolute top-2 right-2 flex flex-col gap-1 items-end">
          {listing.ownerIsVerified && (
            <span className="bg-emerald-600 text-white text-[10px] font-semibold px-1.5 py-0.5 rounded flex items-center gap-0.5 w-fit">
              <ShieldCheck className="w-2.5 h-2.5" /> Verified
            </span>
          )}
          {expiryInfo && (
            <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded flex items-center gap-0.5 w-fit ${
              expiryInfo.urgent ? "bg-red-500 text-white" : "bg-black/50 text-white"
            }`}>
              <Clock className="w-2.5 h-2.5 shrink-0" /> {expiryInfo.label}
            </span>
          )}
        </div>

        {/* Bottom: safety preference */}
        {pd?.safetyPreference && (
          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent px-3 py-2">
            <span className="text-white text-[10px] font-semibold flex items-center gap-1">
              <Shield className="w-2.5 h-2.5 shrink-0" /> {pd.safetyPreference}
            </span>
          </div>
        )}
      </div>

      {/* Body */}
      <div className="p-3 flex flex-col flex-1 gap-1.5 min-w-0">
        {/* Category */}
        {listing.categoryName && (
          <span className="text-[10px] font-semibold text-violet-600 uppercase tracking-wide truncate">
            {listing.categoryName}
          </span>
        )}

        {/* Title */}
        <h3 className="font-semibold text-sm leading-snug group-hover:text-violet-700 transition-colors line-clamp-2">
          {listing.title}
        </h3>

        {/* Location */}
        <div className="flex items-center gap-1 text-[11px] text-muted-foreground min-w-0">
          <MapPin className="w-3 h-3 shrink-0" />
          <span className="truncate">{[listing.suburb, listing.city].filter(Boolean).join(", ")}</span>
          {listing.distanceKm != null && (
            <span className="ml-auto shrink-0 font-medium text-primary/80">
              {formatDistance(listing.distanceKm)}
            </span>
          )}
        </div>

        {/* Event date */}
        {pd?.eventDate && (
          <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
            <Calendar className="w-3 h-3 shrink-0 text-violet-500" />
            <span>{formatEventDate(pd.eventDate)}</span>
          </div>
        )}

        {/* Looking for badge */}
        {pd?.lookingFor && (
          <div className="flex items-center gap-1.5 mt-auto pt-1">
            <span className="text-[10px] text-muted-foreground shrink-0">Looking for:</span>
            <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full border ${lookingForColor}`}>
              {pd.lookingFor}
            </span>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="px-3 pb-3 pt-2 flex items-center justify-between gap-2 border-t">
        <ShareButton listingId={listing.id} title={listing.title} />
        <a
          href={formatWhatsApp(listing.whatsappNumber ?? "27000000000")}
          target="_blank"
          rel="noopener noreferrer"
          onClick={e => e.stopPropagation()}
        >
          <Button
            size="sm"
            className="bg-[#25D366] hover:bg-[#1ebe5d] text-white text-xs px-2.5 h-7 flex items-center gap-1 shrink-0"
          >
            <MessageCircle className="w-3 h-3" /> Message
          </Button>
        </a>
      </div>
    </div>
  );
}
