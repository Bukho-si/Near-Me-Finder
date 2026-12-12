import { useLocation } from "wouter";
import { Star, MapPin, MessageCircle, ShieldCheck, UtensilsCrossed, Clock, ExternalLink } from "lucide-react";
import { CategoryIcon } from "@/components/category-icon";
import { Button } from "@/components/ui/button";
import { ShareButton } from "@/components/share-button";

export interface RestaurantListing {
  id: number;
  title: string;
  categoryName?: string;
  categoryIcon?: string;
  suburb?: string;
  city?: string;
  whatsappNumber?: string;
  ratingAverage?: string | number;
  reviewCount?: number;
  isPromoted?: boolean;
  ownerIsVerified?: boolean;
  distanceKm?: number | null;
  restaurantDetails?: {
    priceLevel?: string | null;
    dineInAvailable?: boolean | null;
    takeawayAvailable?: boolean | null;
    deliveryAvailable?: boolean | null;
    cuisine?: string | null;
    openingHours?: string | null;
    menuUrl?: string | null;
  } | null;
}

function formatDistance(km: number): string {
  return km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`;
}

function formatWhatsApp(number: string) {
  const clean = number.replace(/\D/g, "");
  const withCode = clean.startsWith("27") ? clean : clean.startsWith("0") ? `27${clean.slice(1)}` : `27${clean}`;
  return `https://wa.me/${withCode}`;
}

export function getOpenStatus(openingHours: string | null | undefined): "open" | "closed" | null {
  if (!openingHours) return null;
  const timeRangePattern = /(\d{1,2}):(\d{2})\s*[–\-]\s*(\d{1,2}):(\d{2})/g;
  const matches = [...openingHours.matchAll(timeRangePattern)];
  if (matches.length === 0) return null;
  const now = new Date();
  const saMinutes = ((now.getUTCHours() * 60 + now.getUTCMinutes()) + 120) % 1440;
  for (const m of matches) {
    const open = parseInt(m[1]) * 60 + parseInt(m[2]);
    const close = parseInt(m[3]) * 60 + parseInt(m[4]);
    if (saMinutes >= open && saMinutes < close) return "open";
  }
  return "closed";
}

const PRICE_LABEL: Record<string, string> = { R: "Budget", RR: "Mid-range", RRR: "Fine dining" };
const PRICE_COLOR: Record<string, string> = { R: "text-green-600", RR: "text-amber-600", RRR: "text-orange-600" };

