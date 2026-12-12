import { Layout } from "@/components/layout";
import { useGetListings, useGetCategories } from "@workspace/api-client-react";
import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ListingCard } from "@/components/listing-card";
import { DealCard } from "@/components/deal-card";
import { RestaurantCard } from "@/components/restaurant-card";
import { PropertyCard } from "@/components/property-card";
import { Skeleton } from "@/components/ui/skeleton";
import { useSearch, useLocation, Link } from "wouter";
import { Filter, Search, X, SlidersHorizontal } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { FilterChips, SortSelect, PriceRangeInputs, PROVINCES, SORT_ALL, buildSortOptions, type Chip } from "@/components/filter-chips";
import { useUserLocation } from "@/context/location";

const VERTICALS = [
  { id: "SERVICES",    label: "Services" },
  { id: "SHOPS_DEALS", label: "Shops & Deals" },
  { id: "RESTAURANTS", label: "Restaurants" },
  { id: "PROPERTY",    label: "Property" },
  { id: "PERSONAL",    label: "Personal" },
  { id: "JOBS",        label: "Jobs" },
  { id: "EVENTS",      label: "Events" },
];

const PRICE_TYPES = [
  { id: "FIXED",   label: "Fixed Price" },
  { id: "FROM",    label: "Starting From" },
  { id: "QUOTE",   label: "Get a Quote" },
  { id: "FREE",    label: "Free" },
  { id: "CONTACT", label: "Contact Me" },
];

interface Filters {
  vertical: string;
  search: string;
  province: string;
  city: string;
  categoryId: number | undefined;
  priceType: string;
  minRating: string;
  sortBy: string;
  verifiedOnly: boolean;
  minPrice: string;
  maxPrice: string;
  page: number;
  limit: number;
}

