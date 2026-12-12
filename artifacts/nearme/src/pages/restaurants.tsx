import { Layout } from "@/components/layout";
import { useGetListings, useGetCategories } from "@workspace/api-client-react";
import { useState, useEffect, useMemo } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RestaurantCard, getOpenStatus } from "@/components/restaurant-card";
import { Skeleton } from "@/components/ui/skeleton";
import { useSearch, useLocation, Link } from "wouter";
import { Search, X, UtensilsCrossed, MapPin, SlidersHorizontal } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { FilterChips, SortSelect, PROVINCES, SORT_NO_PRICE, buildSortOptions, type Chip } from "@/components/filter-chips";
import { useUserLocation } from "@/context/location";

type ServiceFilter = "openNow" | "delivery" | "takeaway" | "dineIn";
type PriceFilter   = "R" | "RR" | "RRR";

const QUICK_FILTER_LABELS: Record<ServiceFilter, string> = {
  openNow: "Open now", delivery: "Delivery", takeaway: "Takeaway", dineIn: "Dine-in",
};
const PRICE_FILTERS: PriceFilter[] = ["R", "RR", "RRR"];
const PRICE_LABELS: Record<PriceFilter, string> = {
  R: "R · Budget", RR: "RR · Mid-range", RRR: "RRR · Fine dining",
};

interface Filters {
  search:     string;
  province:   string;
  city:       string;
  categoryId: number | undefined;
  sortBy:     string;
  page:       number;
  limit:      number;
}

