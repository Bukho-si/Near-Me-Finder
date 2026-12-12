import { Listing } from "@workspace/api-client-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useLocation } from "wouter";
import { Star, MapPin, MessageCircle, ShieldCheck, Tag } from "lucide-react";
import { CategoryIcon } from "@/components/category-icon";
import { ShareButton } from "@/components/share-button";

function formatDistance(km: number): string {
  return km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`;
}

function formatWhatsApp(number: string) {
  const clean = number.replace(/\D/g, "");
  const withCode = clean.startsWith("27") ? clean : clean.startsWith("0") ? `27${clean.slice(1)}` : `27${clean}`;
  return `https://wa.me/${withCode}`;
}

function PriceLabel({ listing }: { listing: Listing }) {
  if (listing.priceType === "FREE") return <span className="text-green-600 font-bold text-lg">Free</span>;
  if (listing.priceType === "CONTACT") return <span className="text-muted-foreground font-medium text-sm">Contact for price</span>;
  if (listing.priceType === "QUOTE") return <span className="text-amber-600 font-semibold">Get a quote</span>;
  const amount = `R ${Number(listing.priceAmount || 0).toLocaleString()}`;
  if (listing.priceType === "FROM") return (
    <div className="flex flex-col leading-none">
      <span className="text-[10px] text-muted-foreground font-normal">from</span>
      <span className="text-lg font-extrabold text-foreground">{amount}</span>
    </div>
  );
  return <span className="text-lg font-extrabold text-foreground">{amount}</span>;
}

function parseCondition(description: string): { condition: string | null; body: string } {
  const match = description.match(/^Condition:\s*(New|Used|Refurbished|Service)\n/i);
  if (match) return { condition: match[1], body: description.slice(match[0].length).trim() };
  return { condition: null, body: description };
}

const conditionColor: Record<string, string> = {
  New: "bg-green-100 text-green-800",
  Used: "bg-amber-100 text-amber-700",
  Refurbished: "bg-blue-100 text-blue-700",
  Service: "bg-purple-100 text-purple-700",
};

export function DealCard({ listing }: { listing: Listing }) {
  const { condition } = parseCondition(listing.description);
  const [, navigate] = useLocation();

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
          <CategoryIcon name={listing.categoryIcon} className="w-16 h-16 text-muted-foreground/20" />

          {/* Top-left badges */}
          <div className="absolute top-2 left-2 flex flex-wrap gap-1">
            {listing.isPromoted && (
              <span className="bg-primary text-primary-foreground text-[10px] font-bold px-1.5 py-0.5 rounded">
                Promoted
              </span>
            )}
            {listing.ownerIsVerified && (
              <span className="bg-emerald-600 text-white text-[10px] font-semibold px-1.5 py-0.5 rounded flex items-center gap-0.5">
                <ShieldCheck className="w-2.5 h-2.5" /> Verified
              </span>
            )}
          </div>

          {/* Condition badge */}
          {condition && (
            <span className={`absolute top-2 right-2 text-[10px] font-bold px-1.5 py-0.5 rounded ${conditionColor[condition] ?? "bg-muted text-muted-foreground"}`}>
              {condition}
            </span>
          )}

          {/* Rating */}
          {Number(listing.ratingAverage) > 0 && (
            <div className="absolute bottom-2 right-2 flex items-center gap-0.5 bg-black/60 text-white text-[10px] font-semibold px-1.5 py-0.5 rounded-full">
              <Star className="w-2.5 h-2.5 fill-current text-amber-400" />
              {Number(listing.ratingAverage).toFixed(1)}
            </div>
          )}
        </div>

        {/* Body */}
        <div className="p-3 flex flex-col flex-1 gap-1.5 min-w-0">
          {/* Category chip */}
          {listing.categoryName && (
            <span className="inline-flex items-center gap-1 text-[10px] font-medium text-primary bg-primary/8 px-2 py-0.5 rounded w-fit">
              <Tag className="w-2.5 h-2.5" /> {listing.categoryName}
            </span>
          )}

          {/* Title */}
          <h3 className="font-semibold text-sm leading-snug group-hover:text-primary transition-colors line-clamp-2">
            {listing.title}
          </h3>

          {/* Location */}
          <div className="flex items-center text-xs text-muted-foreground gap-1 mt-auto pt-1">
            <MapPin className="w-3 h-3 shrink-0" />
            <span className="truncate">{listing.suburb}, {listing.city}</span>
            {listing.distanceKm != null && (
              <span className="ml-auto shrink-0 font-medium text-primary/80">
                {formatDistance(listing.distanceKm)}
              </span>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-3 pb-3 flex items-end justify-between gap-2 border-t pt-2">
          <PriceLabel listing={listing} />
          <div className="flex items-center gap-1.5">
            <ShareButton listingId={listing.id} title={listing.title} description={listing.description} />
            <a
              href={formatWhatsApp(listing.whatsappNumber)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={e => e.stopPropagation()}
            >
              <Button
                size="sm"
                className="bg-[#25D366] hover:bg-[#1ebe5d] text-white text-xs px-2.5 h-8 flex items-center gap-1 shrink-0"
              >
                <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
              </Button>
            </a>
          </div>
        </div>
      </div>
  );
}
