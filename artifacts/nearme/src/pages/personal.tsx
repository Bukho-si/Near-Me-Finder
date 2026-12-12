import { Layout } from "@/components/layout";
import { useGetListings, useGetCategoryStats } from "@workspace/api-client-react";
import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, MapPin, Users, Shield, X, SlidersHorizontal } from "lucide-react";
import { PersonalCard, type PersonalListing } from "@/components/personal-card";
import { CategoryIcon } from "@/components/category-icon";
import { Skeleton } from "@/components/ui/skeleton";
import { Link, useSearch, useLocation } from "wouter";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { FilterChips, SortSelect, SORT_PERSONAL, buildSortOptions, type Chip } from "@/components/filter-chips";
import { useUserLocation } from "@/context/location";

const AGE_GATE_KEY = "nearme_personal_age_confirmed";

const LOOKING_FOR_OPTIONS = [
  "Friend", "Group", "Plus-one", "Activity partner",
  "Date", "Travel buddy", "Study partner",
];

const SAFETY_OPTIONS = ["Public meetup only", "Video first", "Verified profiles"];

const FEATURED_CATEGORY_NAMES = [
  "Women looking for Men",
  "Men looking for Women",
  "Dating",
  "Friendship & Activity Partners",
  "Plus-Ones",
  "Coffee & Social Plans",
];