export function RestaurantCard({ listing }: { listing: RestaurantListing }) {
  const [, navigate] = useLocation();
  const rd = listing.restaurantDetails;
  const priceLevel = rd?.priceLevel ?? null;
  const openStatus = getOpenStatus(rd?.openingHours);
  const hasHours = !!rd?.openingHours;

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => navigate(`/listing/${listing.id}`)}
      onKeyDown={e => e.key === "Enter" && navigate(`/listing/${listing.id}`)}
      className="group bg-card border rounded-xl overflow-hidden hover:shadow-lg hover:border-primary/40 transition-all h-full flex flex-col cursor-pointer"
    >
        {/* Image placeholder */}
        <div className="relative bg-muted aspect-[4/3] shrink-0 flex items-center justify-center overflow-hidden">
          <UtensilsCrossed className="w-12 h-12 text-muted-foreground/15" />

          {/* Top-left: promoted / verified */}
          <div className="absolute top-2 left-2 flex flex-col gap-1">
            {listing.isPromoted && (
              <span className="bg-primary text-primary-foreground text-[10px] font-bold px-1.5 py-0.5 rounded w-fit">
                Promoted
              </span>
            )}
            {listing.ownerIsVerified && (
              <span className="bg-emerald-600 text-white text-[10px] font-semibold px-1.5 py-0.5 rounded flex items-center gap-0.5 w-fit">
                <ShieldCheck className="w-2.5 h-2.5" /> Verified
              </span>
            )}
          </div>

          {/* Top-right: open status */}
          {openStatus === "open" && (
            <span className="absolute top-2 right-2 text-[10px] font-bold px-2 py-0.5 rounded-full bg-green-500 text-white">
              Open now
            </span>
          )}
          {openStatus === "closed" && (
            <span className="absolute top-2 right-2 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-black/50 text-white/80">
              Closed
            </span>
          )}
          {openStatus === null && hasHours && (
            <span className="absolute top-2 right-2 text-[10px] font-medium px-2 py-0.5 rounded-full bg-muted/90 text-muted-foreground flex items-center gap-0.5">
              <Clock className="w-2.5 h-2.5" /> Hours
            </span>
          )}
        </div>

        {/* Body */}
        <div className="p-3 flex flex-col flex-1 gap-1 min-w-0">
          {/* 1. Restaurant name */}
          <h3 className="font-semibold text-sm leading-snug group-hover:text-primary transition-colors line-clamp-2">
            {listing.title}
          </h3>

          {/* 2. Cuisine */}
          {(rd?.cuisine || listing.categoryName) && (
            <p className="text-[11px] text-muted-foreground flex items-center gap-1 min-w-0">
              <CategoryIcon name={listing.categoryIcon} className="w-3 h-3 text-primary shrink-0" />
              <span className="truncate">{rd?.cuisine || listing.categoryName}</span>
            </p>
          )}

          {/* 3. Rating + review count */}
          {Number(listing.ratingAverage) > 0 && (
            <div className="flex items-center gap-1">
              <Star className="w-3 h-3 fill-amber-400 text-amber-400 shrink-0" />
              <span className="text-xs font-semibold tabular-nums">{Number(listing.ratingAverage).toFixed(1)}</span>
              {(listing.reviewCount ?? 0) > 0 && (
                <span className="text-[11px] text-muted-foreground">({listing.reviewCount})</span>
              )}
            </div>
          )}

          {/* 4. Location */}
          <div className="flex items-center gap-1 text-[11px] text-muted-foreground min-w-0">
            <MapPin className="w-3 h-3 shrink-0" />
            <span className="truncate">{[listing.suburb, listing.city].filter(Boolean).join(", ")}</span>
            {listing.distanceKm != null && (
              <span className="ml-auto shrink-0 font-medium text-primary/80">
                {formatDistance(listing.distanceKm)}
              </span>
            )}
          </div>

          {/* 5. Price level */}
          {priceLevel && (
            <p className={`text-[11px] font-semibold ${PRICE_COLOR[priceLevel] ?? "text-muted-foreground"}`}>
              {priceLevel} · {PRICE_LABEL[priceLevel] ?? priceLevel}
            </p>
          )}

          {/* 6. Service badges */}
          {rd && (rd.dineInAvailable || rd.takeawayAvailable || rd.deliveryAvailable) && (
            <div className="flex flex-wrap gap-1 mt-auto pt-1">
              {rd.dineInAvailable && (
                <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-100">
                  Dine-in
                </span>
              )}
              {rd.takeawayAvailable && (
                <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-100">
                  Takeaway
                </span>
              )}
              {rd.deliveryAvailable && (
                <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-green-50 text-green-700 border border-green-100">
                  Delivery
                </span>
              )}
            </div>
          )}
        </div>

        {/* Footer: actions */}
        <div className="px-3 pb-3 pt-2 flex items-center justify-between gap-2 border-t">
          {rd?.menuUrl ? (
            <a
              href={rd.menuUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={e => e.stopPropagation()}
              className="inline-flex items-center gap-1 text-xs text-primary hover:underline font-medium shrink-0"
            >
              <ExternalLink className="w-3 h-3" /> Menu
            </a>
          ) : (
            <span />
          )}
          <div className="flex items-center gap-1.5">
            <ShareButton listingId={listing.id} title={listing.title} description={listing.categoryName} />
            <a
              href={formatWhatsApp(listing.whatsappNumber ?? "")}
              target="_blank"
              rel="noopener noreferrer"
              onClick={e => e.stopPropagation()}
            >
              <Button
                size="sm"
                className="bg-[#25D366] hover:bg-[#1ebe5d] text-white text-xs px-2.5 h-7 flex items-center gap-1 shrink-0"
              >
                <MessageCircle className="w-3 h-3" /> WhatsApp
              </Button>
            </a>
          </div>
        </div>
    </div>
  );
}
