import { Layout } from "@/components/layout";
import { useGetListings, useGetCategoryStats } from "@workspace/api-client-react";
import { useState, useMemo } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, MapPin, X, SlidersHorizontal, Dumbbell, Sun, Users } from "lucide-react";
import { ActivityCard, type ActivityListing } from "@/components/activity-card";
import { CategoryIcon } from "@/components/category-icon";
import { Skeleton } from "@/components/ui/skeleton";
import { Link, useSearch } from "wouter";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { FilterChips, NEAREST_SORT, type Chip } from "@/components/filter-chips";
import { useUserLocation } from "@/context/location";

const SORT_ACTIVITIES_BASE = [
  { value: "recommended", label: "Recommended" },
  { value: "newest",      label: "Newest first" },
];

export default function Activities() {
  const searchString = useSearch();
  const params = new URLSearchParams(searchString);
  const { coords } = useUserLocation();

  const [search, setSearch]             = useState(params.get("search") || "");
  const [city, setCity]                 = useState(params.get("city") || "");
  const [searchInput, setSearchInput]   = useState(params.get("search") || "");
  const [cityInput, setCityInput]       = useState(params.get("city") || "");
  const [selectedCategory, setSelectedCategory] = useState<number | null>(
    params.get("category") ? parseInt(params.get("category")!) : null
  );
  const [freeOnly, setFreeOnly]               = useState(false);
  const [indoorOutdoor, setIndoorOutdoor]     = useState<"Indoor" | "Outdoor" | null>(null);
  const [groupOrSolo, setGroupOrSolo]         = useState<"Group" | "Solo" | null>(null);
  const [skillLevel, setSkillLevel]           = useState<string | null>(null);
  const [verifiedOnly, setVerifiedOnly]       = useState(false);
  const [sortBy, setSortBy]                   = useState("recommended");
  const [sheetOpen, setSheetOpen]             = useState(false);

  const { data: listingsData, isLoading } = useGetListings({
    vertical:     "SPORTS_ACTIVITIES" as any,
    status:       "ACTIVE" as any,
    categoryId:   selectedCategory ?? undefined,
    search:       search || undefined,
    city:         city || undefined,
    sortBy:       sortBy as any,
    verifiedOnly: verifiedOnly || undefined,
    lat:          coords?.lat,
    lng:          coords?.lng,
    limit:        60,
  } as any);

  const { data: categoryStats, isLoading: isCategoriesLoading } = useGetCategoryStats({ vertical: "SPORTS_ACTIVITIES" as any });

  const allListings: ActivityListing[] = (listingsData?.listings ?? []) as any[];

  const filtered = useMemo(() => {
    return allListings.filter(l => {
      const ad = (l as any).activityDetails;
      if (freeOnly && ad?.freeOrPaid !== "Free") return false;
      if (indoorOutdoor && ad?.indoorOutdoor !== indoorOutdoor) return false;
      if (groupOrSolo && ad?.groupOrSolo !== groupOrSolo) return false;
      if (skillLevel && ad?.skillLevel !== skillLevel) return false;
      return true;
    });
  }, [allListings, freeOnly, indoorOutdoor, groupOrSolo, skillLevel]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearch(searchInput);
    setCity(cityInput);
  };

  const clearFilters = () => {
    setSearch(""); setCity(""); setSearchInput(""); setCityInput("");
    setSelectedCategory(null); setFreeOnly(false); setIndoorOutdoor(null);
    setGroupOrSolo(null); setSkillLevel(null); setVerifiedOnly(false);
    setSortBy("recommended");
  };

  const chips: Chip[] = [
    ...(search ? [{ label: `"${search}"`, onRemove: () => { setSearch(""); setSearchInput(""); } }] : []),
    ...(city   ? [{ label: city,          onRemove: () => { setCity(""); setCityInput(""); } }]  : []),
    ...(selectedCategory && categoryStats
      ? [{ label: categoryStats.find(c => c.categoryId === selectedCategory)?.categoryName || "Category", onRemove: () => setSelectedCategory(null) }]
      : []),
    ...(freeOnly      ? [{ label: "Free only",      onRemove: () => setFreeOnly(false) }]    : []),
    ...(indoorOutdoor ? [{ label: indoorOutdoor,     onRemove: () => setIndoorOutdoor(null) }] : []),
    ...(groupOrSolo   ? [{ label: groupOrSolo,       onRemove: () => setGroupOrSolo(null) }]  : []),
    ...(skillLevel    ? [{ label: skillLevel,         onRemove: () => setSkillLevel(null) }]   : []),
    ...(verifiedOnly  ? [{ label: "Verified only",   onRemove: () => setVerifiedOnly(false) }] : []),
  ];
  const hasFilters = chips.length > 0;

  const FilterContent = () => (
    <div className="space-y-5">
      <div className="space-y-2">
        <label className="text-sm font-semibold">Skill level</label>
        <div className="flex flex-wrap gap-1.5">
          <button onClick={() => setSkillLevel(null)}
            className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
              !skillLevel ? "bg-green-600 text-white border-green-600" : "bg-background border-border text-muted-foreground hover:border-green-300"
            }`}>Any level</button>
          {["Beginner", "Intermediate", "Advanced", "All levels"].map(lvl => (
            <button key={lvl} onClick={() => setSkillLevel(skillLevel === lvl ? null : lvl)}
              className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                skillLevel === lvl ? "bg-green-100 text-green-700 border-green-300" : "bg-background border-border text-muted-foreground hover:border-green-200 hover:text-green-600"
              }`}>{lvl}</button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <label className="text-sm font-semibold">Admission</label>
        <div className="flex gap-2">
          <button onClick={() => setFreeOnly(!freeOnly)}
            className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
              freeOnly ? "bg-emerald-100 text-emerald-700 border-emerald-300" : "bg-background border-border text-muted-foreground hover:border-emerald-200"
            }`}>Free activities only</button>
        </div>
      </div>

      <div className="space-y-2">
        <label className="text-sm font-semibold">Location type</label>
        <div className="flex gap-2">
          {(["Indoor", "Outdoor"] as const).map(opt => (
            <button key={opt} onClick={() => setIndoorOutdoor(indoorOutdoor === opt ? null : opt)}
              className={`px-3 py-1 rounded-full text-xs font-medium border flex items-center gap-1 transition-colors ${
                indoorOutdoor === opt ? "bg-green-100 text-green-700 border-green-300" : "bg-background border-border text-muted-foreground hover:border-green-200"
              }`}>
              {opt === "Outdoor" ? <Sun className="w-3 h-3" /> : <Dumbbell className="w-3 h-3" />}
              {opt}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <label className="text-sm font-semibold">Group or solo</label>
        <div className="flex gap-2">
          {(["Group", "Solo"] as const).map(opt => (
            <button key={opt} onClick={() => setGroupOrSolo(groupOrSolo === opt ? null : opt)}
              className={`px-3 py-1 rounded-full text-xs font-medium border flex items-center gap-1 transition-colors ${
                groupOrSolo === opt ? "bg-green-100 text-green-700 border-green-300" : "bg-background border-border text-muted-foreground hover:border-green-200"
              }`}>
              <Users className="w-3 h-3" />
              {opt}
            </button>
          ))}
        </div>
      </div>

      <label className="flex items-center gap-2.5 cursor-pointer">
        <input type="checkbox" checked={verifiedOnly} onChange={e => setVerifiedOnly(e.target.checked)} className="rounded border-border" />
        <span className="text-sm font-medium">Verified organizer only</span>
      </label>

      {hasFilters && (
        <Button variant="outline" className="w-full" onClick={clearFilters}>
          <X className="w-3.5 h-3.5 mr-1.5" /> Clear all filters
        </Button>
      )}
    </div>
  );

  return (
    <Layout>
      <div className="bg-gradient-to-b from-green-50 to-background border-b">
        <div className="container mx-auto px-4 py-12 md:py-16">
          <div className="max-w-2xl mx-auto text-center mb-8">
            <div className="inline-flex items-center gap-1.5 bg-green-100 text-green-700 px-3 py-1 rounded-full text-xs font-semibold mb-4 uppercase tracking-wide">
              <Dumbbell className="w-3.5 h-3.5" /> Sports &amp; Activities in South Africa
            </div>
            <h1 className="text-3xl md:text-4xl font-extrabold mb-3 tracking-tight">
              Find activities near you
            </h1>
            <p className="text-muted-foreground text-base">
              Discover soccer games, running clubs, gym groups, hiking, yoga, cycling, dance, fitness classes, and hobbies near you.
            </p>
          </div>

          <form onSubmit={handleSearch} className="max-w-2xl mx-auto bg-card p-2 rounded-xl shadow-md border flex flex-col sm:flex-row gap-2">
            <div className="flex-1 flex items-center relative">
              <Search className="w-4 h-4 absolute left-3 text-muted-foreground pointer-events-none" />
              <Input value={searchInput} onChange={e => setSearchInput(e.target.value)}
                placeholder="Search activities, clubs, sports..." className="pl-9 border-0 shadow-none focus-visible:ring-0" />
            </div>
            <div className="hidden sm:block w-px bg-border my-1.5" />
            <div className="flex-1 flex items-center relative">
              <MapPin className="w-4 h-4 absolute left-3 text-muted-foreground pointer-events-none" />
              <Input value={cityInput} onChange={e => setCityInput(e.target.value)}
                placeholder="City or suburb" className="pl-9 border-0 shadow-none focus-visible:ring-0" />
            </div>
            <Button type="submit" className="w-full sm:w-auto px-6 bg-green-600 hover:bg-green-700 text-white">Search</Button>
          </form>
        </div>
      </div>

      <div className="container mx-auto px-4 py-6">
        {/* Category chips */}
        <div className="mb-5">
          <div className="overflow-x-auto pb-1">
            <div className="flex gap-2 min-w-max">
              <button onClick={() => setSelectedCategory(null)}
                className={`h-8 px-4 rounded-full text-xs font-semibold transition-all border ${
                  !selectedCategory ? "bg-green-600 text-white border-green-600" : "bg-background border-border text-muted-foreground hover:border-green-300 hover:text-green-700"
                }`}>All activities</button>
              {isCategoriesLoading
                ? Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-8 w-24 rounded-full" />)
                : categoryStats?.map(cat => (
                  <button key={cat.categoryId}
                    onClick={() => setSelectedCategory(selectedCategory === cat.categoryId ? null : cat.categoryId)}
                    className={`h-8 px-3 rounded-full text-xs font-semibold transition-all border flex items-center gap-1.5 whitespace-nowrap ${
                      selectedCategory === cat.categoryId ? "bg-green-600 text-white border-green-600" : "bg-background border-border text-muted-foreground hover:border-green-300 hover:text-green-700"
                    }`}>
                    <CategoryIcon name={cat.categoryIcon} className="w-3 h-3" />
                    {cat.categoryName}
                    <span className="opacity-60">{cat.listingCount}</span>
                  </button>
                ))}
            </div>
          </div>
        </div>

        {/* Mobile filter trigger */}
        <div className="flex items-center gap-3 mb-4 lg:hidden">
          <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" size="sm" className="gap-2">
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Filters
                {hasFilters && (
                  <span className="bg-green-600 text-white rounded-full text-[10px] w-4 h-4 flex items-center justify-center font-bold">
                    {chips.length}
                  </span>
                )}
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-80 overflow-y-auto">
              <SheetHeader className="mb-5"><SheetTitle>Filters</SheetTitle></SheetHeader>
              <FilterContent />
            </SheetContent>
          </Sheet>
          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger className="h-9 text-sm w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {[...(coords ? [NEAREST_SORT] : []), ...SORT_ACTIVITIES_BASE].map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        <div className="flex gap-6">
          {/* Desktop sidebar */}
          <aside className="hidden lg:block w-52 shrink-0">
            <div className="sticky top-20 space-y-5">
              <div className="flex items-center justify-between">
                <p className="font-semibold text-sm flex items-center gap-1.5">
                  <SlidersHorizontal className="w-3.5 h-3.5" /> Filters
                </p>
                {hasFilters && <button onClick={clearFilters} className="text-xs text-muted-foreground hover:text-foreground">Clear all</button>}
              </div>
              <FilterContent />
            </div>
          </aside>

          <div className="flex-1 min-w-0">
            <FilterChips chips={chips} onClearAll={clearFilters} />

            <div className="flex items-center justify-between mb-5 flex-wrap gap-2">
              <h2 className="text-lg font-bold">
                {isLoading ? "Loading..." : `${filtered.length} activit${filtered.length !== 1 ? "ies" : "y"} found`}
              </h2>
              <div className="flex items-center gap-2">
                <div className="hidden lg:block">
                  <Select value={sortBy} onValueChange={setSortBy}>
                    <SelectTrigger className="h-9 text-sm w-44"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {[...(coords ? [NEAREST_SORT] : []), ...SORT_ACTIVITIES_BASE].map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <Link href="/list">
                  <Button size="sm" className="bg-green-600 hover:bg-green-700 text-white gap-1.5">
                    <Dumbbell className="w-3.5 h-3.5" /> Post an activity
                  </Button>
                </Link>
              </div>
            </div>

            {isLoading ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-64 w-full rounded-xl" />)}
              </div>
            ) : filtered.length === 0 ? (
              <div className="py-16 text-center border border-dashed rounded-2xl bg-muted/10">
                <Dumbbell className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
                <p className="text-lg font-semibold mb-1">No activities found</p>
                <p className="text-muted-foreground text-sm max-w-xs mx-auto mb-4">
                  {hasFilters ? "Try adjusting or clearing your filters." : "Be the first to post an activity in your area!"}
                </p>
                <div className="flex gap-3 justify-center flex-wrap">
                  {hasFilters && <Button variant="outline" size="sm" onClick={clearFilters}>Clear filters</Button>}
                  <Link href="/list"><Button variant={hasFilters ? "ghost" : "outline"} size="sm">Post an activity</Button></Link>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {filtered.map(listing => <ActivityCard key={listing.id} listing={listing} />)}
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
