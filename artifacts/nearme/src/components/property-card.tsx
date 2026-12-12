import { useLocation } from "wouter";
import { MapPin, MessageCircle, ShieldCheck, BedDouble, Bath, Car, PawPrint } from "lucide-react";
import { CategoryIcon } from "@/components/category-icon";
import { Button } from "@/components/ui/button";
import { ShareButton } from "@/components/share-button";

function formatDistance(km: number): string {
  return km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`;
}

export interface PropertyListing {
  id: number;
  title: string;
  categoryName?: string;
  categoryIcon?: string;
  suburb?: string;
  city?: string;
  province?: string;
  whatsappNumber?: string;
  priceType?: string;
  priceAmount?: string | number | null;
  isPromoted?: boolean;
  ownerIsVerified?: boolean;
  distanceKm?: number | null;
  propertyDetails?: {
    propertyType?: string | null;
    bedrooms?: number | null;
    bathrooms?: number | null;
    rentOrSale?: string | null;
    furnished?: boolean | null;
    parkingAvailable?: boolean | null;
    petFriendly?: boolean | null;
    deposit?: string | null;
  } | null;
}

function formatWhatsApp(number: string) {
  const clean = number.replace(/\D/g, "");
  const withCode = clean.startsWith("27") ? clean : clean.startsWith("0") ? `27${clean.slice(1)}` : `27${clean}`;
  return `https://wa.me/${withCode}`;
}

function formatPrice(priceType?: string, priceAmount?: string | number | null) {
  if (!priceAmount || priceType === "CONTACT" || priceType === "QUOTE") return null;
  const amount = Number(priceAmount);
  if (isNaN(amount)) return null;
  return `R ${amount.toLocaleString("en-ZA")}`;
}

export function PropertyCard({ listing }: { listing: PropertyListing }) {
  const [, navigate] = useLocation();
  const pd = listing.propertyDetails;
  const isRent = pd?.rentOrSale !== "SALE";
  const price = formatPrice(listing.priceType, listing.priceAmount);

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => navigate(`/listing/${listing.id}`)}
      onKeyDown={e => e.key === "Enter" && navigate(`/listing/${listing.id}`)}
      className="group bg-card border rounded-xl overflow-hidden hover:shadow-lg hover:border-primary/40 transition-all h-full flex flex-col cursor-pointer"
    >
      {/* Image area */}
      <div className="relative bg-muted aspect-[4/3] shrink-0 flex items-center justify-center overflow-hidden">
        <CategoryIcon name={listing.categoryIcon ?? "Home"} className="w-14 h-14 text-muted-foreground/15" />

        {/* Top-left: promo / verified */}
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

        {/* Top-right: rent/sale badge */}
        <span className={`absolute top-2 right-2 text-[10px] font-bold px-2 py-0.5 rounded-full ${
          isRent ? "bg-blue-500 text-white" : "bg-amber-500 text-white"
        }`}>
          {isRent ? "To Rent" : "For Sale"}
        </span>

        {/* Bottom: price overlay */}
        {price && (
          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent px-3 py-2">
            <span className="text-white font-bold text-sm">
              {price}{isRent ? <span className="text-white/70 font-normal text-xs">/mo</span> : ""}
            </span>
          </div>
        )}
      </div>

      {/* Body */}
      <div className="p-3 flex flex-col flex-1 gap-1 min-w-0">
        {/* Title */}
        <h3 className="font-semibold text-sm leading-snug group-hover:text-primary transition-colors line-clamp-2">
          {listing.title}
        </h3>

        {/* Property type */}
        {(pd?.propertyType || listing.categoryName) && (
          <p className="text-[11px] text-muted-foreground flex items-center gap-1 min-w-0">
            <CategoryIcon name={listing.categoryIcon ?? "Home"} className="w-3 h-3 text-primary shrink-0" />
            <span className="truncate">{pd?.propertyType || listing.categoryName}</span>
          </p>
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

        {/* Bedrooms / Bathrooms */}
        {pd && (pd.bedrooms != null || pd.bathrooms != null) && (
          <div className="flex items-center gap-3 mt-auto pt-1">
            {pd.bedrooms != null && (
              <span className="flex items-center gap-1 text-[11px] text-muted-foreground font-medium">
                <BedDouble className="w-3 h-3 text-primary" />
                {pd.bedrooms === 0 ? "Studio" : `${pd.bedrooms} bed${pd.bedrooms !== 1 ? "s" : ""}`}
              </span>
            )}
            {pd.bathrooms != null && (
              <span className="flex items-center gap-1 text-[11px] text-muted-foreground font-medium">
                <Bath className="w-3 h-3 text-primary" />
                {pd.bathrooms} bath{pd.bathrooms !== 1 ? "s" : ""}
              </span>
            )}
          </div>
        )}

        {/* Extra badges */}
        {pd && (pd.furnished || pd.parkingAvailable || pd.petFriendly) && (
          <div className="flex flex-wrap gap-1 pt-1">
            {pd.furnished && (
              <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-100">
                Furnished
              </span>
            )}
            {pd.parkingAvailable && (
              <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-slate-50 text-slate-600 border border-slate-100 flex items-center gap-0.5">
                <Car className="w-2.5 h-2.5" /> Parking
              </span>
            )}
            {pd.petFriendly && (
              <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-green-50 text-green-700 border border-green-100 flex items-center gap-0.5">
                <PawPrint className="w-2.5 h-2.5" /> Pet-friendly
              </span>
            )}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="px-3 pb-3 pt-2 flex items-center justify-between gap-2 border-t">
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
  );
}