export default function Restaurants() {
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
    page:       1,
    limit:      24,
  });

  const [serviceFilters, setServiceFilters] = useState<Set<ServiceFilter>>(new Set());
  const [priceFilters, setPriceFilters]     = useState<Set<PriceFilter>>(new Set());
  const [sheetOpen, setSheetOpen]           = useState(false);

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

  const { data: categories } = useGetCategories({ vertical: "RESTAURANTS" as any }, { query: { enabled: true } as any });

  const { data: listingsData, isLoading } = useGetListings({
    vertical:   "RESTAURANTS" as any,
    search:     filters.search || undefined,
    province:   filters.province || undefined,
    city:       filters.city || undefined,
    categoryId: filters.categoryId || undefined,
    sortBy:     filters.sortBy as any,
    lat:        coords?.lat,
    lng:        coords?.lng,
    limit:      filters.limit,
    offset:     (filters.page - 1) * filters.limit,
    status:     "ACTIVE",
  } as any);

  const set = (key: keyof Filters, value: any) =>
    setFilters(prev => ({ ...prev, [key]: value, page: 1 }));

  const clearAll = () => {
    setFilters({ search: "", province: "", city: "", categoryId: undefined, sortBy: "recommended", page: 1, limit: 24 });
    setServiceFilters(new Set());
    setPriceFilters(new Set());
  };

  const toggleService = (f: ServiceFilter) => {
    setServiceFilters(prev => { const n = new Set(prev); n.has(f) ? n.delete(f) : n.add(f); return n; });
    setFilters(prev => ({ ...prev, page: 1 }));
  };
  const togglePrice = (p: PriceFilter) => {
    setPriceFilters(prev => { const n = new Set(prev); n.has(p) ? n.delete(p) : n.add(p); return n; });
    setFilters(prev => ({ ...prev, page: 1 }));
  };

  const allListings = listingsData?.listings ?? [];
  const filteredListings = useMemo(() => {
    return allListings.filter((l: any) => {
      const rd = l.restaurantDetails;
      if (serviceFilters.has("delivery") && !rd?.deliveryAvailable) return false;
      if (serviceFilters.has("takeaway") && !rd?.takeawayAvailable) return false;
      if (serviceFilters.has("dineIn")   && !rd?.dineInAvailable)   return false;
      if (serviceFilters.has("openNow")  && getOpenStatus(rd?.openingHours) !== "open") return false;
      if (priceFilters.size > 0 && rd?.priceLevel && !priceFilters.has(rd.priceLevel as PriceFilter)) return false;
      return true;
    });
  }, [allListings, serviceFilters, priceFilters]);

  const total = listingsData?.total ?? 0;
  const hasQuickFilters = serviceFilters.size > 0 || priceFilters.size > 0;

  const chips: Chip[] = [
    ...(filters.search     ? [{ label: `"${filters.search}"`,  onRemove: () => set("search", "") }]           : []),
    ...(filters.city       ? [{ label: filters.city,           onRemove: () => set("city", "") }]             : []),
    ...(filters.province   ? [{ label: filters.province,       onRemove: () => set("province", "") }]         : []),
    ...(filters.categoryId ? [{ label: categories?.find(c => c.id === filters.categoryId)?.name || "Category", onRemove: () => set("categoryId", undefined) }] : []),
    ...[...serviceFilters].map(f => ({ label: QUICK_FILTER_LABELS[f], onRemove: () => toggleService(f) })),
    ...[...priceFilters].map(p  => ({ label: PRICE_LABELS[p],         onRemove: () => togglePrice(p) })),
  ];
  const hasFilters = chips.length > 0;

  const FilterContent = () => (
    <div className="space-y-5">
      <div className="space-y-1.5">
        <label className="text-sm font-semibold">Cuisine / Category</label>
        <Select value={filters.categoryId?.toString() || "all"} onValueChange={v => set("categoryId", v === "all" ? undefined : parseInt(v))}>
          <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="All cuisines" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All cuisines</SelectItem>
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
        <label className="text-sm font-semibold">Services</label>
        <div className="space-y-1">
          {(Object.keys(QUICK_FILTER_LABELS) as ServiceFilter[]).map(f => (
            <label key={f} className="flex items-center gap-2 cursor-pointer py-0.5">
              <input type="checkbox" checked={serviceFilters.has(f)} onChange={() => toggleService(f)} className="rounded" />
              <span className="text-sm">{QUICK_FILTER_LABELS[f]}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="text-sm font-semibold">Price Level</label>
        <div className="space-y-1">
          {PRICE_FILTERS.map(p => (
            <label key={p} className="flex items-center gap-2 cursor-pointer py-0.5">
              <input type="checkbox" checked={priceFilters.has(p)} onChange={() => togglePrice(p)} className="rounded" />
              <span className="text-sm">{PRICE_LABELS[p]}</span>
            </label>
          ))}
        </div>
      </div>

      {hasFilters && (
        <Button variant="ghost" size="sm" onClick={clearAll} className="w-full gap-1.5 text-muted-foreground">
          <X className="w-3.5 h-3.5" /> Clear all filters
        </Button>
      )}
    </div>
  );

  return (
    <Layout>
      <div className="bg-gradient-to-b from-orange-50 to-background border-b">
        <div className="container mx-auto px-4 py-10">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-xl bg-orange-100 flex items-center justify-center shrink-0">
              <UtensilsCrossed className="w-5 h-5 text-orange-600" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-extrabold leading-tight">Restaurants</h1>
              <p className="text-sm text-muted-foreground">Discover local eateries, takeaways, and cafés near you</p>
            </div>
          </div>

          <div className="flex gap-2 mt-4 max-w-2xl">
            <div className="relative flex-1 min-w-0">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
              <Input value={filters.search} onChange={e => set("search", e.target.value)}
                placeholder="Search restaurants, cuisines..." className="pl-9" />
            </div>
            <div className="relative w-36 shrink-0">
              <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none z-10" />
              <Input value={filters.city} onChange={e => set("city", e.target.value)} placeholder="City" className="pl-9" />
            </div>
          </div>

          <div className="flex flex-wrap gap-2 mt-3">
            {(Object.keys(QUICK_FILTER_LABELS) as ServiceFilter[]).map(f => (
              <button key={f} onClick={() => toggleService(f)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                  serviceFilters.has(f)
                    ? f === "openNow" ? "bg-green-500 text-white border-green-500" : "bg-primary text-primary-foreground border-primary"
                    : "bg-background text-muted-foreground border-border hover:border-primary/40 hover:text-primary"
                }`}
              >{QUICK_FILTER_LABELS[f]}</button>
            ))}
            {PRICE_FILTERS.map(p => (
              <button key={p} onClick={() => togglePrice(p)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                  priceFilters.has(p)
                    ? "bg-amber-500 text-white border-amber-500"
                    : "bg-background text-muted-foreground border-border hover:border-amber-400/40 hover:text-amber-600"
                }`}
              >{PRICE_LABELS[p]}</button>
            ))}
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
          <SortSelect value={filters.sortBy} options={buildSortOptions(SORT_NO_PRICE, !!coords)} onChange={v => set("sortBy", v)} />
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
                {isLoading
                  ? "Loading..."
                  : hasQuickFilters
                  ? `${filteredListings.length} of ${total} restaurants`
                  : `${total} restaurant${total !== 1 ? "s" : ""} found`}
              </p>
              <div className="flex items-center gap-2 flex-wrap">
                {categories?.slice(0, 5).map(cat => (
                  <button key={cat.id}
                    onClick={() => set("categoryId", filters.categoryId === cat.id ? undefined : cat.id)}
                    className={`px-3 py-1 rounded-full text-xs font-medium transition-colors border ${
                      filters.categoryId === cat.id
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-muted text-muted-foreground border-transparent hover:border-primary/20 hover:text-primary"
                    }`}
                  >{cat.name}</button>
                ))}
                <div className="hidden lg:block">
                  <SortSelect value={filters.sortBy} options={buildSortOptions(SORT_NO_PRICE, !!coords)} onChange={v => set("sortBy", v)} />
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
                  {filteredListings.map((listing: any) => <RestaurantCard key={listing.id} listing={listing} />)}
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
                <UtensilsCrossed className="w-10 h-10 text-muted-foreground/30 mx-auto mb-4" />
                <p className="text-lg font-semibold mb-1">No restaurants found</p>
                <p className="text-muted-foreground text-sm max-w-xs mx-auto mb-4">
                  {hasFilters ? "Try different search criteria or clear your filters." : "Be the first to list your restaurant on NearMe!"}
                </p>
                {hasFilters
                  ? <Button variant="outline" onClick={clearAll}>Clear filters</Button>
                  : <Link href="/list"><Button>List your restaurant</Button></Link>}
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
