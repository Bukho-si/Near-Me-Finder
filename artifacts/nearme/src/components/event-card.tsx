import { useLocation } from "wouter";
import { MapPin, Calendar, Clock, ShieldCheck, Ticket, Users, Sun, Home as HomeIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ShareButton } from "@/components/share-button";
import { CategoryIcon } from "@/components/category-icon";

function formatDistance(km: number): string {
  return km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`;
}

export interface EventListing {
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
  distanceKm?: number | null;
  eventDetails?: {
    eventDate?: string | null;
    eventTime?: string | null;
    venue?: string | null;
    ticketUrl?: string | null;
    ticketAvailable?: boolean | null;
    freeOrPaid?: string | null;
    familyFriendly?: boolean | null;
    indoorOutdoor?: string | null;
    organizerName?: string | null;
  } | null;
}

function formatEventDate(dateStr?: string | null): string {
  if (!dateStr) return "";
  try {
    const d = new Date(dateStr + "T00:00:00");
    return d.toLocaleDateString("en-ZA", { weekday: "short", month: "short", day: "numeric" });
  } catch {
    return dateStr;
  }
}

function formatWhatsApp(number: string) {
  const clean = number.replace(/\D/g, "");
  const withCode = clean.startsWith("27") ? clean : clean.startsWith("0") ? `27${clean.slice(1)}` : `27${clean}`;
  return `https://wa.me/${withCode}`;
}

export function EventCard({ listing }: { listing: EventListing }) {
  const [, navigate] = useLocation();
  const ed = listing.eventDetails;
  const isFree = !ed?.freeOrPaid || ed.freeOrPaid === "Free";
  const isOutdoor = ed?.indoorOutdoor === "Outdoor";

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => navigate(`/listing/${listing.id}`)}
      onKeyDown={e => e.key === "Enter" && navigate(`/listing/${listing.id}`)}
      className="group bg-card border rounded-xl overflow-hidden hover:shadow-lg hover:border-orange-300 transition-all h-full flex flex-col cursor-pointer"
    >
      {/* Image placeholder */}
      <div className="relative bg-gradient-to-br from-orange-50 via-amber-50 to-orange-100 aspect-[4/3] shrink-0 flex items-center justify-center overflow-hidden">
        <CategoryIcon name={listing.categoryIcon} className="w-14 h-14 text-orange-200" />

        {/* Top-left badges */}
        <div className="absolute top-2 left-2 flex flex-col gap-1">
          {listing.isPromoted && (
            <span className="bg-primary text-primary-foreground text-[10px] font-bold px-1.5 py-0.5 rounded w-fit">
              Promoted
            </span>
          )}
          {isFree ? (
            <span className="bg-green-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded w-fit">
              Free
            </span>
          ) : (
            <span className="bg-orange-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded w-fit">
              Paid
            </span>
          )}
        </div>

        {/* Top-right badges */}
        <div className="absolute top-2 right-2 flex flex-col gap-1 items-end">
          {listing.ownerIsVerified && (
            <span className="bg-emerald-600 text-white text-[10px] font-semibold px-1.5 py-0.5 rounded flex items-center gap-0.5 w-fit">
              <ShieldCheck className="w-2.5 h-2.5" /> Verified
            </span>
          )}
          {ed?.familyFriendly && (
            <span className="bg-violet-600 text-white text-[10px] font-semibold px-1.5 py-0.5 rounded flex items-center gap-0.5 w-fit">
              <Users className="w-2.5 h-2.5" /> Family
            </span>
          )}
          {ed?.ticketAvailable && (
            <span className="bg-blue-600 text-white text-[10px] font-semibold px-1.5 py-0.5 rounded flex items-center gap-0.5 w-fit">
              <Ticket className="w-2.5 h-2.5" /> Tickets
            </span>
          )}
        </div>

        {/* Bottom: date overlay */}
        {ed?.eventDate && (
          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent px-3 py-2">
            <span className="text-white text-[11px] font-bold flex items-center gap-1">
              <Calendar className="w-3 h-3" />
              {formatEventDate(ed.eventDate)}
              {ed.eventTime && <span className="opacity-80 ml-1">· {ed.eventTime}</span>}
            </span>
          </div>
        )}
      </div>

      {/* Body */}
      <div className="p-3 flex flex-col flex-1 gap-1.5 min-w-0">
        {/* Category */}
        {listing.categoryName && (
          <span className="text-[10px] font-semibold text-orange-600 uppercase tracking-wide truncate">
            {listing.categoryName}
          </span>
        )}

        {/* Title */}
        <h3 className="font-semibold text-sm leading-snug group-hover:text-orange-700 transition-colors line-clamp-2">
          {listing.title}
        </h3>

        {/* Venue */}
        {ed?.venue && (
          <div className="flex items-center gap-1 text-[11px] text-muted-foreground min-w-0">
            {isOutdoor
              ? <Sun className="w-3 h-3 shrink-0 text-orange-400" />
              : <HomeIcon className="w-3 h-3 shrink-0 text-orange-400" />}
            <span className="truncate">{ed.venue}</span>
          </div>
        )}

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

        {/* Indoor/outdoor + time chip row */}
        <div className="flex items-center gap-1.5 mt-auto pt-1 flex-wrap">
          {ed?.indoorOutdoor && (
            <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full border ${
              isOutdoor ? "bg-green-50 text-green-700 border-green-100" : "bg-blue-50 text-blue-700 border-blue-100"
            }`}>
              {ed.indoorOutdoor}
            </span>
          )}
          {ed?.eventTime && (
            <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
              <Clock className="w-2.5 h-2.5" /> {ed.eventTime}
            </span>
          )}
        </div>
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
            className="bg-orange-600 hover:bg-orange-700 text-white text-xs px-2.5 h-7 flex items-center gap-1 shrink-0"
          >
            View details
          </Button>
        </a>
      </div>
    </div>
  );
}
