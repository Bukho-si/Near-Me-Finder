import { Layout } from "@/components/layout";
import { useGetListings, useGetCategories } from "@workspace/api-client-react";
import { useState, useEffect, useMemo } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PropertyCard } from "@/components/property-card";
import { Skeleton } from "@/components/ui/skeleton";
import { useSearch, useLocation, Link } from "wouter";
import { Search, X, Home, MapPin, SlidersHorizontal } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { FilterChips, SortSelect, PriceRangeInputs, PROVINCES, SORT_ALL, buildSortOptions, type Chip } from "@/components/filter-chips";
import { useUserLocation } from "@/context/location";

type RentSaleFilter = "RENT" | "SALE" | "";
type BedroomFilter  = 0 | 1 | 2 | 3 | 4;

const BEDROOM_OPTIONS: { label: string; value: BedroomFilter }[] = [
  { label: "Studio", value: 0 }, { label: "1 bed", value: 1 },
  { label: "2 beds", value: 2 }, { label: "3 beds", value: 3 },
  { label: "4+ beds", value: 4 },
];

interface Filters {
  search:     string;
  province:   string;
  city:       string;
  categoryId: number | undefined;
  sortBy:     string;
  minPrice:   string;
  maxPrice:   string;
  page:       number;
  limit:      number;
}

