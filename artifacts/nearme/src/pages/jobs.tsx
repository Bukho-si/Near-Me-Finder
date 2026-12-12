import { Layout } from "@/components/layout";
import { useGetListings, useGetCategoryStats } from "@workspace/api-client-react";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, MapPin, Briefcase, X, Shield, SlidersHorizontal } from "lucide-react";
import { JobCard, type JobListing } from "@/components/job-card";
import { CategoryIcon } from "@/components/category-icon";
import { Skeleton } from "@/components/ui/skeleton";
import { Link, useSearch } from "wouter";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { FilterChips, SortSelect, PriceRangeInputs, SORT_JOBS, buildSortOptions, type Chip } from "@/components/filter-chips";
import { useUserLocation } from "@/context/location";

const JOB_TYPES    = ["Full-time", "Part-time", "Freelance", "Contract", "Internship", "Temporary"];
const REMOTE_OPTIONS = ["Onsite", "Remote", "Hybrid"];

export default function Jobs() {
  const searchString = useSearch();
  const params = new URLSearchParams(searchString);
  const { coords } = useUserLocation();

  const [search, setSearch]                         = useState(params.get("search") || "");
  const [city, setCity]                             = useState(params.get("city") || "");
  const [selectedCategory, setSelectedCategory]     = useState<number | null>(
    params.get("category") ? parseInt(params.get("category")!) : null
  );
  const [selectedJobType, setSelectedJobType]       = useState<string | null>(null);
  const [selectedRemote, setSelectedRemote]         = useState<string | null>(null);
  const [verifiedOnly, setVerifiedOnly]             = useState(false);
  const [minSalary, setMinSalary]                   = useState("");
  const [maxSalary, setMaxSalary]                   = useState("");
  const [sortBy, setSortBy]                         = useState("newest");
  const [searchInput, setSearchInput]               = useState(params.get("search") || "");
  const [cityInput, setCityInput]                   = useState(params.get("city") || "");
  const [sheetOpen, setSheetOpen]                   = useState(false);

  const { data: listingsData, isLoading } = useGetListings({
    vertical:     "JOBS" as any,
    status:       "ACTIVE" as any,
    categoryId:   selectedCategory ?? undefined,
    search:       search || undefined,
    city:         city || undefined,
    sortBy:       sortBy as any,
    verifiedOnly: verifiedOnly || undefined,
    minPrice:     minSalary ? parseFloat(minSalary) : undefined,
    maxPrice:     maxSalary ? parseFloat(maxSalary) : undefined,
    lat:          coords?.lat,
    lng:          coords?.lng,
    limit:        48,
  } as any);

  const { data: categoryStats, isLoading: isCategoriesLoading } = useGetCategoryStats({ vertical: "JOBS" as any });

  const allListings: JobListing[] = (listingsData?.listings ?? []) as any[];

  const filtered = allListings.filter(l => {
    const jd = (l as any).jobDetails;
    if (selectedJobType && jd?.jobType !== selectedJobType)       return false;
    if (selectedRemote  && jd?.remoteOrOnsite !== selectedRemote) return false;
    return true;
  });

  const handleSearch = (e: React.FormEvent) => { e.preventDefault(); setSearch(searchInput); setCity(cityInput); };

  const clearFilters = () => {
    setSearch(""); setCity(""); setSearchInput(""); setCityInput("");
    setSelectedCategory(null); setSelectedJobType(null); setSelectedRemote(null);
    setVerifiedOnly(false); setMinSalary(""); setMaxSalary(""); setSortBy("newest");
  };

  const chips: Chip[] = [
    ...(search            ? [{ label: `"${search}"`,           onRemove: () => { setSearch(""); setSearchInput(""); } }]  : []),
    ...(city              ? [{ label: city,                    onRemove: () => { setCity(""); setCityInput(""); } }]       : []),
    ...(selectedCategory && categoryStats
      ? [{ label: categoryStats.find(c => c.categoryId === selectedCategory)?.categoryName || "Category", onRemove: () => setSelectedCategory(null) }]
      : []),
    ...(selectedJobType   ? [{ label: selectedJobType,         onRemove: () => setSelectedJobType(null) }]                : []),
    ...(selectedRemote    ? [{ label: selectedRemote,          onRemove: () => setSelectedRemote(null) }]                 : []),
    ...(verifiedOnly      ? [{ label: "Verified employers",    onRemove: () => setVerifiedOnly(false) }]                  : []),
    ...(minSalary         ? [{ label: `From R${minSalary}`,    onRemove: () => setMinSalary("") }]                        : []),
    ...(maxSalary         ? [{ label: `Up to R${maxSalary}`,   onRemove: () => setMaxSalary("") }]                        : []),
  ];
  const hasActiveFilters = chips.length > 0;

  const SidebarContent = () => (
    <div className="space-y-6">
      <div>
        <h3 className="font-semibold text-sm mb-3 flex items-center gap-1.5">
          <SlidersHorizontal className="w-3.5 h-3.5 text-amber-600" /> Category
        </h3>
        {isCategoriesLoading ? (
          <div className="space-y-2">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-8 rounded-lg" />)}</div>
        ) : (
          <div className="space-y-1">
            <button onClick={() => setSelectedCategory(null)}
              className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${!selectedCategory ? "bg-amber-50 text-amber-700 font-semibold" : "hover:bg-muted text-muted-foreground"}`}>
              All categories
            </button>
            {categoryStats?.map(cat => (
              <button key={cat.categoryId}
                onClick={() => setSelectedCategory(cat.categoryId === selectedCategory ? null : cat.categoryId)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors ${selectedCategory === cat.categoryId ? "bg-amber-50 text-amber-700 font-semibold" : "hover:bg-muted text-muted-foreground"}`}>
                <CategoryIcon name={cat.categoryIcon} className="w-4 h-4 shrink-0" />
                <span className="flex-1 text-left truncate">{cat.categoryName}</span>
                <span className="text-xs tabular-nums">{cat.listingCount}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div>
        <h3 className="font-semibold text-sm mb-3">Job Type</h3>
        <div className="space-y-1">
          {JOB_TYPES.map(type => (
            <button key={type}
              onClick={() => setSelectedJobType(selectedJobType === type ? null : type)}
              className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${selectedJobType === type ? "bg-amber-50 text-amber-700 font-semibold" : "hover:bg-muted text-muted-foreground"}`}>
              {type}
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="font-semibold text-sm mb-3">Work Location</h3>
        <div className="space-y-1">
          {REMOTE_OPTIONS.map(opt => (
            <button key={opt}
              onClick={() => setSelectedRemote(selectedRemote === opt ? null : opt)}
              className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${selectedRemote === opt ? "bg-amber-50 text-amber-700 font-semibold" : "hover:bg-muted text-muted-foreground"}`}>
              {opt}
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="font-semibold text-sm mb-3">Salary Range (R/month)</h3>
        <PriceRangeInputs min={minSalary} max={maxSalary}
          onMinChange={setMinSalary} onMaxChange={setMaxSalary}
          placeholder={["Min salary", "Max salary"]} />
      </div>

      <label className="flex items-center gap-2.5 cursor-pointer">
        <input type="checkbox" checked={verifiedOnly} onChange={e => setVerifiedOnly(e.target.checked)} className="rounded border-border" />
        <span className="text-sm font-medium">Verified employers only</span>
      </label>

      {hasActiveFilters && (
        <Button variant="ghost" size="sm" onClick={clearFilters} className="w-full gap-2 text-muted-foreground">
          <X className="w-3.5 h-3.5" /> Clear all filters
        </Button>
      )}
    </div>
  );

  return (
    <Layout>
      <div className="bg-gradient-to-b from-amber-50/80 to-background border-b">
        <div className="container mx-auto px-4 py-10 md:py-14">
          <div className="inline-flex items-center gap-1.5 bg-amber-100 text-amber-700 px-3 py-1 rounded-full text-xs font-semibold mb-4 uppercase tracking-wide">
            <Briefcase className="w-3.5 h-3.5" /> Jobs in South Africa
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold mb-3">Find jobs near you</h1>
          <p className="text-muted-foreground max-w-xl mb-5">
            Browse local job opportunities across South Africa — from full-time positions to freelance and part-time work.
          </p>
          <div className="inline-flex items-start gap-2 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mb-6 max-w-xl">
            <Shield className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-500" />
            <span><strong>Safety:</strong> Never pay upfront to apply for a job. Report suspicious listings immediately.</span>
          </div>

          <form onSubmit={handleSearch} className="max-w-2xl bg-card p-2 rounded-xl shadow border flex flex-col sm:flex-row gap-2">
            <div className="flex-1 flex items-center relative">
              <Search className="w-4 h-4 absolute left-3 text-muted-foreground pointer-events-none" />
              <Input value={searchInput} onChange={e => setSearchInput(e.target.value)}
                placeholder="Job title, skill, or keyword" className="pl-9 border-0 shadow-none focus-visible:ring-0" />
            </div>
            <div className="hidden sm:block w-px bg-border my-1" />
            <div className="flex-1 flex items-center relative">
              <MapPin className="w-4 h-4 absolute left-3 text-muted-foreground pointer-events-none" />
              <Input value={cityInput} onChange={e => setCityInput(e.target.value)}
                placeholder="City or suburb" className="pl-9 border-0 shadow-none focus-visible:ring-0" />
            </div>
            <Button type="submit" className="w-full sm:w-auto px-6">Search</Button>
          </form>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center gap-3 mb-4 lg:hidden">
          <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" size="sm" className="gap-2">
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Filters
                {hasActiveFilters && (
                  <span className="bg-amber-600 text-white rounded-full text-[10px] w-4 h-4 flex items-center justify-center font-bold">
                    {chips.length}
                  </span>
                )}
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-80 overflow-y-auto">
              <SheetHeader className="mb-5"><SheetTitle>Filters</SheetTitle></SheetHeader>
              <SidebarContent />
            </SheetContent>
          </Sheet>
          <SortSelect value={sortBy} options={buildSortOptions(SORT_JOBS, !!coords)} onChange={v => setSortBy(v)} />
        </div>

        <div className="flex flex-col md:flex-row gap-8">
          <aside className="hidden lg:block md:w-56 shrink-0">
            <div className="md:sticky md:top-6">
              <SidebarContent />
            </div>
          </aside>

          <main className="flex-1 min-w-0">
            <FilterChips chips={chips} onClearAll={clearFilters} />

            <div className="flex items-center justify-between mb-5 flex-wrap gap-2">
              <p className="text-sm text-muted-foreground">
                {isLoading ? "Loading…" : `${filtered.length} job${filtered.length !== 1 ? "s" : ""} found`}
              </p>
              <div className="flex items-center gap-2">
                <div className="hidden lg:block">
                  <SortSelect value={sortBy} options={buildSortOptions(SORT_JOBS, !!coords)} onChange={v => setSortBy(v)} />
                </div>
                <Link href="/list">
                  <Button size="sm" variant="outline" className="gap-2">
                    <Briefcase className="w-3.5 h-3.5" /> Post a job
                  </Button>
                </Link>
              </div>
            </div>

            {isLoading ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {Array.from({ length: 9 }).map((_, i) => <Skeleton key={i} className="h-64 w-full rounded-xl" />)}
              </div>
            ) : filtered.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {filtered.map(listing => <JobCard key={listing.id} listing={listing} />)}
              </div>
            ) : (
              <div className="py-16 text-center border border-dashed rounded-xl">
                <Briefcase className="w-10 h-10 mx-auto text-muted-foreground/30 mb-3" />
                <p className="font-medium text-muted-foreground mb-1">No jobs found</p>
                <p className="text-sm text-muted-foreground mb-4">
                  {hasActiveFilters ? "Try adjusting your filters or clearing them to see more results." : "Try adjusting your filters or be the first to post!"}
                </p>
                <div className="flex gap-3 justify-center flex-wrap">
                  {hasActiveFilters && <Button variant="outline" size="sm" onClick={clearFilters}>Clear filters</Button>}
                  <Link href="/list"><Button variant={hasActiveFilters ? "ghost" : "outline"} size="sm">Post a job</Button></Link>
                </div>
              </div>
            )}
          </main>
        </div>
      </div>
    </Layout>
  );
}