export default function Personal() {
  const searchString = useSearch();
  const params = new URLSearchParams(searchString);
  const [, navigate] = useLocation();
  const { coords } = useUserLocation();

  const [showAgeGate, setShowAgeGate] = useState(false);
  useEffect(() => {
    if (!localStorage.getItem(AGE_GATE_KEY)) setShowAgeGate(true);
  }, []);

  const handleConfirmAge = () => { localStorage.setItem(AGE_GATE_KEY, "1"); setShowAgeGate(false); };
  const handleLeave      = () => navigate("/");

  const [search, setSearch]                         = useState(params.get("search") || "");
  const [city, setCity]                             = useState(params.get("city") || "");
  const [selectedCategory, setSelectedCategory]     = useState<number | null>(
    params.get("category") ? parseInt(params.get("category")!) : null
  );
  const [selectedLookingFor, setSelectedLookingFor] = useState<string | null>(null);
  const [safetyPref, setSafetyPref]                 = useState<string | null>(null);
  const [verifiedOnly, setVerifiedOnly]             = useState(false);
  const [sortBy, setSortBy]                         = useState("newest");
  const [searchInput, setSearchInput]               = useState(params.get("search") || "");
  const [cityInput, setCityInput]                   = useState(params.get("city") || "");
  const [sheetOpen, setSheetOpen]                   = useState(false);

  const { data: listingsData, isLoading } = useGetListings({
    vertical:     "PERSONAL" as any,
    status:       "ACTIVE" as any,
    categoryId:   selectedCategory ?? undefined,
    search:       search || undefined,
    city:         city || undefined,
    sortBy:       sortBy as any,
    verifiedOnly: verifiedOnly || undefined,
    lat:          coords?.lat,
    lng:          coords?.lng,
    limit:        48,
  } as any);

  const { data: categoryStats, isLoading: isCategoriesLoading } = useGetCategoryStats({ vertical: "PERSONAL" as any });

  const allListings: PersonalListing[] = (listingsData?.listings ?? []) as any[];

  const filtered = allListings.filter(l => {
    const pd = (l as any).personalDetails;
    if (selectedLookingFor && pd?.lookingFor !== selectedLookingFor) return false;
    return true;
  });

  const handleSearch = (e: React.FormEvent) => { e.preventDefault(); setSearch(searchInput); setCity(cityInput); };

  const clearFilters = () => {
    setSearch(""); setCity(""); setSearchInput(""); setCityInput("");
    setSelectedCategory(null); setSelectedLookingFor(null); setSafetyPref(null);
    setVerifiedOnly(false); setSortBy("newest");
  };

  const chips: Chip[] = [
    ...(search            ? [{ label: `"${search}"`,      onRemove: () => { setSearch(""); setSearchInput(""); } }] : []),
    ...(city              ? [{ label: city,               onRemove: () => { setCity(""); setCityInput(""); } }]     : []),
    ...(selectedCategory && categoryStats
      ? [{ label: categoryStats.find(c => c.categoryId === selectedCategory)?.categoryName || "Category", onRemove: () => setSelectedCategory(null) }]
      : []),
    ...(selectedLookingFor ? [{ label: `Looking for: ${selectedLookingFor}`, onRemove: () => setSelectedLookingFor(null) }] : []),
    ...(safetyPref        ? [{ label: safetyPref,         onRemove: () => setSafetyPref(null) }]                            : []),
    ...(verifiedOnly      ? [{ label: "Verified only",    onRemove: () => setVerifiedOnly(false) }]                         : []),
  ];
  const hasFilters = chips.length > 0;

  const sortedCategories = categoryStats
    ? [
        ...FEATURED_CATEGORY_NAMES
          .map(name => categoryStats.find(c => c.categoryName === name))
          .filter((c): c is NonNullable<typeof c> => !!c),
        ...categoryStats.filter(c => !FEATURED_CATEGORY_NAMES.includes(c.categoryName)),
      ]
    : [];

  const FilterContent = () => (
    <div className="space-y-5">
      <div className="space-y-1.5">
        <label className="text-sm font-semibold">Looking for</label>
        <div className="flex flex-wrap gap-1.5">
          <button onClick={() => setSelectedLookingFor(null)}
            className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
              !selectedLookingFor ? "bg-violet-600 text-white border-violet-600" : "bg-background border-border text-muted-foreground hover:border-violet-300"
            }`}>All</button>
          {LOOKING_FOR_OPTIONS.map(opt => (
            <button key={opt} onClick={() => setSelectedLookingFor(selectedLookingFor === opt ? null : opt)}
              className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                selectedLookingFor === opt ? "bg-violet-100 text-violet-700 border-violet-300" : "bg-background border-border text-muted-foreground hover:border-violet-200 hover:text-violet-600"
              }`}>{opt}</button>
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="text-sm font-semibold">Safety preference</label>
        <Select value={safetyPref || "any"} onValueChange={v => setSafetyPref(v === "any" ? null : v)}>
          <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Any preference" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="any">Any preference</SelectItem>
            {SAFETY_OPTIONS.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <label className="flex items-center gap-2.5 cursor-pointer">
        <input type="checkbox" checked={verifiedOnly} onChange={e => setVerifiedOnly(e.target.checked)} className="rounded border-border" />
        <span className="text-sm font-medium">Verified profiles only</span>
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
      {showAgeGate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm px-4">
          <div className="bg-card rounded-2xl p-8 max-w-sm w-full text-center shadow-2xl border">
            <div className="w-14 h-14 rounded-full bg-violet-100 flex items-center justify-center mx-auto mb-4">
              <Users className="w-7 h-7 text-violet-600" />
            </div>
            <div className="inline-flex items-center gap-1.5 bg-violet-100 text-violet-700 px-3 py-1 rounded-full text-xs font-semibold mb-3 uppercase tracking-wide">
              18+ only
            </div>
            <h2 className="text-xl font-bold mb-2">NearMe Personal is for adults 18+</h2>
            <p className="text-muted-foreground text-sm mb-6">
              This section is for social companion posts — plus-ones, activity partners, and connections. For public events like concerts and markets, visit the <strong>Events</strong> section. By continuing you confirm you are 18 years or older.
            </p>
            <div className="flex flex-col gap-3">
              <Button className="w-full bg-violet-600 hover:bg-violet-700 text-white" onClick={handleConfirmAge}>
                I am 18 or older — Continue
              </Button>
              <Button variant="outline" className="w-full" onClick={handleLeave}>Leave</Button>
            </div>
          </div>
        </div>
      )}

      <div className="bg-gradient-to-b from-violet-50 to-background border-b">
        <div className="container mx-auto px-4 py-12 md:py-16">
          <div className="max-w-2xl mx-auto text-center mb-8">
            <div className="inline-flex items-center gap-1.5 bg-violet-100 text-violet-700 px-3 py-1 rounded-full text-xs font-semibold mb-4 uppercase tracking-wide">
              <Users className="w-3.5 h-3.5" /> Social connections · 18+ only
            </div>
            <h1 className="text-3xl md:text-4xl font-extrabold mb-3 tracking-tight">
              Find people and plans near you
            </h1>
            <p className="text-muted-foreground text-base">
              Connect with plus-ones, activity partners, friends, and dates across South Africa. Not looking for a public event — just the right person to go with.
            </p>
          </div>

          <form onSubmit={handleSearch} className="max-w-2xl mx-auto bg-card p-2 rounded-xl shadow-md border flex flex-col sm:flex-row gap-2">
            <div className="flex-1 flex items-center relative">
              <Search className="w-4 h-4 absolute left-3 text-muted-foreground pointer-events-none" />
              <Input value={searchInput} onChange={e => setSearchInput(e.target.value)}
                placeholder="Search plans or people..." className="pl-9 border-0 shadow-none focus-visible:ring-0" />
            </div>
            <div className="hidden sm:block w-px bg-border my-1.5" />
            <div className="flex-1 flex items-center relative">
              <MapPin className="w-4 h-4 absolute left-3 text-muted-foreground pointer-events-none" />
              <Input value={cityInput} onChange={e => setCityInput(e.target.value)}
                placeholder="City or suburb" className="pl-9 border-0 shadow-none focus-visible:ring-0" />
            </div>
            <Button type="submit" className="w-full sm:w-auto px-6 bg-violet-600 hover:bg-violet-700 text-white">Search</Button>
          </form>

          <div className="max-w-2xl mx-auto mt-4 flex items-start gap-2 text-xs text-muted-foreground bg-amber-50 border border-amber-200 rounded-lg px-3 py-2.5">
            <Shield className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
            <span>
              <strong className="text-amber-700">Safety first:</strong> Always meet in public places, let someone know where you're going, and trust your instincts.
            </span>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-6">
        <div className="mb-5 overflow-x-auto pb-1">
          <div className="flex gap-2 min-w-max">
            <button onClick={() => setSelectedCategory(null)}
              className={`h-8 px-4 rounded-full text-xs font-semibold transition-all border ${
                !selectedCategory ? "bg-violet-600 text-white border-violet-600" : "bg-background border-border text-muted-foreground hover:border-violet-300 hover:text-violet-700"
              }`}>All</button>
            {isCategoriesLoading
              ? Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-8 w-28 rounded-full" />)
              : sortedCategories.map(cat => (
                <button key={cat.categoryId}
                  onClick={() => setSelectedCategory(selectedCategory === cat.categoryId ? null : cat.categoryId)}
                  className={`h-8 px-3 rounded-full text-xs font-semibold transition-all border flex items-center gap-1.5 whitespace-nowrap ${
                    selectedCategory === cat.categoryId ? "bg-violet-600 text-white border-violet-600" : "bg-background border-border text-muted-foreground hover:border-violet-300 hover:text-violet-700"
                  }`}
                >
                  <CategoryIcon name={cat.categoryIcon} className="w-3 h-3" />
                  {cat.categoryName}
                  <span className="opacity-60">{cat.listingCount}</span>
                </button>
              ))}
          </div>
        </div>

        <div className="flex items-center gap-3 mb-4 lg:hidden">
          <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" size="sm" className="gap-2">
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Filters
                {hasFilters && (
                  <span className="bg-violet-600 text-white rounded-full text-[10px] w-4 h-4 flex items-center justify-center font-bold">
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
          <SortSelect value={sortBy} options={buildSortOptions(SORT_PERSONAL, !!coords)} onChange={v => setSortBy(v)} />
        </div>

        <div className="flex gap-6">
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
              <div>
                <h2 className="text-lg font-bold">
                  {isLoading ? "Loading..." : `${filtered.length} plan${filtered.length !== 1 ? "s" : ""} found`}
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <div className="hidden lg:block">
                  <SortSelect value={sortBy} options={buildSortOptions(SORT_PERSONAL, !!coords)} onChange={v => setSortBy(v)} />
                </div>
                <Link href="/list">
                  <Button size="sm" className="bg-violet-600 hover:bg-violet-700 text-white gap-1.5">
                    <Users className="w-3.5 h-3.5" /> Post a plan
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
                <Users className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
                <p className="text-lg font-semibold mb-1">No plans found</p>
                <p className="text-muted-foreground text-sm max-w-xs mx-auto mb-4">
                  {hasFilters ? "Try adjusting your filters or clearing them to see more results." : "Try adjusting your filters or be the first to post a plan in your area!"}
                </p>
                <div className="flex gap-3 justify-center flex-wrap">
                  {hasFilters && <Button variant="outline" size="sm" onClick={clearFilters}>Clear filters</Button>}
                  <Link href="/list"><Button variant={hasFilters ? "ghost" : "outline"} size="sm">Post a plan</Button></Link>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {filtered.map(listing => <PersonalCard key={listing.id} listing={listing} />)}
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