export default function Browse() {
  const searchString = useSearch();
  const [, setWouterLocation] = useLocation();
  const searchParams = new URLSearchParams(searchString);
  const { coords } = useUserLocation();

  const [filters, setFilters] = useState<Filters>({
    vertical:     searchParams.get("vertical") || "",
    search:       searchParams.get("search") || "",
    province:     searchParams.get("province") || "",
    city:         searchParams.get("city") || "",
    categoryId:   searchParams.get("category") ? parseInt(searchParams.get("category")!) : undefined,
    priceType:    searchParams.get("priceType") || "",
    minRating:    searchParams.get("minRating") || "",
    sortBy:       "recommended",
    verifiedOnly: false,
    minPrice:     "",
    maxPrice:     "",
    page:         1,
    limit:        12,
  });

  useEffect(() => {
    const p = new URLSearchParams(searchString);
    setFilters(prev => ({
      ...prev,
      vertical:   p.get("vertical") || "",
      search:     p.get("search") || "",
      city:       p.get("city") || "",
      categoryId: p.get("category") ? parseInt(p.get("category")!) : undefined,
      page:       1,
    }));
  }, [searchString]);

  const { data: categories } = useGetCategories(
    { vertical: filters.vertical as any },
    { query: { enabled: !!filters.vertical && filters.vertical !== "all" } as any }
  );

  const { data: listingsData, isLoading } = useGetListings({
    vertical:     (filters.vertical && filters.vertical !== "all") ? filters.vertical as any : undefined,
    search:       filters.search || undefined,
    province:     filters.province || undefined,
    city:         filters.city || undefined,
    categoryId:   filters.categoryId || undefined,
    priceType:    (filters.priceType && filters.priceType !== "all") ? filters.priceType as any : undefined,
    minRating:    filters.minRating ? parseFloat(filters.minRating) : undefined,
    sortBy:       filters.sortBy as any,
    verifiedOnly: filters.verifiedOnly || undefined,
    minPrice:     filters.minPrice ? parseFloat(filters.minPrice) : undefined,
    maxPrice:     filters.maxPrice ? parseFloat(filters.maxPrice) : undefined,
    lat:          coords?.lat,
    lng:          coords?.lng,
    limit:        filters.limit,
    offset:       (filters.page - 1) * filters.limit,
    status:       "ACTIVE",
  } as any);

  const set = (key: keyof Filters, value: any) =>
    setFilters(prev => ({ ...prev, [key]: value, page: 1 }));

  const clearAll = () => setFilters({
    vertical: "", search: "", province: "", city: "", categoryId: undefined,
    priceType: "", minRating: "", sortBy: "recommended", verifiedOnly: false,
    minPrice: "", maxPrice: "", page: 1, limit: 12,
  });

  const chips: Chip[] = [
    ...(filters.vertical && filters.vertical !== "all"
      ? [{ label: VERTICALS.find(v => v.id === filters.vertical)?.label || filters.vertical, onRemove: () => { set("vertical", ""); set("categoryId", undefined); } }]
      : []),
    ...(filters.search       ? [{ label: `"${filters.search}"`,     onRemove: () => set("search", "") }]             : []),
    ...(filters.city         ? [{ label: filters.city,              onRemove: () => set("city", "") }]               : []),
    ...(filters.province     ? [{ label: filters.province,          onRemove: () => set("province", "") }]           : []),
    ...(filters.categoryId   ? [{ label: categories?.find(c => c.id === filters.categoryId)?.name || `Category ${filters.categoryId}`, onRemove: () => set("categoryId", undefined) }] : []),
    ...(filters.priceType && filters.priceType !== "all"
      ? [{ label: PRICE_TYPES.find(p => p.id === filters.priceType)?.label || filters.priceType, onRemove: () => set("priceType", "") }]
      : []),
    ...(filters.minRating    ? [{ label: `${filters.minRating}+ Stars`, onRemove: () => set("minRating", "") }]      : []),
    ...(filters.verifiedOnly ? [{ label: "Verified only",              onRemove: () => set("verifiedOnly", false) }] : []),
    ...(filters.minPrice     ? [{ label: `From R${filters.minPrice}`,  onRemove: () => set("minPrice", "") }]        : []),
    ...(filters.maxPrice     ? [{ label: `Up to R${filters.maxPrice}`, onRemove: () => set("maxPrice", "") }]        : []),
  ];

  const hasFilters = chips.length > 0;

  const FilterContent = () => (
    <div className="space-y-5">
      <div className="space-y-1.5">
        <label className="text-sm font-medium">Search keywords</label>
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-muted-foreground" />
          <Input placeholder="Keywords..." value={filters.search} onChange={e => set("search", e.target.value)} className="pl-9" />
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="text-sm font-medium">Vertical</label>
        <Select value={filters.vertical || "all"} onValueChange={v => { set("vertical", v === "all" ? "" : v); set("categoryId", undefined); }}>
          <SelectTrigger><SelectValue placeholder="All verticals" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Verticals</SelectItem>
            {VERTICALS.map(v => <SelectItem key={v.id} value={v.id}>{v.label}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {filters.vertical && filters.vertical !== "all" && categories && categories.length > 0 && (
        <div className="space-y-1.5">
          <label className="text-sm font-medium">Category</label>
          <Select value={filters.categoryId?.toString() || "all"} onValueChange={v => set("categoryId", v === "all" ? undefined : parseInt(v))}>
            <SelectTrigger><SelectValue placeholder="All categories" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {categories.map(c => <SelectItem key={c.id} value={c.id.toString()}>{c.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      )}

      <div className="space-y-1.5">
        <label className="text-sm font-medium">Province</label>
        <Select value={filters.province || "all"} onValueChange={v => set("province", v === "all" ? "" : v)}>
          <SelectTrigger><SelectValue placeholder="All provinces" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Provinces</SelectItem>
            {PROVINCES.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5">
        <label className="text-sm font-medium">City / Town</label>
        <Input placeholder="e.g. Cape Town" value={filters.city} onChange={e => set("city", e.target.value)} />
      </div>

      <div className="space-y-1.5">
        <label className="text-sm font-medium">Price Type</label>
        <Select value={filters.priceType || "all"} onValueChange={v => set("priceType", v === "all" ? "" : v)}>
          <SelectTrigger><SelectValue placeholder="Any price type" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any</SelectItem>
            {PRICE_TYPES.map(p => <SelectItem key={p.id} value={p.id}>{p.label}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5">
        <label className="text-sm font-medium">Price Range (R)</label>
        <PriceRangeInputs
          min={filters.minPrice} max={filters.maxPrice}
          onMinChange={v => set("minPrice", v)} onMaxChange={v => set("maxPrice", v)}
        />
      </div>

      <div className="space-y-1.5">
        <label className="text-sm font-medium">Minimum Rating</label>
        <Select value={filters.minRating || "all"} onValueChange={v => set("minRating", v === "all" ? "" : v)}>
          <SelectTrigger><SelectValue placeholder="Any rating" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any</SelectItem>
            <SelectItem value="4">4+ Stars</SelectItem>
            <SelectItem value="3">3+ Stars</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <label className="flex items-center gap-2.5 cursor-pointer">
        <input
          type="checkbox"
          checked={filters.verifiedOnly}
          onChange={e => set("verifiedOnly", e.target.checked)}
          className="rounded border-border"
        />
        <span className="text-sm font-medium">Verified providers only</span>
      </label>

      {hasFilters && (
        <Button variant="outline" className="w-full" onClick={clearAll}>
          <X className="w-3.5 h-3.5 mr-1.5" /> Clear All Filters
        </Button>
      )}
    </div>
  );

  return (
    <Layout>
      <div className="bg-muted/30 border-b">
        <div className="container mx-auto px-4 py-6 flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">Browse Listings</h1>
            {!isLoading && (
              <p className="text-sm text-muted-foreground mt-0.5">
                {listingsData?.total ?? 0} listing{(listingsData?.total ?? 0) !== 1 ? "s" : ""} found
              </p>
            )}
          </div>
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline" className="lg:hidden flex items-center gap-2 shrink-0">
                <SlidersHorizontal className="w-4 h-4" />
                Filters
                {hasFilters && (
                  <span className="ml-0.5 bg-primary text-primary-foreground rounded-full text-[10px] w-4 h-4 flex items-center justify-center font-bold">
                    {chips.length}
                  </span>
                )}
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-80 overflow-y-auto">
              <SheetHeader className="mb-6"><SheetTitle>Filters</SheetTitle></SheetHeader>
              <FilterContent />
            </SheetContent>
          </Sheet>
        </div>
      </div>

      <div className="container mx-auto px-4 py-6 flex flex-col lg:flex-row gap-8">
        <div className="hidden lg:block w-60 shrink-0">
          <div className="sticky top-24">
            <p className="font-semibold mb-4 flex items-center gap-2">
              <Filter className="w-4 h-4" /> Filters
            </p>
            <FilterContent />
          </div>
        </div>

        <div className="flex-1 min-w-0">
          <FilterChips chips={chips} onClearAll={clearAll} />

          <div className="flex items-center justify-between mb-5 flex-wrap gap-2">
            <p className="text-sm text-muted-foreground">
              {isLoading ? "Loading..." : `${listingsData?.total ?? 0} result${(listingsData?.total ?? 0) !== 1 ? "s" : ""}`}
            </p>
            <SortSelect value={filters.sortBy} options={buildSortOptions(SORT_ALL, !!coords)} onChange={v => set("sortBy", v)} />
          </div>

          {isLoading ? (
            <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
              {Array.from({ length: 9 }).map((_, i) => <Skeleton key={i} className="h-80 w-full rounded-xl" />)}
            </div>
          ) : listingsData?.listings.length === 0 ? (
            <div className="text-center py-20 border border-dashed rounded-xl bg-muted/10">
              <Search className="w-10 h-10 mx-auto text-muted-foreground mb-4 opacity-40" />
              <h3 className="text-lg font-semibold mb-2">No listings found</h3>
              <p className="text-muted-foreground max-w-sm mx-auto text-sm mb-6">
                {hasFilters
                  ? "Try removing some filters or broadening your search to see more results."
                  : "No listings in this category yet. Be the first to list your service!"}
              </p>
              <div className="flex items-center justify-center gap-3 flex-wrap">
                {hasFilters && <Button variant="outline" onClick={clearAll}><X className="w-4 h-4 mr-2" /> Clear filters</Button>}
                <Link href="/list"><Button variant={hasFilters ? "ghost" : "default"}>List a service</Button></Link>
              </div>
            </div>
          ) : (
            <>
              <div className={(filters.vertical === "SHOPS_DEALS" || filters.vertical === "RESTAURANTS" || filters.vertical === "PROPERTY")
                ? "grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-4 mb-8"
                : "grid sm:grid-cols-2 xl:grid-cols-3 gap-5 mb-8"
              }>
                {listingsData?.listings.map(listing =>
                  filters.vertical === "SHOPS_DEALS"   ? <DealCard key={listing.id} listing={listing} />
                  : filters.vertical === "RESTAURANTS" ? <RestaurantCard key={listing.id} listing={listing as any} />
                  : filters.vertical === "PROPERTY"    ? <PropertyCard key={listing.id} listing={listing as any} />
                  : <ListingCard key={listing.id} listing={listing} />
                )}
              </div>

              {listingsData && listingsData.total > filters.limit && (
                <div className="flex justify-center items-center gap-3 border-t pt-6">
                  <Button variant="outline" disabled={filters.page === 1} onClick={() => set("page", filters.page - 1)}>Previous</Button>
                  <span className="text-sm font-medium text-muted-foreground">
                    Page {filters.page} of {Math.ceil(listingsData.total / filters.limit)}
                  </span>
                  <Button variant="outline" disabled={filters.page >= Math.ceil(listingsData.total / filters.limit)} onClick={() => set("page", filters.page + 1)}>Next</Button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </Layout>
  );
}
