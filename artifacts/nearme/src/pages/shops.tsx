import { Layout } from "@/components/layout";
import { DealCard } from "@/components/deal-card";
import { CategoryIcon } from "@/components/category-icon";
import { useGetListings, useGetCategoryStats } from "@workspace/api-client-react";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, MapPin, Tag, ChevronRight, SlidersHorizontal, X } from "lucide-react";
import { Link, useSearch } from "wouter";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { FilterChips, SortSelect, PriceRangeInputs, SORT_ALL, buildSortOptions, type Chip } from "@/components/filter-chips";
import { useUserLocation } from "@/context/location";

const PROMO_TABS = [
  { id: "all",        label: "NearMe Deals",  categoryId: undefined as number | undefined, isPromoted: undefined as boolean | undefined },
  { id: "repairs",    label: "Phone Repairs", categoryId: 42, isPromoted: undefined },
  { id: "acc",        label: "Accessories",   categoryId: 44, isPromoted: undefined },
  { id: "secondhand", label: "Second-hand",   categoryId: 46, isPromoted: undefined },
  { id: "local",      label: "Local Shops",   categoryId: 51, isPromoted: undefined },
  { id: "new",        label: "New Listings",  categoryId: undefined, isPromoted: undefined },
  { id: "promoted",   label: "Promoted",      categoryId: undefined, isPromoted: true },
];

