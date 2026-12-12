import { useLocation } from "wouter";
import { MapPin, MessageCircle, ShieldCheck, Briefcase, Wifi, Building } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ShareButton } from "@/components/share-button";

function formatDistance(km: number): string {
  return km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`;
}

export interface JobListing {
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
  priceType?: string;
  priceAmount?: number | string | null;
  distanceKm?: number | null;
  jobDetails?: {
    jobType?: string | null;
    salaryRange?: string | null;
    remoteOrOnsite?: string | null;
    experienceRequired?: string | null;
  } | null;
}

function formatWhatsApp(number: string) {
  const clean = number.replace(/\D/g, "");
  const withCode = clean.startsWith("27") ? clean : clean.startsWith("0") ? `27${clean.slice(1)}` : `27${clean}`;
  return `https://wa.me/${withCode}`;
}

const JOB_TYPE_COLORS: Record<string, string> = {
  "Full-time": "bg-blue-50 text-blue-700 border-blue-100",
  "Part-time": "bg-sky-50 text-sky-700 border-sky-100",
  "Freelance": "bg-purple-50 text-purple-700 border-purple-100",
  "Contract": "bg-orange-50 text-orange-700 border-orange-100",
  "Internship": "bg-green-50 text-green-700 border-green-100",
  "Temporary": "bg-amber-50 text-amber-700 border-amber-100",
};

export function JobCard({ listing }: { listing: JobListing }) {
  const [, navigate] = useLocation();
  const jd = listing.jobDetails;
  const jobTypeColor = jd?.jobType ? (JOB_TYPE_COLORS[jd.jobType] ?? "bg-amber-50 text-amber-700 border-amber-100") : "";
  const isRemote = jd?.remoteOrOnsite === "Remote" || jd?.remoteOrOnsite === "Hybrid";

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => navigate(`/listing/${listing.id}`)}
      onKeyDown={e => e.key === "Enter" && navigate(`/listing/${listing.id}`)}
      className="group bg-card border rounded-xl overflow-hidden hover:shadow-lg hover:border-amber-300 transition-all h-full flex flex-col cursor-pointer"
    >
      {/* Image placeholder */}
      <div className="relative bg-gradient-to-br from-amber-50 via-yellow-50 to-amber-100 aspect-[4/3] shrink-0 flex items-center justify-center overflow-hidden">
        <Briefcase className="w-14 h-14 text-amber-200" />

        {/* Top-left: promoted */}
        <div className="absolute top-2 left-2 flex flex-col gap-1">
          {listing.isPromoted && (
            <span className="bg-primary text-primary-foreground text-[10px] font-bold px-1.5 py-0.5 rounded w-fit">
              Promoted
            </span>
          )}
        </div>

        {/* Top-right: verified + remote badge */}
        <div className="absolute top-2 right-2 flex flex-col gap-1 items-end">
          {listing.ownerIsVerified && (
            <span className="bg-emerald-600 text-white text-[10px] font-semibold px-1.5 py-0.5 rounded flex items-center gap-0.5 w-fit">
              <ShieldCheck className="w-2.5 h-2.5" /> Verified
            </span>
          )}
          {isRemote && (
            <span className="bg-violet-600 text-white text-[10px] font-semibold px-1.5 py-0.5 rounded flex items-center gap-0.5 w-fit">
              <Wifi className="w-2.5 h-2.5" /> {jd?.remoteOrOnsite}
            </span>
          )}
        </div>

        {/* Bottom: salary */}
        {jd?.salaryRange && (
          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent px-3 py-2">
            <span className="text-white text-[10px] font-semibold flex items-center gap-1">
              R {jd.salaryRange}
            </span>
          </div>
        )}
      </div>

      {/* Body */}
      <div className="p-3 flex flex-col flex-1 gap-1.5 min-w-0">
        {/* Category */}
        {listing.categoryName && (
          <span className="text-[10px] font-semibold text-amber-600 uppercase tracking-wide truncate">
            {listing.categoryName}
          </span>
        )}

        {/* Title */}
        <h3 className="font-semibold text-sm leading-snug group-hover:text-amber-700 transition-colors line-clamp-2">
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

        {/* Work type */}
        {jd?.remoteOrOnsite && !isRemote && (
          <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
            <Building className="w-3 h-3 shrink-0 text-amber-500" />
            <span>{jd.remoteOrOnsite}</span>
          </div>
        )}

        {/* Job type badge */}
        {jd?.jobType && (
          <div className="flex items-center gap-1.5 mt-auto pt-1">
            <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full border ${jobTypeColor}`}>
              {jd.jobType}
            </span>
            {jd.experienceRequired && (
              <span className="text-[10px] text-muted-foreground truncate">{jd.experienceRequired} exp.</span>
            )}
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
            <MessageCircle className="w-3 h-3" /> Apply
          </Button>
        </a>
      </div>
    </div>
  );
}
