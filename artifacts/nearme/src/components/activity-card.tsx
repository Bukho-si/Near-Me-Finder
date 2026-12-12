import { useLocation } from "wouter";
import { MapPin, Clock, Users, Sun, Home as HomeIcon, ShieldCheck, Dumbbell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ShareButton } from "@/components/share-button";
import { CategoryIcon } from "@/components/category-icon";

function formatDistance(km: number): string {
  return km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`;
}

export interface ActivityListing {
  id: number;
  title: string;
  description?: string;
  categoryName?: string;
  categoryIcon?: string;
  suburb?: string;
  city?: string;
  province?: string;
  whatsappNumber?: string;
  isPromoted?: boolean;
  ownerIsVerified?: boolean;
  distanceKm?: number | null;
  activityDetails?: {
    activityType?: string | null;
    skillLevel?: string | null;
    schedule?: string | null;
    freeOrPaid?: string | null;
    indoorOutdoor?: string | null;
    groupOrSolo?: string | null;
    equipmentNeeded?: string | null;
    organizerName?: string | null;
    contactMethod?: string | null;
  } | null;
}

function formatWhatsApp(number: string) {
  const clean = number.replace(/\D/g, "");
  const withCode = clean.startsWith("27") ? clean : clean.startsWith("0") ? `27${clean.slice(1)}` : `27${clean}`;
  return `https://wa.me/${withCode}`;
}

export function ActivityCard({ listing }: { listing: ActivityListing }) {
  const [, navigate] = useLocation();
  const ad = listing.activityDetails;
  const isFree = !ad?.freeOrPaid || ad.freeOrPaid === "Free";
  const isOutdoor = ad?.indoorOutdoor === "Outdoor";
  const isGroup = !ad?.groupOrSolo || ad.groupOrSolo === "Group";

  const skillColor =
    ad?.skillLevel === "Beginner" ? "bg-green-100 text-green-700"
    : ad?.skillLevel === "Intermediate" ? "bg-yellow-100 text-yellow-700"
    : ad?.skillLevel === "Advanced" ? "bg-red-100 text-red-700"
    : "bg-blue-100 text-blue-700";

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => navigate(`/listing/${listing.id}`)}
      onKeyDown={e => e.key === "Enter" && navigate(`/listing/${listing.id}`)}
      className="group bg-card border rounded-xl overflow-hidden hover:shadow-lg hover:border-green-300 transition-all h-full flex flex-col cursor-pointer"
    >
      {/* Colour band header */}
      <div className="h-2 bg-gradient-to-r from-green-500 to-emerald-400" />

      <div className="p-4 flex flex-col flex-1 gap-3">
        {/* Top row: category icon + promoted badge */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-green-50 flex items-center justify-center shrink-0">
              {listing.categoryIcon
                ? <CategoryIcon name={listing.categoryIcon} className="w-4.5 h-4.5 text-green-600" />
                : <Dumbbell className="w-4 h-4 text-green-600" />}
            </div>
            <span className="text-xs text-muted-foreground truncate">{listing.categoryName ?? "Activity"}</span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {listing.ownerIsVerified && (
              <ShieldCheck className="w-4 h-4 text-primary" />
            )}
            {listing.isPromoted && (
              <span className="text-[10px] font-bold bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded">Featured</span>
            )}
          </div>
        </div>

        {/* Title */}
        <h3 className="font-semibold text-sm leading-snug line-clamp-2 group-hover:text-green-700 transition-colors">
          {listing.title}
        </h3>

        {/* Organizer */}
        {ad?.organizerName && (
          <p className="text-xs text-muted-foreground truncate">{ad.organizerName}</p>
        )}

        {/* Location + Schedule */}
        <div className="flex flex-col gap-1">
          {(listing.suburb || listing.city) && (
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{[listing.suburb, listing.city].filter(Boolean).join(", ")}</span>
              {listing.distanceKm != null && (
                <span className="ml-auto shrink-0 font-medium text-primary/80">
                  {formatDistance(listing.distanceKm)}
                </span>
              )}
            </div>
          )}
          {ad?.schedule && (
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Clock className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{ad.schedule}</span>
            </div>
          )}
        </div>

        {/* Badges row */}
        <div className="flex flex-wrap gap-1.5 mt-auto">
          {ad?.skillLevel && (
            <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${skillColor}`}>
              {ad.skillLevel}
            </span>
          )}
          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${isFree ? "bg-emerald-100 text-emerald-700" : "bg-orange-100 text-orange-700"}`}>
            {isFree ? "Free" : "Paid"}
          </span>
          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full flex items-center gap-0.5 ${isOutdoor ? "bg-sky-100 text-sky-700" : "bg-slate-100 text-slate-600"}`}>
            {isOutdoor ? <Sun className="w-2.5 h-2.5" /> : <HomeIcon className="w-2.5 h-2.5" />}
            {ad?.indoorOutdoor ?? "Outdoor"}
          </span>
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-violet-100 text-violet-700 flex items-center gap-0.5">
            <Users className="w-2.5 h-2.5" />
            {isGroup ? "Group" : "Solo"}
          </span>
        </div>

        {/* Action buttons */}
        <div className="flex gap-2 pt-1">
          {listing.whatsappNumber && (
            <Button
              size="sm"
              className="flex-1 h-8 text-xs font-semibold bg-green-600 hover:bg-green-700 text-white"
              onClick={e => { e.stopPropagation(); window.open(formatWhatsApp(listing.whatsappNumber!), "_blank"); }}
            >
              WhatsApp
            </Button>
          )}
          <ShareButton
            listingId={listing.id}
            title={listing.title}
            description={listing.description}
          />
        </div>
      </div>
    </div>
  );
}