export default function Property() {
  const searchString = useSearch();
  const [, setWouterLocation] = useLocation();
  const searchParams = new URLSearchParams(searchString);
  const { coords } = useUserLocation();

  const [filters, setFilters] = useState<Filters>({
    search:     searchParams.get("search") || "",
    province:   searchParams.get("province") || "",
    city:       searchParams.get("city") || "",
    categoryId: searchParams.get("category") ? parseInt(searchParams.get("category")!) : undefined,
    sortBy:     "recommended",
    minPrice:   "",
    maxPrice:   "",
    page:       1,
    limit:      24,
  });

  const [rentSale, setRentSale]         = useState<RentSaleFilter>("");
  const [bedroomFilter, setBedroomFilter] = useState<BedroomFilter | null>(null);
  const [furnishedOnly, setFurnishedOnly] = useState(false);
  const [parkingOnly, setParkingOnly]     = useState(false);
  const [petFriendly, setPetFriendly]     = useState(false);
  const [sheetOpen, setSheetOpen]         = useState(false);

  useEffect(() => {
    const p = new URLSearchParams(searchString);
    setFilters(prev => ({
      ...prev,
      search:     p.get("search") || "",
      city:       p.get("city") || "",
      categoryId: p.get("category") ? parseInt(p.get("category")!) : undefined,
      page:       1,
    }));
  }, [searchString]);

  const { data: categories } = useGetCategories({ vertical: "PROPERTY" as any }, { query: { enabled: true } as any });

  const { data: listingsData, isLoading } = useGetListings({
    vertical:   "PROPERTY" as any,
    search:     filters.search || undefined,
    province:   filters.province || undefined,
    city:       filters.city || undefined,
    categoryId: filters.categoryId || undefined,
    sortBy:     filters.sortBy as any,
    minPrice:   filters.minPrice ? parseFloat(filters.minPrice) : undefined,
    maxPrice:   filters.maxPrice ? parseFloat(filters.maxPrice) : undefined,
    lat:        coords?.lat,
    lng:        coords?.lng,
    limit:      filters.limit,
    offset:     (filters.page - 1) * filters.limit,
    status:     "ACTIVE",
  } as any);

  const set = (key: keyof Filters, value: any) =>
    setFilters(prev => ({ ...prev, [key]: value, page: 1 }));

  const clearAll = () => {
    setFilters({ search: "", province: "", city: "", categoryId: undefined, sortBy: "recommended", minPrice: "", maxPrice: "", page: 1, limit: 24 });
    setRentSale(""); setBedroomFilter(null); setFurnishedOnly(false); setParkingOnly(false); setPetFriendly(false);
  };

  const allListings = listingsData?.listings ?? [];
  const filteredListings = useMemo(() => {
    return allListings.filter((l: any) => {
      const pd = l.propertyDetails;
      if (rentSale && pd?.rentOrSale !== rentSale) return false;
      if (bedroomFilter !== null) {
        if (bedroomFilter === 4) { if ((pd?.bedrooms ?? 0) < 4) return false; }
        else { if (pd?.bedrooms !== bedroomFilter) return false; }
      }
      if (furnishedOnly && !pd?.furnished)      return false;
      if (parkingOnly   && !pd?.parkingAvailable) return false;
      if (petFriendly   && !pd?.petFriendly)    return false;
      return true;
    });
  }, [allListings, rentSale, bedroomFilter, furnishedOnly, parkingOnly, petFriendly]);

  const total = listingsData?.total ?? 0;
  const hasQuickFilters = rentSale !== "" || bedroomFilter !== null || furnishedOnly || parkingOnly || petFriendly;

  const chips: Chip[] = [
    ...(filters.search       ? [{ label: `"${filters.search}"`,   onRemove: () => set("search", "") }]              : []),
    ...(filters.city         ? [{ label: filters.city,            onRemove: () => set("city", "") }]                : []),
    ...(filters.province     ? [{ label: filters.province,        onRemove: () => set("province", "") }]            : []),
    ...(filters.categoryId   ? [{ label: categories?.find(c => c.id === filters.categoryId)?.name || "Type", onRemove: () => set("categoryId", undefined) }] : []),
    ...(filters.minPrice     ? [{ label: `From R${filters.minPrice}`,  onRemove: () => set("minPrice", "") }]       : []),
    ...(filters.maxPrice     ? [{ label: `Up to R${filters.maxPrice}`, onRemove: () => set("maxPrice", "") }]       : []),
    ...(rentSale === "RENT"  ? [{ label: "To Rent",     onRemove: () => setRentSale("") }]                          : []),
    ...(rentSale === "SALE"  ? [{ label: "For Sale",    onRemove: () => setRentSale("") }]                          : []),
    ...(bedroomFilter !== null ? [{ label: BEDROOM_OPTIONS.find(o => o.value === bedroomFilter)?.label || "", onRemove: () => setBedroomFilter(null) }] : []),
    ...(furnishedOnly ? [{ label: "Furnished",   onRemove: () => setFurnishedOnly(false) }]                         : []),
    ...(parkingOnly   ? [{ label: "Parking",     onRemove: () => setParkingOnly(false) }]                           : []),
    ...(petFriendly   ? [{ label: "Pet-friendly",onRemove: () => setPetFriendly(false) }]                           : []),
  ];
  const hasFilters = chips.length > 0;

  const FilterContent = () => (
    <div className="space-y-5">
      <div className="space-y-1.5">
        <label className="text-sm font-semibold">Property Type</label>
        <Select value={filters.categoryId?.toString() || "all"} onValueChange={v => set("categoryId", v === "all" ? undefined : parseInt(v))}>
          <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="All types" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All types</SelectItem>
            {categories?.map(c => <SelectItem key={c.id} value={c.id.toString()}>{c.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5">
        <label className="text-sm font-semibold">Province</label>
        <Select value={filters.province || "all"} onValueChange={v => set("province", v === "all" ? "" : v)}>
          <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="All provinces" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All provinces</SelectItem>
            {PROVINCES.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5">
        <label className="text-sm font-semibold">Price Range (R)</label>
        <PriceRangeInputs min={filters.minPrice} max={filters.maxPrice}
          onMinChange={v => set("minPrice", v)} onMaxChange={v => set("maxPrice", v)}
          placeholder={["Min rent/price", "Max rent/price"]} />
      </div>

      <div className="space-y-1.5">
        <label className="text-sm font-semibold">Listing Type</label>
        <div className="flex gap-2">
          {["", "RENT", "SALE"].map(v => (
            <button key={v} onClick={() => setRentSale(v as RentSaleFilter)}
              className={`flex-1 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                rentSale === v ? "bg-primary text-primary-foreground border-primary" : "bg-background text-muted-foreground border-border hover:border-primary/30"
              }`}
            >{v === "" ? "Any" : v === "RENT" ? "To Rent" : "For Sale"}</button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <label className="text-sm font-semibold">Bedrooms</label>
        <div className="flex flex-wrap gap-1.5">
          <button onClick={() => setBedroomFilter(null)}
            className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
              bedroomFilter === null ? "bg-primary text-primary-foreground border-primary" : "bg-background text-muted-foreground border-border hover:border-primary/30"
            }`}>Any</button>
          {BEDROOM_OPTIONS.map(opt => (
            <button key={opt.value} onClick={() => setBedroomFilter(bedroomFilter === opt.value ? null : opt.value)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                bedroomFilter === opt.value ? "bg-primary text-primary-foreground border-primary" : "bg-background text-muted-foreground border-border hover:border-primary/30"
              }`}>{opt.label}</button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <label className="text-sm font-semibold">Features</label>
        {[
          { label: "Furnished",    checked: furnishedOnly, toggle: () => setFurnishedOnly(v => !v) },
          { label: "Parking",      checked: parkingOnly,   toggle: () => setParkingOnly(v => !v) },
          { label: "Pet-friendly", checked: petFriendly,   toggle: () => setPetFriendly(v => !v) },
        ].map(item => (
          <label key={item.label} className="flex items-center gap-2 cursor-pointer py-0.5">
            <input type="checkbox" checked={item.checked} onChange={item.toggle} className="rounded" />
            <span className="text-sm">{item.label}</span>
          </label>
        ))}
      </div>

      {hasFilters && (
        <Button variant="ghost" size="sm" onClick={clearAll} className="w-full gap-1.5 text-muted-foreground">
          <X className="w-3.5 h-3.5" /> Clear all
        </Button>
      )}
    </div>
  );

  return (
    <Layout>
      <div className="bg-gradient-to-b from-blue-50 to-background border-b">
        <div className="container mx-auto px-4 py-10">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center shrink-0">
              <Home className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-extrabold leading-tight">Property</h1>
              <p className="text-sm text-muted-foreground">Rooms, apartments, houses, and commercial spaces across South Africa</p>
            </div>
          </div>

          <div className="flex gap-2 mt-4 max-w-2xl">
            <div className="relative flex-1 min-w-0">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
              <Input value={filters.search} onChange={e => set("search", e.target.value)}
                placeholder="Search rooms, apartments, houses..." className="pl-9" />
            </div>
            <div className="relative w-36 shrink-0">
              <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none z-10" />
              <Input value={filters.city} onChange={e => set("city", e.target.value)} placeholder="City" className="pl-9" />
            </div>
          </div>

          <div className="flex flex-wrap gap-2 mt-3">
            <button onClick={() => setRentSale(rentSale === "RENT" ? "" : "RENT")}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                rentSale === "RENT" ? "bg-blue-500 text-white border-blue-500" : "bg-background text-muted-foreground border-border hover:border-blue-400/40 hover:text-blue-600"
              }`}>To Rent</button>
            <button onClick={() => setRentSale(rentSale === "SALE" ? "" : "SALE")}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                rentSale === "SALE" ? "bg-amber-500 text-white border-amber-500" : "bg-background text-muted-foreground border-border hover:border-amber-400/40 hover:text-amber-600"
              }`}>For Sale</button>
            {BEDROOM_OPTIONS.map(opt => (
              <button key={opt.value} onClick={() => setBedroomFilter(bedroomFilter === opt.value ? null : opt.value)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                  bedroomFilter === opt.value ? "bg-primary text-primary-foreground border-primary" : "bg-background text-muted-foreground border-border hover:border-primary/40 hover:text-primary"
                }`}>{opt.label}</button>
            ))}
            <button onClick={() => setFurnishedOnly(f => !f)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                furnishedOnly ? "bg-purple-500 text-white border-purple-500" : "bg-background text-muted-foreground border-border hover:border-purple-400/40 hover:text-purple-600"
              }`}>Furnished</button>
            <button onClick={() => setParkingOnly(f => !f)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                parkingOnly ? "bg-teal-500 text-white border-teal-500" : "bg-background text-muted-foreground border-border hover:border-teal-400/40 hover:text-teal-600"
              }`}>Parking</button>
            <button onClick={() => setPetFriendly(f => !f)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                petFriendly ? "bg-pink-500 text-white border-pink-500" : "bg-background text-muted-foreground border-border hover:border-pink-400/40 hover:text-pink-600"
              }`}>Pet-friendly</button>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-6">
        <div className="flex items-center gap-3 mb-4 lg:hidden">
          <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" size="sm" className="gap-2">
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Filters
                {hasFilters && (
                  <span className="bg-primary text-primary-foreground rounded-full text-[10px] w-4 h-4 flex items-center justify-center font-bold">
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
          <SortSelect value={filters.sortBy} options={buildSortOptions(SORT_ALL, !!coords)} onChange={v => set("sortBy", v)} />
        </div>

        <div className="flex gap-6">
          <aside className="hidden lg:block w-52 shrink-0">
            <div className="sticky top-20 space-y-5">
              <div className="flex items-center justify-between">
                <p className="font-semibold text-sm flex items-center gap-1.5">
                  <SlidersHorizontal className="w-3.5 h-3.5" /> Filters
                </p>
                {hasFilters && <button onClick={clearAll} className="text-xs text-muted-foreground hover:text-foreground">Clear all</button>}
              </div>
              <FilterContent />
            </div>
          </aside>

          <div className="flex-1 min-w-0">
            <FilterChips chips={chips} onClearAll={clearAll} />

            <div className="flex items-center justify-between mb-5 flex-wrap gap-2">
              <p className="text-sm text-muted-foreground shrink-0">
                {isLoading ? "Loading..."
                  : hasQuickFilters ? `${filteredListings.length} of ${total} properties`
                  : `${total} propert${total !== 1 ? "ies" : "y"} found`}
              </p>
              <div className="flex items-center gap-2 flex-wrap">
                {categories?.slice(0, 5).map(cat => (
                  <button key={cat.id}
                    onClick={() => set("categoryId", filters.categoryId === cat.id ? undefined : cat.id)}
                    className={`px-3 py-1 rounded-full text-xs font-medium transition-colors border ${
                      filters.categoryId === cat.id
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-muted text-muted-foreground border-transparent hover:border-primary/20 hover:text-primary"
                    }`}>{cat.name}</button>
                ))}
                <div className="hidden lg:block">
                  <SortSelect value={filters.sortBy} options={buildSortOptions(SORT_ALL, !!coords)} onChange={v => set("sortBy", v)} />
                </div>
              </div>
            </div>

            {isLoading ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
                {Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-72 w-full rounded-xl" />)}
              </div>
            ) : filteredListings.length > 0 ? (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
                  {filteredListings.map((l: any) => <PropertyCard key={l.id} listing={l} />)}
                </div>
                {!hasQuickFilters && total > filters.limit && (
                  <div className="flex items-center justify-center gap-2 mt-10">
                    <Button variant="outline" size="sm" disabled={filters.page === 1}
                      onClick={() => setFilters(p => ({ ...p, page: p.page - 1 }))}>Previous</Button>
                    <span className="text-sm text-muted-foreground px-2">
                      Page {filters.page} of {Math.ceil(total / filters.limit)}
                    </span>
                    <Button variant="outline" size="sm" disabled={filters.page >= Math.ceil(total / filters.limit)}
                      onClick={() => setFilters(p => ({ ...p, page: p.page + 1 }))}>Next</Button>
                  </div>
                )}
              </>
            ) : (
              <div className="py-20 text-center border border-dashed rounded-2xl bg-muted/10">
                <Home className="w-10 h-10 text-muted-foreground/30 mx-auto mb-4" />
                <p className="text-lg font-semibold mb-1">No properties found</p>
                <p className="text-muted-foreground text-sm max-w-xs mx-auto mb-4">
                  {hasFilters ? "Try different criteria, adjust the price range, or clear your filters." : "Be the first to list your property on NearMe!"}
                </p>
                {hasFilters
                  ? <Button variant="outline" onClick={clearAll}>Clear filters</Button>
                  : <Link href="/list"><Button>List your property</Button></Link>}
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