export default function Shops() {
  const searchString = useSearch();
  const _sp = new URLSearchParams(searchString);
  const { coords } = useUserLocation();

  const [selectedCategory, setSelectedCategory] = useState<number | undefined>(undefined);
  const [activePromo, setActivePromo]             = useState("all");
  const [search, setSearch]                       = useState(_sp.get("search") || "");
  const [locationStr, setLocationStr]             = useState(_sp.get("city") || "");
  const [searchInput, setSearchInput]             = useState(_sp.get("search") || "");
  const [locationInput, setLocationInput]         = useState(_sp.get("city") || "");
  const [sortBy, setSortBy]                       = useState("recommended");
  const [minPrice, setMinPrice]                   = useState("");
  const [maxPrice, setMaxPrice]                   = useState("");
  const [filterSheetOpen, setFilterSheetOpen]     = useState(false);
  const [page, setPage]                           = useState(1);
  const LIMIT = 12;

  const currentPromo       = PROMO_TABS.find(t => t.id === activePromo) ?? PROMO_TABS[0];
  const effectiveCategoryId = selectedCategory ?? currentPromo.categoryId;

  const { data: categoryStats, isLoading: isCatsLoading } = useGetCategoryStats({ vertical: "SHOPS_DEALS" as any });

  const { data: listingsData, isLoading } = useGetListings({
    vertical:    "SHOPS_DEALS" as any,
    status:      "ACTIVE" as any,
    categoryId:  effectiveCategoryId,
    search:      search || undefined,
    city:        locationStr || undefined,
    isPromoted:  currentPromo.isPromoted,
    sortBy:      sortBy as any,
    minPrice:    minPrice ? parseFloat(minPrice) : undefined,
    maxPrice:    maxPrice ? parseFloat(maxPrice) : undefined,
    lat:         coords?.lat,
    lng:         coords?.lng,
    limit:       LIMIT,
    offset:      (page - 1) * LIMIT,
  } as any);

  const totalPages = Math.ceil((listingsData?.total ?? 0) / LIMIT);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearch(searchInput);
    setLocationStr(locationInput);
    setPage(1);
  };

  const clearFilters = () => {
    setSelectedCategory(undefined);
    setActivePromo("all");
    setSearch(""); setLocationStr(""); setSearchInput(""); setLocationInput("");
    setSortBy("recommended"); setMinPrice(""); setMaxPrice("");
    setPage(1);
  };

  const chips: Chip[] = [
    ...(selectedCategory && categoryStats
      ? [{ label: categoryStats.find(c => c.categoryId === selectedCategory)?.categoryName || "Category", onRemove: () => setSelectedCategory(undefined) }]
      : []),
    ...(search      ? [{ label: `"${search}"`,            onRemove: () => { setSearch(""); setSearchInput(""); } }] : []),
    ...(locationStr ? [{ label: locationStr,              onRemove: () => { setLocationStr(""); setLocationInput(""); } }] : []),
    ...(minPrice    ? [{ label: `From R${minPrice}`,      onRemove: () => setMinPrice("") }] : []),
    ...(maxPrice    ? [{ label: `Up to R${maxPrice}`,     onRemove: () => setMaxPrice("") }] : []),
  ];
  const hasFilters = !!selectedCategory || activePromo !== "all" || !!search || !!locationStr || !!minPrice || !!maxPrice;

  const SidebarContent = () => (
    <div className="space-y-0.5">
      <button
        onClick={() => { setSelectedCategory(undefined); setActivePromo("all"); }}
        className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors flex items-center justify-between group ${
          !selectedCategory && activePromo === "all"
            ? "bg-primary/10 text-primary"
            : "text-muted-foreground hover:bg-muted hover:text-foreground"
        }`}
      >
        <span>All Shops &amp; Deals</span>
        <span className="text-xs text-muted-foreground">{listingsData?.total ?? ""}</span>
      </button>
      {isCatsLoading
        ? Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-9 w-full rounded-lg" />)
        : categoryStats?.map(cat => (
          <button
            key={cat.categoryId}
            onClick={() => { setSelectedCategory(cat.categoryId); setActivePromo("all"); setPage(1); }}
            className={`w-full text-left px-3 py-2.5 rounded-lg text-sm transition-colors flex items-center gap-2.5 group ${
              selectedCategory === cat.categoryId
                ? "bg-primary/10 text-primary font-medium"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            <CategoryIcon name={cat.categoryIcon} className="w-4 h-4 shrink-0" />
            <span className="flex-1 truncate">{cat.categoryName}</span>
            <span className="text-xs opacity-60 group-hover:opacity-100 shrink-0">{cat.listingCount}</span>
            <ChevronRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-60 shrink-0" />
          </button>
        ))}
    </div>
  );

  const FilterPanelContent = () => (
    <div className="space-y-5">
      <div className="space-y-1.5">
        <label className="text-sm font-semibold">Price Range (R)</label>
        <PriceRangeInputs min={minPrice} max={maxPrice} onMinChange={setMinPrice} onMaxChange={setMaxPrice} />
      </div>
      <div className="space-y-1.5">
        <label className="text-sm font-semibold">Sort by</label>
        <SortSelect value={sortBy} options={buildSortOptions(SORT_ALL, !!coords)} onChange={v => { setSortBy(v); setPage(1); }} />
      </div>
      {hasFilters && (
        <Button variant="outline" className="w-full" onClick={clearFilters}>
          <X className="w-3.5 h-3.5 mr-1.5" /> Clear all
        </Button>
      )}
    </div>
  );

  return (
    <Layout>
      <div className="bg-gradient-to-br from-primary/10 via-primary/5 to-background border-b">
        <div className="container mx-auto px-4 py-10 md:py-14">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-1.5 bg-primary/10 text-primary px-3 py-1 rounded-full text-xs font-semibold mb-4 uppercase tracking-wide">
              <Tag className="w-3.5 h-3.5" /> Shops &amp; Deals
            </div>
            <h1 className="text-3xl md:text-4xl font-extrabold mb-2 leading-tight">
              Affordable deals <span className="text-primary">near you</span>
            </h1>
            <p className="text-muted-foreground mb-6 text-base md:text-lg max-w-xl">
              Find phone repairs, accessories, second-hand items, and local shops in your area.
            </p>
            <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-2 bg-card border rounded-xl p-2 shadow-md max-w-2xl">
              <div className="flex-1 flex items-center gap-2 px-2">
                <Search className="w-4 h-4 text-muted-foreground shrink-0" />
                <Input value={searchInput} onChange={e => setSearchInput(e.target.value)}
                  placeholder="Search for shops, repairs, accessories..."
                  className="border-0 shadow-none focus-visible:ring-0 p-0 h-9 text-sm" />
              </div>
              <div className="hidden sm:block w-px bg-border my-1" />
              <div className="flex-1 flex items-center gap-2 px-2">
                <MapPin className="w-4 h-4 text-muted-foreground shrink-0" />
                <Input value={locationInput} onChange={e => setLocationInput(e.target.value)}
                  placeholder="City or suburb"
                  className="border-0 shadow-none focus-visible:ring-0 p-0 h-9 text-sm" />
              </div>
              <Button type="submit" className="sm:w-auto w-full">Search</Button>
            </form>
          </div>
          <div className="mt-6 flex gap-3 flex-wrap">
            <Button asChild size="sm"><Link href="/browse?vertical=SHOPS_DEALS">Browse all deals</Link></Button>
            <Button asChild size="sm" variant="outline"><Link href="/list">List an item or shop</Link></Button>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-6">
        <div className="lg:hidden mb-4">
          <div className="flex items-center gap-2 mb-3">
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="outline" size="sm" className="gap-1.5 shrink-0">
                  <SlidersHorizontal className="w-3.5 h-3.5" /> Categories
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-72 overflow-y-auto">
                <SheetHeader className="mb-4"><SheetTitle>Departments</SheetTitle></SheetHeader>
                <SidebarContent />
              </SheetContent>
            </Sheet>

            <Sheet open={filterSheetOpen} onOpenChange={setFilterSheetOpen}>
              <SheetTrigger asChild>
                <Button variant="outline" size="sm" className="gap-1.5 shrink-0">
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  Filters
                  {(!!minPrice || !!maxPrice) && (
                    <span className="bg-primary text-primary-foreground rounded-full text-[10px] w-4 h-4 flex items-center justify-center font-bold">
                      {[minPrice, maxPrice].filter(Boolean).length}
                    </span>
                  )}
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-72 overflow-y-auto">
                <SheetHeader className="mb-5"><SheetTitle>Filters &amp; Sort</SheetTitle></SheetHeader>
                <FilterPanelContent />
              </SheetContent>
            </Sheet>

            <div className="flex overflow-x-auto gap-2 no-scrollbar pb-0.5 flex-1">
              {categoryStats?.slice(0, 8).map(cat => (
                <button key={cat.categoryId}
                  onClick={() => { setSelectedCategory(cat.categoryId); setPage(1); }}
                  className={`whitespace-nowrap px-3 py-1.5 rounded-full text-xs font-medium transition-colors shrink-0 flex items-center gap-1.5 ${
                    selectedCategory === cat.categoryId ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-muted/70"
                  }`}
                >
                  <CategoryIcon name={cat.categoryIcon} className="w-3 h-3" />
                  {cat.categoryName}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex gap-6">
          <aside className="hidden lg:block w-56 shrink-0">
            <div className="sticky top-20 space-y-5">
              <div className="bg-card border rounded-xl p-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground px-3 mb-2">Departments</p>
                <SidebarContent />
              </div>
              <div className="bg-card border rounded-xl p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Filters</p>
                <FilterPanelContent />
              </div>
            </div>
          </aside>

          <div className="flex-1 min-w-0">
            <div className="flex overflow-x-auto no-scrollbar gap-1.5 pb-1 mb-5">
              {PROMO_TABS.map(tab => (
                <button key={tab.id}
                  onClick={() => { setActivePromo(tab.id); setSelectedCategory(undefined); setPage(1); }}
                  className={`whitespace-nowrap px-4 py-1.5 rounded-full text-sm font-medium transition-all shrink-0 ${
                    activePromo === tab.id && !selectedCategory
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "bg-muted text-muted-foreground hover:bg-muted/70 hover:text-foreground"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <FilterChips chips={chips} onClearAll={clearFilters} />

            <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
              {!isLoading && (
                <p className="text-sm text-muted-foreground">
                  {listingsData?.total ?? 0} deal{(listingsData?.total ?? 0) !== 1 ? "s" : ""} found
                </p>
              )}
              <div className="hidden lg:block">
                <SortSelect value={sortBy} options={buildSortOptions(SORT_ALL, !!coords)} onChange={v => { setSortBy(v); setPage(1); }} />
              </div>
            </div>

            {isLoading ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-4">
                {Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-64 rounded-xl" />)}
              </div>
            ) : listingsData?.listings.length === 0 ? (
              <div className="text-center py-16 border border-dashed rounded-xl bg-muted/10">
                <Tag className="w-10 h-10 mx-auto text-muted-foreground mb-4 opacity-30" />
                <h3 className="text-lg font-semibold mb-2">No deals found</h3>
                <p className="text-muted-foreground text-sm max-w-xs mx-auto mb-6">
                  {hasFilters ? "Try a different category, price range, or clear your filters." : "Try a different category or broaden your search."}
                </p>
                <div className="flex gap-3 justify-center flex-wrap">
                  {hasFilters && <Button variant="outline" onClick={clearFilters}><X className="w-3.5 h-3.5 mr-1.5" /> Clear filters</Button>}
                  <Button asChild variant={hasFilters ? "ghost" : "default"}><Link href="/list">List an item</Link></Button>
                </div>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-4 mb-8">
                  {listingsData?.listings.map(listing => <DealCard key={listing.id} listing={listing} />)}
                </div>
                {totalPages > 1 && (
                  <div className="flex justify-center items-center gap-3 border-t pt-6">
                    <Button variant="outline" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</Button>
                    <span className="text-sm text-muted-foreground">Page {page} of {totalPages}</span>
                    <Button variant="outline" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</Button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
