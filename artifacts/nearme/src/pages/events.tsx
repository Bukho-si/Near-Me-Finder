import { Layout } from "@/components/layout";
import { useGetListings, useGetCategoryStats } from "@workspace/api-client-react";
import { useState, useMemo } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, MapPin, Calendar, X, SlidersHorizontal, Ticket, Users, Sun } from "lucide-react";
import { EventCard, type EventListing } from "@/components/event-card";
import { CategoryIcon } from "@/components/category-icon";
import { Skeleton } from "@/components/ui/skeleton";
import { Link, useSearch } from "wouter";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { FilterChips, NEAREST_SORT, type Chip } from "@/components/filter-chips";
import { useUserLocation } from "@/context/location";

type DateFilter = "today" | "tomorrow" | "this_weekend" | "this_week" | "this_month" | null;

function getDateRange(filter: DateFilter): [Date, Date] | null {
  if (!filter) return null;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (filter === "today") {
    const end = new Date(today); end.setDate(today.getDate() + 1);
    return [today, end];
  }
  if (filter === "tomorrow") {
    const start = new Date(today); start.setDate(today.getDate() + 1);
    const end = new Date(today); end.setDate(today.getDate() + 2);
    return [start, end];
  }
  if (filter === "this_weekend") {
    const day = today.getDay();
    const daysToSat = day === 0 ? 6 : 6 - day;
    const sat = new Date(today); sat.setDate(today.getDate() + daysToSat);
    const mon = new Date(sat); mon.setDate(sat.getDate() + 2);
    return [sat, mon];
  }
  if (filter === "this_week") {
    const end = new Date(today); end.setDate(today.getDate() + 7);
    return [today, end];
  }
  if (filter === "this_month") {
    const end = new Date(today.getFullYear(), today.getMonth() + 1, 1);
    return [today, end];
  }
  return null;
}

const DATE_CHIPS: { id: DateFilter; label: string }[] = [
  { id: "today",        label: "Today" },
  { id: "tomorrow",     label: "Tomorrow" },
  { id: "this_weekend", label: "This weekend" },
  { id: "this_week",    label: "This week" },
  { id: "this_month",   label: "This month" },
];

const SORT_EVENTS_BASE = [
  { value: "recommended",   label: "Recommended" },
  { value: "newest",        label: "Newest first" },
  { value: "expiring_soon", label: "Soonest first" },
];

