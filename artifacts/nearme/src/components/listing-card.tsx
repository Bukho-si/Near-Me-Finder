import { Listing } from "@workspace/api-client-react";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { Star, MapPin, MessageCircle, ShieldCheck } from "lucide-react";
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
  if (listing.priceType === "FREE") return <span className="text-green-600 font-semibold">Free</span>;
  if (listing.priceType === "CONTACT") return <span className="text-muted-foreground font-medium text-sm">Contact for price</span>;
  if (listing.priceType === "QUOTE") return <span className="text-amber-600 font-semibold">Get a quote</span>;
  if (listing.priceType === "FROM") return (
    <span className="font-semibold">
      <span className="text-muted-foreground text-xs font-normal mr-0.5">From</span>
      R {Number(listing.priceAmount || 0).toLocaleString()}
    </span>
  );
  return <span className="font-semibold">R {Number(listing.priceAmount || 0).toLocaleString()}</span>;
}

export function ListingCard({ listing }: { listing: Listing }) {
  return (
    <Card className="overflow-hidden transition-all border group h-full flex flex-col hover:shadow-md hover:border-primary/30">
      {/* Image placeholder */}
      <div className="aspect-[4/3] bg-muted relative shrink-0">
        <div className="absolute inset-0 flex items-center justify-center">
          <CategoryIcon name={listing.categoryIcon} className="w-14 h-14 text-muted-foreground/25" />
        </div>
        <div className="absolute top-2 left-2 flex gap-1.5 flex-wrap">
          {listing.isPromoted && (
            <Badge className="bg-primary text-primary-foreground text-[10px] px-1.5 py-0.5">Promoted</Badge>
          )}
          {listing.ownerIsVerified && (
            <Badge className="bg-emerald-600 text-white text-[10px] px-1.5 py-0.5 flex items-center gap-0.5">
              <ShieldCheck className="w-2.5 h-2.5" /> Verified
            </Badge>
          )}
        </div>
        <Badge variant="secondary" className="absolute top-2 right-2 text-[10px] px-1.5 py-0.5 bg-white/80 dark:bg-black/60 backdrop-blur-sm">
          {listing.vertical}
        </Badge>
      </div>

      <CardContent className="p-4 flex-1 min-w-0">
        {/* Title + rating */}
        <div className="flex items-start justify-between gap-2 mb-1">
          <Link href={`/listing/${listing.id}`}>
            <h3 className="font-bold text-base leading-snug group-hover:text-primary transition-colors line-clamp-2 cursor-pointer">
              {listing.title}
            </h3>
          </Link>
          {Number(listing.ratingAverage) > 0 && (
            <div className="flex items-center gap-0.5 text-xs font-semibold bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 px-1.5 py-0.5 rounded shrink-0">
              <Star className="w-2.5 h-2.5 fill-current" />
              {Number(listing.ratingAverage).toFixed(1)}
            </div>
          )}
        </div>

        {/* Category chip */}
        {listing.categoryName && (
          <span className="inline-block text-[10px] text-muted-foreground bg-muted px-2 py-0.5 rounded mb-2">
            {listing.categoryName}
          </span>
        )}

        {/* Location */}
        <div className="flex items-center text-xs text-muted-foreground gap-1">
          <MapPin className="w-3 h-3 shrink-0" />
          <span className="truncate">{listing.suburb}, {listing.city}</span>
          {listing.distanceKm != null && (
            <span className="ml-auto shrink-0 font-medium text-primary/80">
              {formatDistance(listing.distanceKm)}
            </span>
          )}
        </div>
      </CardContent>

      <CardFooter className="p-4 pt-0 flex items-center justify-between gap-2 border-t mt-2">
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
              className="bg-[#25D366] hover:bg-[#1ebe5d] text-white text-xs px-2.5 py-1.5 h-auto flex items-center gap-1"
            >
              <MessageCircle className="w-3 h-3" />
              WhatsApp
            </Button>
          </a>
        </div>
      </CardFooter>
    </Card>
  );
}