export default function Events() {
  const searchString = useSearch();
  const params = new URLSearchParams(searchString);
  const { coords } = useUserLocation();

  const [search, setSearch]         = useState(params.get("search") || "");
  const [city, setCity]             = useState(params.get("city") || "");
  const [searchInput, setSearchInput] = useState(params.get("search") || "");
  const [cityInput, setCityInput]   = useState(params.get("city") || "");
  const [selectedCategory, setSelectedCategory] = useState<number | null>(
    params.get("category") ? parseInt(params.get("category")!) : null
  );
  const [dateFilter, setDateFilter] = useState<DateFilter>(null);
  const [freeOnly, setFreeOnly]     = useState(false);
  const [familyFriendly, setFamilyFriendly] = useState(false);
  const [indoorOutdoor, setIndoorOutdoor]   = useState<"Indoor" | "Outdoor" | null>(null);
  const [verifiedOnly, setVerifiedOnly]     = useState(false);
  const [sortBy, setSortBy]         = useState("expiring_soon");
  const [sheetOpen, setSheetOpen]   = useState(false);

  const { data: listingsData, isLoading } = useGetListings({
    vertical:     "EVENTS" as any,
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

  const { data: categoryStats, isLoading: isCategoriesLoading } = useGetCategoryStats({ vertical: "EVENTS" as any });

  const allListings: EventListing[] = (listingsData?.listings ?? []) as any[];

  const filtered = useMemo(() => {
    return allListings.filter(l => {
      const ed = (l as any).eventDetails;
      if (freeOnly && ed?.freeOrPaid !== "Free") return false;
      if (familyFriendly && !ed?.familyFriendly) return false;
      if (indoorOutdoor && ed?.indoorOutdoor !== indoorOutdoor) return false;
      if (dateFilter && ed?.eventDate) {
        const range = getDateRange(dateFilter);
        if (range) {
          const evDate = new Date(ed.eventDate + "T00:00:00");
          if (evDate < range[0] || evDate >= range[1]) return false;
        }
      }
      return true;
    });
  }, [allListings, freeOnly, familyFriendly, indoorOutdoor, dateFilter]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearch(searchInput);
    setCity(cityInput);
  };

  const clearFilters = () => {
    setSearch(""); setCity(""); setSearchInput(""); setCityInput("");
    setSelectedCategory(null); setDateFilter(null);
    setFreeOnly(false); setFamilyFriendly(false); setIndoorOutdoor(null);
    setVerifiedOnly(false); setSortBy("expiring_soon");
  };

  const chips: Chip[] = [
    ...(search ? [{ label: `"${search}"`, onRemove: () => { setSearch(""); setSearchInput(""); } }] : []),
    ...(city   ? [{ label: city,          onRemove: () => { setCity(""); setCityInput(""); } }]  : []),
    ...(selectedCategory && categoryStats
      ? [{ label: categoryStats.find(c => c.categoryId === selectedCategory)?.categoryName || "Category", onRemove: () => setSelectedCategory(null) }]
      : []),
    ...(dateFilter ? [{ label: DATE_CHIPS.find(d => d.id === dateFilter)?.label ?? dateFilter, onRemove: () => setDateFilter(null) }] : []),
    ...(freeOnly        ? [{ label: "Free only",        onRemove: () => setFreeOnly(false) }]        : []),
    ...(familyFriendly  ? [{ label: "Family-friendly",  onRemove: () => setFamilyFriendly(false) }]  : []),
    ...(indoorOutdoor   ? [{ label: indoorOutdoor,       onRemove: () => setIndoorOutdoor(null) }]    : []),
    ...(verifiedOnly    ? [{ label: "Verified organizer",onRemove: () => setVerifiedOnly(false) }]    : []),
  ];
  const hasFilters = chips.length > 0;

  const FilterContent = () => (
    <div className="space-y-5">
      <div className="space-y-2">
        <label className="text-sm font-semibold">Date</label>
        <div className="flex flex-wrap gap-1.5">
          <button onClick={() => setDateFilter(null)}
            className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
              !dateFilter ? "bg-orange-600 text-white border-orange-600" : "bg-background border-border text-muted-foreground hover:border-orange-300"
            }`}>Any date</button>
          {DATE_CHIPS.map(d => (
            <button key={d.id} onClick={() => setDateFilter(dateFilter === d.id ? null : d.id)}
              className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                dateFilter === d.id ? "bg-orange-100 text-orange-700 border-orange-300" : "bg-background border-border text-muted-foreground hover:border-orange-200 hover:text-orange-600"
              }`}>{d.label}</button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <label className="text-sm font-semibold">Admission</label>
        <div className="flex gap-2">
          <button onClick={() => setFreeOnly(!freeOnly)}
            className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
              freeOnly ? "bg-green-100 text-green-700 border-green-300" : "bg-background border-border text-muted-foreground hover:border-green-200"
            }`}>Free events only</button>
        </div>
      </div>

      <div className="space-y-2">
        <label className="text-sm font-semibold">Location type</label>
        <div className="flex gap-2">
          {(["Indoor", "Outdoor"] as const).map(opt => (
            <button key={opt} onClick={() => setIndoorOutdoor(indoorOutdoor === opt ? null : opt)}
              className={`px-3 py-1 rounded-full text-xs font-medium border flex items-center gap-1 transition-colors ${
                indoorOutdoor === opt ? "bg-orange-100 text-orange-700 border-orange-300" : "bg-background border-border text-muted-foreground hover:border-orange-200"
              }`}>
              {opt === "Outdoor" ? <Sun className="w-3 h-3" /> : <Ticket className="w-3 h-3" />}
              {opt}
            </button>
          ))}
        </div>
      </div>

      <label className="flex items-center gap-2.5 cursor-pointer">
        <input type="checkbox" checked={familyFriendly} onChange={e => setFamilyFriendly(e.target.checked)} className="rounded border-border" />
        <span className="text-sm font-medium flex items-center gap-1.5">
          <Users className="w-3.5 h-3.5 text-violet-500" /> Family-friendly only
        </span>
      </label>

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
      <div className="bg-gradient-to-b from-orange-50 to-background border-b">
        <div className="container mx-auto px-4 py-12 md:py-16">
          <div className="max-w-2xl mx-auto text-center mb-8">
            <div className="inline-flex items-center gap-1.5 bg-orange-100 text-orange-700 px-3 py-1 rounded-full text-xs font-semibold mb-4 uppercase tracking-wide">
              <Calendar className="w-3.5 h-3.5" /> Events in South Africa
            </div>
            <h1 className="text-3xl md:text-4xl font-extrabold mb-3 tracking-tight">
              Find events near you
            </h1>
            <p className="text-muted-foreground text-base">
              Discover concerts, comedy, markets, nightlife, community events, workshops, and things to do nearby.
            </p>
          </div>

          <form onSubmit={handleSearch} className="max-w-2xl mx-auto bg-card p-2 rounded-xl shadow-md border flex flex-col sm:flex-row gap-2">
            <div className="flex-1 flex items-center relative">
              <Search className="w-4 h-4 absolute left-3 text-muted-foreground pointer-events-none" />
              <Input value={searchInput} onChange={e => setSearchInput(e.target.value)}
                placeholder="Search events, venues, activities..." className="pl-9 border-0 shadow-none focus-visible:ring-0" />
            </div>
            <div className="hidden sm:block w-px bg-border my-1.5" />
            <div className="flex-1 flex items-center relative">
              <MapPin className="w-4 h-4 absolute left-3 text-muted-foreground pointer-events-none" />
              <Input value={cityInput} onChange={e => setCityInput(e.target.value)}
                placeholder="City or suburb" className="pl-9 border-0 shadow-none focus-visible:ring-0" />
            </div>
            <Button type="submit" className="w-full sm:w-auto px-6 bg-orange-600 hover:bg-orange-700 text-white">Search</Button>
          </form>
        </div>
      </div>

      <div className="container mx-auto px-4 py-6">
        {/* Date + category chips */}
        <div className="mb-5 space-y-3">
          <div className="overflow-x-auto pb-1">
            <div className="flex gap-2 min-w-max">
              {DATE_CHIPS.map(d => (
                <button key={d.id} onClick={() => setDateFilter(dateFilter === d.id ? null : d.id)}
                  className={`h-8 px-4 rounded-full text-xs font-semibold transition-all border flex items-center gap-1.5 whitespace-nowrap ${
                    dateFilter === d.id ? "bg-orange-600 text-white border-orange-600" : "bg-background border-border text-muted-foreground hover:border-orange-300 hover:text-orange-700"
                  }`}>
                  <Calendar className="w-3 h-3" />
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto pb-1">
            <div className="flex gap-2 min-w-max">
              <button onClick={() => setSelectedCategory(null)}
                className={`h-8 px-4 rounded-full text-xs font-semibold transition-all border ${
                  !selectedCategory ? "bg-orange-600 text-white border-orange-600" : "bg-background border-border text-muted-foreground hover:border-orange-300 hover:text-orange-700"
                }`}>All events</button>
              {isCategoriesLoading
                ? Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-8 w-24 rounded-full" />)
                : categoryStats?.map(cat => (
                  <button key={cat.categoryId}
                    onClick={() => setSelectedCategory(selectedCategory === cat.categoryId ? null : cat.categoryId)}
                    className={`h-8 px-3 rounded-full text-xs font-semibold transition-all border flex items-center gap-1.5 whitespace-nowrap ${
                      selectedCategory === cat.categoryId ? "bg-orange-600 text-white border-orange-600" : "bg-background border-border text-muted-foreground hover:border-orange-300 hover:text-orange-700"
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
                  <span className="bg-orange-600 text-white rounded-full text-[10px] w-4 h-4 flex items-center justify-center font-bold">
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
              {[...(coords ? [NEAREST_SORT] : []), ...SORT_EVENTS_BASE].map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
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
                {isLoading ? "Loading..." : `${filtered.length} event${filtered.length !== 1 ? "s" : ""} found`}
              </h2>
              <div className="flex items-center gap-2">
                <div className="hidden lg:block">
                  <Select value={sortBy} onValueChange={setSortBy}>
                    <SelectTrigger className="h-9 text-sm w-44"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {[...(coords ? [NEAREST_SORT] : []), ...SORT_EVENTS_BASE].map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <Link href="/list">
                  <Button size="sm" className="bg-orange-600 hover:bg-orange-700 text-white gap-1.5">
                    <Calendar className="w-3.5 h-3.5" /> Post an event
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
                <Calendar className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
                <p className="text-lg font-semibold mb-1">No events found</p>
                <p className="text-muted-foreground text-sm max-w-xs mx-auto mb-4">
                  {hasFilters ? "Try adjusting or clearing your filters." : "Be the first to post an event in your area!"}
                </p>
                <div className="flex gap-3 justify-center flex-wrap">
                  {hasFilters && <Button variant="outline" size="sm" onClick={clearFilters}>Clear filters</Button>}
                  <Link href="/list"><Button variant={hasFilters ? "ghost" : "outline"} size="sm">Post an event</Button></Link>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {filtered.map(listing => <EventCard key={listing.id} listing={listing} />)}
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
