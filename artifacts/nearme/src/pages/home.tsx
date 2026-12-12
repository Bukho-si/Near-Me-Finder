import { Layout } from "@/components/layout";
import { useGetFeaturedListings, useGetCategoryStats, useGetListings } from "@workspace/api-client-react";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, MapPin, ShieldCheck, Star, MessageCircle, ArrowRight, CheckCircle2, Users, Zap, ChevronDown, LayoutGrid } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ListingCard } from "@/components/listing-card";
import { DealCard } from "@/components/deal-card";
import { RestaurantCard } from "@/components/restaurant-card";
import { PropertyCard } from "@/components/property-card";
import { PersonalCard } from "@/components/personal-card";
import { JobCard } from "@/components/job-card";
import { EventCard } from "@/components/event-card";
import { ActivityCard } from "@/components/activity-card";
import { CategoryIcon } from "@/components/category-icon";
import { Skeleton } from "@/components/ui/skeleton";
import { Link, useLocation } from "wouter";
import { useUserLocation } from "@/context/location";

const VERTICALS = [
  { id: "SERVICES", label: "Services", live: true },
  { id: "SHOPS_DEALS", label: "Shops & Deals", live: true },
  { id: "RESTAURANTS", label: "Restaurants", live: true },
  { id: "PROPERTY", label: "Property", live: true },
  { id: "PERSONAL", label: "Personal", live: true },
  { id: "JOBS", label: "Jobs", live: true },
  { id: "EVENTS", label: "Events", live: true },
  { id: "SPORTS_ACTIVITIES", label: "Sports & Activities", live: true },
];

const HOW_IT_WORKS = [
  {
    step: "01",
    icon: Search,
    title: "Search nearby",
    desc: "Type what you need — cleaning, tutoring, a plumber — and add your city or suburb to find local providers instantly.",
  },
  {
    step: "02",
    icon: Users,
    title: "Compare trusted providers",
    desc: "Browse verified listings with real ratings and reviews from South African customers. See prices upfront, no surprises.",
  },
  {
    step: "03",
    icon: MessageCircle,
    title: "Contact and hire",
    desc: "Message any provider directly on WhatsApp. No login, no middleman — just a quick chat to get the job done.",
  },
];

const SERVICE_QUICK_CHIPS = [
  { id: 1, label: "Cleaning" },
  { id: 2, label: "Plumbing" },
  { id: 3, label: "Electrical" },
  { id: 4, label: "Painting" },
  { id: 5, label: "Gardening" },
  { id: 6, label: "Tutoring" },
];

const RESTAURANT_QUICK_CHIPS = [
  { id: 15, label: "Kota & Local Food" },
  { id: 13, label: "Fast Food" },
  { id: 16, label: "Coffee Shops" },
  { id: 67, label: "Braai & Grill" },
  { id: 69, label: "Pizza" },
  { id: 77, label: "Shisanyama" },
];

const PROPERTY_QUICK_CHIPS = [
  { id: 19, label: "Rooms" },
  { id: 20, label: "Apartments" },
  { id: 21, label: "Houses" },
  { id: 22, label: "Student Accommodation" },
  { id: 23, label: "Commercial" },
  { id: 88, label: "Backyard Rooms" },
];

const PERSONAL_QUICK_CHIPS = [
  { id: 92, label: "Plus-Ones" },
  { id: 93, label: "Activity Partners" },
  { id: 95, label: "Dating" },
  { id: 96, label: "Travel Buddies" },
  { id: 97, label: "Gym & Sport" },
  { id: 101, label: "Study Partners" },
];

const JOBS_QUICK_CHIPS = [
  { id: 104, label: "Full-time" },
  { id: 30, label: "Part-time" },
  { id: 33, label: "Freelance" },
  { id: 105, label: "Graduate & Internships" },
  { id: 106, label: "Remote Work" },
  { id: 32, label: "Trade Work" },
];

const EVENTS_QUICK_CHIPS = [
  { id: 36, label: "Concerts" },
  { id: 37, label: "Comedy" },
  { id: 38, label: "Markets" },
  { id: 39, label: "Nightlife" },
  { id: 40, label: "Sports" },
  { id: 117, label: "Family & Kids" },
];

const SPORTS_QUICK_CHIPS = [
  { id: 125, label: "Soccer" },
  { id: 126, label: "Running" },
  { id: 127, label: "Gym" },
  { id: 128, label: "Hiking" },
  { id: 129, label: "Cycling" },
  { id: 130, label: "Yoga" },
];

const TRUST_SIGNALS = [
  { icon: ShieldCheck, title: "Verified Providers", desc: "Every provider is reviewed before going live on NearMe." },
  { icon: Star, title: "Genuine Reviews", desc: "Real feedback from real South African customers." },
  { icon: Zap, title: "WhatsApp First", desc: "Connect instantly via WhatsApp — no apps, no friction." },
];

export default function Home() {
  const [activeVertical, setActiveVertical] = useState<string>("SERVICES");
  const [search, setSearch] = useState("");
  const [locationStr, setLocationStr] = useState("");
  const [, setLocation] = useLocation();
  const { coords } = useUserLocation();

  const { data: featuredListings, isLoading: isListingsLoading } = useGetFeaturedListings({
    vertical: activeVertical as any,
    limit: 6,
  });

  const { data: categoryStats, isLoading: isCategoriesLoading } = useGetCategoryStats({
    vertical: activeVertical as any,
  });

  const { data: recentData, isLoading: isRecentLoading } = useGetListings({
    vertical: activeVertical as any,
    status: "ACTIVE" as any,
    sortBy: coords ? "nearest" as any : undefined,
    lat: coords?.lat,
    lng: coords?.lng,
    limit: 6,
  });
  const recentListings = recentData?.listings ?? [];

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (search) params.append("search", search);
    if (locationStr) params.append("city", locationStr);
    if (activeVertical === "SHOPS_DEALS") {
      setLocation(`/shops?${params.toString()}`);
    } else if (activeVertical === "RESTAURANTS") {
      setLocation(`/restaurants?${params.toString()}`);
    } else if (activeVertical === "PROPERTY") {
      setLocation(`/property?${params.toString()}`);
    } else if (activeVertical === "PERSONAL") {
      setLocation(`/personal?${params.toString()}`);
    } else if (activeVertical === "JOBS") {
      setLocation(`/jobs?${params.toString()}`);
    } else if (activeVertical === "EVENTS") {
      setLocation(`/events?${params.toString()}`);
    } else if (activeVertical === "SPORTS_ACTIVITIES") {
      setLocation(`/activities?${params.toString()}`);
    } else {
      params.append("vertical", activeVertical);
      setLocation(`/browse?${params.toString()}`);
    }
  };

  const activeVerticalData = VERTICALS.find(v => v.id === activeVertical);

  return (
    <Layout>
      {/* Hero */}
      <div className="bg-gradient-to-b from-primary/8 to-background border-b">
        <div className="container mx-auto px-4 py-14 md:py-20 text-center">
          <div className="inline-flex items-center gap-1.5 bg-primary/10 text-primary px-3 py-1 rounded-full text-xs font-semibold mb-5 uppercase tracking-wide">
            <ShieldCheck className="w-3.5 h-3.5" /> South Africa's local marketplace
          </div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold mb-4 tracking-tight text-foreground leading-tight">
            Find trusted services<br className="hidden sm:block" /> <span className="text-primary">near you.</span>
          </h1>
          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-10">
            Search local services, shops, deals, restaurants, property, jobs, events, and social plans across South Africa.
          </p>

          <form onSubmit={handleSearch} className="max-w-3xl mx-auto bg-card p-2 rounded-xl shadow-lg border flex flex-col sm:flex-row gap-2">
            <div className="flex-1 flex items-center relative">
              <Search className="w-5 h-5 absolute left-3 text-muted-foreground pointer-events-none" />
              <Input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="What are you looking for?"
                className="pl-10 border-0 shadow-none focus-visible:ring-0 text-base"
                data-testid="input-search"
              />
            </div>
            <div className="hidden sm:block w-px bg-border my-1.5" />
            <div className="flex-1 flex items-center relative">
              <MapPin className="w-5 h-5 absolute left-3 text-muted-foreground pointer-events-none" />
              <Input
                value={locationStr}
                onChange={e => setLocationStr(e.target.value)}
                placeholder="City or suburb (e.g. Sandton)"
                className="pl-10 border-0 shadow-none focus-visible:ring-0 text-base"
                data-testid="input-location"
              />
            </div>
            <Button type="submit" size="lg" className="w-full sm:w-auto px-8 font-semibold" data-testid="button-search">
              Search
            </Button>
          </form>

          {/* Quick links */}
          <div className="flex flex-wrap justify-center gap-2 mt-6 text-sm">
            {["Cleaning", "Plumbing", "Electrical", "Tutoring", "Transport"].map(term => (
              <button
                key={term}
                onClick={() => { setSearch(term); setLocation(`/browse?search=${term}&vertical=SERVICES`); }}
                className="px-3 py-1 rounded-full bg-background border hover:border-primary hover:text-primary transition-colors text-muted-foreground"
              >
                {term}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-10">
        {/* Vertical tabs */}
        <div className="flex overflow-x-auto pb-2 mb-10 gap-2 no-scrollbar snap-x">
          {VERTICALS.map(vertical => (
            <button
              key={vertical.id}
              onClick={() => vertical.live && setActiveVertical(vertical.id)}
              className={`relative whitespace-nowrap px-5 py-2.5 rounded-full font-medium transition-all snap-start shrink-0 ${
                activeVertical === vertical.id
                  ? "bg-primary text-primary-foreground shadow-md"
                  : vertical.live
                  ? "bg-muted text-muted-foreground hover:bg-muted/80 hover:text-foreground"
                  : "bg-muted/50 text-muted-foreground/50 cursor-not-allowed"
              }`}
              data-testid={`tab-${vertical.id}`}
            >
              {vertical.label}
              {!vertical.live && (
                <span className="ml-1.5 text-[10px] font-semibold uppercase tracking-wide opacity-60">Soon</span>
              )}
            </button>
          ))}
        </div>

        {/* Category Browser */}
        <section className="mb-12">
          {!activeVerticalData?.live ? (
            <div className="py-14 text-center border border-dashed rounded-2xl bg-muted/10">
              <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
                <Zap className="w-5 h-5 text-muted-foreground" />
              </div>
              <p className="text-lg font-semibold mb-1">Coming Soon</p>
              <p className="text-muted-foreground text-sm max-w-xs mx-auto">
                {activeVertical.charAt(0) + activeVertical.slice(1).toLowerCase()} listings are on their way. Be the first to list when we launch.
              </p>
              <Link href="/list" className="mt-4 inline-block">
                <Button variant="outline" size="sm" className="mt-4">Register interest</Button>
              </Link>
            </div>

          ) : activeVertical === "SERVICES" ? (
            /* ── Services: compact dropdown + quick chips ── */
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold">Browse services</h2>
                <Link href="/browse?vertical=SERVICES" className="text-primary hover:underline font-medium text-sm flex items-center gap-1">
                  See all listings <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Department dropdown */}
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="h-9 gap-2 pr-3 font-medium">
                      <LayoutGrid className="w-4 h-4 text-primary" />
                      All categories
                      <ChevronDown className="w-3.5 h-3.5 text-muted-foreground ml-0.5" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent align="start" className="w-[400px] p-2 max-h-[420px] overflow-y-auto">
                    {isCategoriesLoading
                      ? <div className="grid grid-cols-2 gap-0.5">{Array.from({ length: 12 }).map((_, i) => <Skeleton key={i} className="h-10 rounded-lg" />)}</div>
                      : (
                        <div className="grid grid-cols-2 gap-0.5">
                          {categoryStats?.map(cat => (
                            <Link key={cat.categoryId} href={`/browse?vertical=SERVICES&category=${cat.categoryId}`}>
                              <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg hover:bg-muted transition-colors cursor-pointer group">
                                <CategoryIcon name={cat.categoryIcon} className="w-4 h-4 text-primary shrink-0" />
                                <span className="text-sm flex-1 truncate group-hover:text-primary transition-colors">{cat.categoryName}</span>
                                <span className="text-xs text-muted-foreground tabular-nums">{cat.listingCount}</span>
                              </div>
                            </Link>
                          ))}
                        </div>
                      )
                    }
                  </PopoverContent>
                </Popover>

                {/* Quick chips */}
                {SERVICE_QUICK_CHIPS.map(chip => (
                  <Link key={chip.id} href={`/browse?vertical=SERVICES&category=${chip.id}`}>
                    <button className="h-9 px-4 rounded-full text-sm font-medium bg-muted text-muted-foreground hover:bg-primary/10 hover:text-primary transition-colors border border-transparent hover:border-primary/20">
                      {chip.label}
                    </button>
                  </Link>
                ))}
              </div>
            </div>

          ) : activeVertical === "RESTAURANTS" ? (
            /* ── Restaurants: quick chips ── */
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold">Find a restaurant near you</h2>
                <Link href="/restaurants" className="text-primary hover:underline font-medium text-sm flex items-center gap-1">
                  See all <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="h-9 gap-2 pr-3 font-medium">
                      <LayoutGrid className="w-4 h-4 text-primary" />
                      All cuisines
                      <ChevronDown className="w-3.5 h-3.5 text-muted-foreground ml-0.5" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent align="start" className="w-[360px] p-2 max-h-[380px] overflow-y-auto">
                    {isCategoriesLoading
                      ? <div className="grid grid-cols-2 gap-0.5">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-10 rounded-lg" />)}</div>
                      : (
                        <div className="grid grid-cols-2 gap-0.5">
                          {categoryStats?.map(cat => (
                            <Link key={cat.categoryId} href={`/restaurants?category=${cat.categoryId}`}>
                              <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg hover:bg-muted transition-colors cursor-pointer group">
                                <CategoryIcon name={cat.categoryIcon} className="w-4 h-4 text-primary shrink-0" />
                                <span className="text-sm flex-1 truncate group-hover:text-primary transition-colors">{cat.categoryName}</span>
                                <span className="text-xs text-muted-foreground tabular-nums">{cat.listingCount}</span>
                              </div>
                            </Link>
                          ))}
                        </div>
                      )
                    }
                  </PopoverContent>
                </Popover>
                {RESTAURANT_QUICK_CHIPS.map(chip => (
                  <Link key={chip.id} href={`/restaurants?category=${chip.id}`}>
                    <button className="h-9 px-4 rounded-full text-sm font-medium bg-muted text-muted-foreground hover:bg-primary/10 hover:text-primary transition-colors border border-transparent hover:border-primary/20">
                      {chip.label}
                    </button>
                  </Link>
                ))}
              </div>
            </div>

          ) : activeVertical === "PROPERTY" ? (
            /* ── Property: quick chips ── */
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold">Find property near you</h2>
                <Link href="/property" className="text-primary hover:underline font-medium text-sm flex items-center gap-1">
                  See all <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="h-9 gap-2 pr-3 font-medium">
                      <LayoutGrid className="w-4 h-4 text-primary" />
                      All types
                      <ChevronDown className="w-3.5 h-3.5 text-muted-foreground ml-0.5" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent align="start" className="w-[360px] p-2 max-h-[380px] overflow-y-auto">
                    {isCategoriesLoading
                      ? <div className="grid grid-cols-2 gap-0.5">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-10 rounded-lg" />)}</div>
                      : (
                        <div className="grid grid-cols-2 gap-0.5">
                          {categoryStats?.map(cat => (
                            <Link key={cat.categoryId} href={`/property?category=${cat.categoryId}`}>
                              <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg hover:bg-muted transition-colors cursor-pointer group">
                                <CategoryIcon name={cat.categoryIcon} className="w-4 h-4 text-primary shrink-0" />
                                <span className="text-sm flex-1 truncate group-hover:text-primary transition-colors">{cat.categoryName}</span>
                                <span className="text-xs text-muted-foreground tabular-nums">{cat.listingCount}</span>
                              </div>
                            </Link>
                          ))}
                        </div>
                      )
                    }
                  </PopoverContent>
                </Popover>
                {PROPERTY_QUICK_CHIPS.map(chip => (
                  <Link key={chip.id} href={`/property?category=${chip.id}`}>
                    <button className="h-9 px-4 rounded-full text-sm font-medium bg-muted text-muted-foreground hover:bg-primary/10 hover:text-primary transition-colors border border-transparent hover:border-primary/20">
                      {chip.label}
                    </button>
                  </Link>
                ))}
              </div>
            </div>

          ) : activeVertical === "PERSONAL" ? (
            /* ── Personal: quick chips ── */
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold">Find plans and people near you</h2>
                <Link href="/personal" className="text-primary hover:underline font-medium text-sm flex items-center gap-1">
                  See all <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="h-9 gap-2 pr-3 font-medium">
                      <LayoutGrid className="w-4 h-4 text-primary" />
                      All categories
                      <ChevronDown className="w-3.5 h-3.5 text-muted-foreground ml-0.5" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent align="start" className="w-[360px] p-2 max-h-[380px] overflow-y-auto">
                    {isCategoriesLoading
                      ? <div className="grid grid-cols-2 gap-0.5">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-10 rounded-lg" />)}</div>
                      : (
                        <div className="grid grid-cols-2 gap-0.5">
                          {categoryStats?.map(cat => (
                            <Link key={cat.categoryId} href={`/personal?category=${cat.categoryId}`}>
                              <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg hover:bg-muted transition-colors cursor-pointer group">
                                <CategoryIcon name={cat.categoryIcon} className="w-4 h-4 text-violet-600 shrink-0" />
                                <span className="text-sm flex-1 truncate group-hover:text-violet-600 transition-colors">{cat.categoryName}</span>
                                <span className="text-xs text-muted-foreground tabular-nums">{cat.listingCount}</span>
                              </div>
                            </Link>
                          ))}
                        </div>
                      )
                    }
                  </PopoverContent>
                </Popover>
                {PERSONAL_QUICK_CHIPS.map(chip => (
                  <Link key={chip.id} href={`/personal?category=${chip.id}`}>
                    <button className="h-9 px-4 rounded-full text-sm font-medium bg-violet-50 text-violet-700 hover:bg-violet-100 transition-colors border border-violet-200">
                      {chip.label}
                    </button>
                  </Link>
                ))}
              </div>
            </div>

          ) : activeVertical === "JOBS" ? (
            /* ── Jobs: quick chips ── */
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold">Find jobs near you</h2>
                <Link href="/jobs" className="text-primary hover:underline font-medium text-sm flex items-center gap-1">
                  See all <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="h-9 gap-2 pr-3 font-medium">
                      <LayoutGrid className="w-4 h-4 text-primary" />
                      All categories
                      <ChevronDown className="w-3.5 h-3.5 text-muted-foreground ml-0.5" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent align="start" className="w-[360px] p-2 max-h-[380px] overflow-y-auto">
                    {isCategoriesLoading
                      ? <div className="grid grid-cols-2 gap-0.5">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-10 rounded-lg" />)}</div>
                      : (
                        <div className="grid grid-cols-2 gap-0.5">
                          {categoryStats?.map(cat => (
                            <Link key={cat.categoryId} href={`/jobs?category=${cat.categoryId}`}>
                              <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg hover:bg-muted transition-colors cursor-pointer group">
                                <CategoryIcon name={cat.categoryIcon} className="w-4 h-4 text-amber-600 shrink-0" />
                                <span className="text-sm flex-1 truncate group-hover:text-amber-700 transition-colors">{cat.categoryName}</span>
                                <span className="text-xs text-muted-foreground tabular-nums">{cat.listingCount}</span>
                              </div>
                            </Link>
                          ))}
                        </div>
                      )
                    }
                  </PopoverContent>
                </Popover>
                {JOBS_QUICK_CHIPS.map(chip => (
                  <Link key={chip.id} href={`/jobs?category=${chip.id}`}>
                    <button className="h-9 px-4 rounded-full text-sm font-medium bg-amber-50 text-amber-700 hover:bg-amber-100 transition-colors border border-amber-200">
                      {chip.label}
                    </button>
                  </Link>
                ))}
              </div>
            </div>

          ) : activeVertical === "EVENTS" ? (
            /* ── Events: quick chips ── */
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold">Find events near you</h2>
                <Link href="/events" className="text-primary hover:underline font-medium text-sm flex items-center gap-1">
                  See all <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="h-9 gap-2 pr-3 font-medium">
                      <LayoutGrid className="w-4 h-4 text-primary" />
                      All categories
                      <ChevronDown className="w-3.5 h-3.5 text-muted-foreground ml-0.5" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent align="start" className="w-[360px] p-2 max-h-[380px] overflow-y-auto">
                    {isCategoriesLoading
                      ? <div className="grid grid-cols-2 gap-0.5">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-10 rounded-lg" />)}</div>
                      : (
                        <div className="grid grid-cols-2 gap-0.5">
                          {categoryStats?.map(cat => (
                            <Link key={cat.categoryId} href={`/events?category=${cat.categoryId}`}>
                              <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg hover:bg-muted transition-colors cursor-pointer group">
                                <CategoryIcon name={cat.categoryIcon} className="w-4 h-4 text-orange-600 shrink-0" />
                                <span className="text-sm flex-1 truncate group-hover:text-orange-600 transition-colors">{cat.categoryName}</span>
                                <span className="text-xs text-muted-foreground tabular-nums">{cat.listingCount}</span>
                              </div>
                            </Link>
                          ))}
                        </div>
                      )
                    }
                  </PopoverContent>
                </Popover>
                {EVENTS_QUICK_CHIPS.map(chip => (
                  <Link key={chip.id} href={`/events?category=${chip.id}`}>
                    <button className="h-9 px-4 rounded-full text-sm font-medium bg-orange-50 text-orange-700 hover:bg-orange-100 transition-colors border border-orange-200">
                      {chip.label}
                    </button>
                  </Link>
                ))}
              </div>
            </div>

          ) : activeVertical === "SPORTS_ACTIVITIES" ? (
            /* ── Sports & Activities: quick chips ── */
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold">Find sports and activities near you</h2>
                <Link href="/activities" className="text-primary hover:underline font-medium text-sm flex items-center gap-1">
                  See all <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="h-9 gap-2 pr-3 font-medium">
                      <LayoutGrid className="w-4 h-4 text-primary" />
                      All activities
                      <ChevronDown className="w-3.5 h-3.5 text-muted-foreground ml-0.5" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent align="start" className="w-[360px] p-2 max-h-[380px] overflow-y-auto">
                    {isCategoriesLoading
                      ? <div className="grid grid-cols-2 gap-0.5">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-10 rounded-lg" />)}</div>
                      : (
                        <div className="grid grid-cols-2 gap-0.5">
                          {categoryStats?.map(cat => (
                            <Link key={cat.categoryId} href={`/activities?category=${cat.categoryId}`}>
                              <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg hover:bg-muted transition-colors cursor-pointer group">
                                <CategoryIcon name={cat.categoryIcon} className="w-4 h-4 text-green-600 shrink-0" />
                                <span className="text-sm flex-1 truncate group-hover:text-green-600 transition-colors">{cat.categoryName}</span>
                                <span className="text-xs text-muted-foreground tabular-nums">{cat.listingCount}</span>
                              </div>
                            </Link>
                          ))}
                        </div>
                      )
                    }
                  </PopoverContent>
                </Popover>
                {SPORTS_QUICK_CHIPS.map(chip => (
                  <Link key={chip.id} href={`/activities?category=${chip.id}`}>
                    <button className="h-9 px-4 rounded-full text-sm font-medium bg-green-50 text-green-700 hover:bg-green-100 transition-colors border border-green-200">
                      {chip.label}
                    </button>
                  </Link>
                ))}
              </div>
            </div>

          ) : (
            /* ── Other live verticals (Shops & Deals etc): category card grid ── */
            <div>
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-2xl font-bold">Browse by Category</h2>
                  <p className="text-sm text-muted-foreground mt-1">
                    {activeVertical === "SHOPS_DEALS" ? "Find deals by department" : "Find the right service for your home or business"}
                  </p>
                </div>
                <Link
                  href={activeVertical === "SHOPS_DEALS" ? "/shops" : `/browse?vertical=${activeVertical}`}
                  className="text-primary hover:underline font-medium text-sm flex items-center gap-1"
                >
                  {activeVertical === "SHOPS_DEALS" ? "Open Shops & Deals" : "See all listings"} <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                {isCategoriesLoading
                  ? Array.from({ length: 12 }).map((_, i) => <Skeleton key={i} className="h-24 w-full rounded-xl" />)
                  : categoryStats?.slice(0, 12).map(category => (
                    <Link
                      key={category.categoryId}
                      href={activeVertical === "SHOPS_DEALS"
                        ? `/shops`
                        : `/browse?vertical=${activeVertical}&category=${category.categoryId}`}
                    >
                      <div className="bg-card border hover:border-primary/60 hover:shadow-md transition-all rounded-xl p-3 flex flex-col items-center justify-center text-center h-24 cursor-pointer group">
                        <CategoryIcon
                          name={category.categoryIcon}
                          className="w-6 h-6 mb-2 text-primary group-hover:scale-110 transition-transform"
                        />
                        <span className="font-medium text-[11px] leading-tight line-clamp-2">{category.categoryName}</span>
                        <span className="text-[10px] text-muted-foreground mt-0.5">{category.listingCount}</span>
                      </div>
                    </Link>
                  ))}
              </div>
            </div>
          )}
        </section>

        {/* Popular / Affordable listings */}
        {activeVerticalData?.live && (
          <section className="mb-16">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-2xl font-bold">
                  {activeVertical === "SHOPS_DEALS" ? "Affordable shops and deals nearby"
                    : activeVertical === "RESTAURANTS" ? "Food spots near you"
                    : activeVertical === "PROPERTY" ? "Properties near you"
                    : activeVertical === "PERSONAL" ? "Social plans near you"
                    : activeVertical === "JOBS" ? "Jobs near you"
                    : activeVertical === "EVENTS" ? "Events near you"
                    : activeVertical === "SPORTS_ACTIVITIES" ? "Activities near you"
                    : "Popular services near you"}
                </h2>
                <p className="text-sm text-muted-foreground mt-1">
                  {activeVertical === "SHOPS_DEALS"
                    ? "Promoted shops, repairs, accessories, and second-hand items across South Africa"
                    : activeVertical === "RESTAURANTS"
                    ? "Discover kota spots, shisanyama, coffee shops, takeaways, and restaurants nearby."
                    : activeVertical === "PROPERTY"
                    ? "Discover rooms, apartments, houses, student accommodation, and commercial spaces nearby."
                    : activeVertical === "PERSONAL"
                    ? "Find the right plus-one, activity partner, friend, or date — not the event itself."
                    : activeVertical === "JOBS"
                    ? "Browse full-time, part-time, freelance, and remote job opportunities across South Africa."
                    : activeVertical === "EVENTS"
                    ? "Concerts, comedy, markets, festivals, community events, and things to do near you."
                    : activeVertical === "SPORTS_ACTIVITIES"
                    ? "Discover soccer games, running clubs, gym groups, hiking, fitness classes, hobbies, and activities nearby."
                    : "Top-rated and promoted providers across South Africa"}
                </p>
              </div>
              <Link
                href={activeVertical === "SHOPS_DEALS" ? "/shops" : activeVertical === "RESTAURANTS" ? "/restaurants" : activeVertical === "PROPERTY" ? "/property" : activeVertical === "PERSONAL" ? "/personal" : activeVertical === "JOBS" ? "/jobs" : activeVertical === "EVENTS" ? "/events" : activeVertical === "SPORTS_ACTIVITIES" ? "/activities" : `/browse?vertical=${activeVertical}`}
                className="text-primary hover:underline font-medium text-sm flex items-center gap-1"
              >
                {activeVertical === "SHOPS_DEALS" ? "Browse all deals" : activeVertical === "RESTAURANTS" ? "All restaurants" : activeVertical === "PROPERTY" ? "All properties" : activeVertical === "PERSONAL" ? "Browse all plans" : activeVertical === "JOBS" ? "All jobs" : activeVertical === "EVENTS" ? "All events" : activeVertical === "SPORTS_ACTIVITIES" ? "All activities" : "See more"} <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className={(activeVertical === "SHOPS_DEALS" || activeVertical === "RESTAURANTS" || activeVertical === "PROPERTY" || activeVertical === "PERSONAL" || activeVertical === "JOBS" || activeVertical === "EVENTS" || activeVertical === "SPORTS_ACTIVITIES")
              ? "grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4"
              : "grid sm:grid-cols-2 lg:grid-cols-3 gap-6"
            }>
              {isListingsLoading
                ? Array.from({ length: (activeVertical === "SHOPS_DEALS" || activeVertical === "RESTAURANTS" || activeVertical === "PROPERTY" || activeVertical === "PERSONAL" || activeVertical === "JOBS" || activeVertical === "EVENTS" || activeVertical === "SPORTS_ACTIVITIES") ? 8 : 6 }).map((_, i) => (
                    <Skeleton key={i} className={(activeVertical === "SHOPS_DEALS" || activeVertical === "RESTAURANTS" || activeVertical === "PROPERTY" || activeVertical === "PERSONAL" || activeVertical === "JOBS" || activeVertical === "EVENTS" || activeVertical === "SPORTS_ACTIVITIES") ? "h-64 w-full rounded-xl" : "h-80 w-full rounded-xl"} />
                  ))
                : featuredListings && featuredListings.length > 0
                ? featuredListings.map(listing =>
                    activeVertical === "SHOPS_DEALS"
                      ? <DealCard key={listing.id} listing={listing} />
                      : activeVertical === "RESTAURANTS"
                      ? <RestaurantCard key={listing.id} listing={listing as any} />
                      : activeVertical === "PROPERTY"
                      ? <PropertyCard key={listing.id} listing={listing as any} />
                      : activeVertical === "PERSONAL"
                      ? <PersonalCard key={listing.id} listing={listing as any} />
                      : activeVertical === "JOBS"
                      ? <JobCard key={listing.id} listing={listing as any} />
                      : activeVertical === "EVENTS"
                      ? <EventCard key={listing.id} listing={listing as any} />
                      : activeVertical === "SPORTS_ACTIVITIES"
                      ? <ActivityCard key={listing.id} listing={listing as any} />
                      : <ListingCard key={listing.id} listing={listing} />
                  )
                : (
                  <div className="col-span-full py-10 text-center text-muted-foreground border border-dashed rounded-xl">
                    No featured listings yet.
                  </div>
                )}
            </div>
          </section>
        )}

        {/* Recently listed */}
        {activeVerticalData?.live && (
          <section className="mb-16">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-2xl font-bold">
                  {activeVertical === "SHOPS_DEALS" ? "New listings"
                    : activeVertical === "RESTAURANTS" ? "Newly listed restaurants"
                    : activeVertical === "PROPERTY" ? "Latest properties"
                    : activeVertical === "PERSONAL" ? "Latest plans posted"
                    : activeVertical === "JOBS" ? "Latest job listings"
                    : activeVertical === "EVENTS" ? "Upcoming events"
                    : "Recently listed"}
                </h2>
                <p className="text-sm text-muted-foreground mt-1">
                  {activeVertical === "SHOPS_DEALS"
                    ? "Fresh deals and shops just added on NearMe"
                    : activeVertical === "RESTAURANTS"
                    ? "Restaurants that just joined NearMe"
                    : activeVertical === "PROPERTY"
                    ? "New rooms, apartments, and spaces just listed on NearMe"
                    : activeVertical === "PERSONAL"
                    ? "New companion posts and social plans just added"
                    : activeVertical === "JOBS"
                    ? "New job opportunities just posted on NearMe"
                    : activeVertical === "EVENTS"
                    ? "Events coming up soon — concerts, festivals, markets, and more"
                    : "New providers just joined NearMe"}
                </p>
              </div>
              <Link
                href={activeVertical === "SHOPS_DEALS" ? "/shops" : activeVertical === "RESTAURANTS" ? "/restaurants" : activeVertical === "PROPERTY" ? "/property" : activeVertical === "PERSONAL" ? "/personal" : activeVertical === "JOBS" ? "/jobs" : activeVertical === "EVENTS" ? "/events" : `/browse?vertical=${activeVertical}`}
                className="text-primary hover:underline font-medium text-sm flex items-center gap-1"
              >
                Browse all <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className={(activeVertical === "SHOPS_DEALS" || activeVertical === "RESTAURANTS" || activeVertical === "PROPERTY" || activeVertical === "PERSONAL" || activeVertical === "JOBS" || activeVertical === "EVENTS")
              ? "grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4"
              : "grid sm:grid-cols-2 lg:grid-cols-3 gap-6"
            }>
              {isRecentLoading
                ? Array.from({ length: (activeVertical === "SHOPS_DEALS" || activeVertical === "RESTAURANTS" || activeVertical === "PROPERTY" || activeVertical === "PERSONAL" || activeVertical === "JOBS" || activeVertical === "EVENTS") ? 8 : 6 }).map((_, i) => (
                    <Skeleton key={i} className={(activeVertical === "SHOPS_DEALS" || activeVertical === "RESTAURANTS" || activeVertical === "PROPERTY" || activeVertical === "PERSONAL" || activeVertical === "JOBS" || activeVertical === "EVENTS") ? "h-64 w-full rounded-xl" : "h-80 w-full rounded-xl"} />
                  ))
                : recentListings.length > 0
                ? recentListings.map(listing =>
                    activeVertical === "SHOPS_DEALS"
                      ? <DealCard key={listing.id} listing={listing} />
                      : activeVertical === "RESTAURANTS"
                      ? <RestaurantCard key={listing.id} listing={listing as any} />
                      : activeVertical === "PROPERTY"
                      ? <PropertyCard key={listing.id} listing={listing as any} />
                      : activeVertical === "PERSONAL"
                      ? <PersonalCard key={listing.id} listing={listing as any} />
                      : activeVertical === "JOBS"
                      ? <JobCard key={listing.id} listing={listing as any} />
                      : activeVertical === "EVENTS"
                      ? <EventCard key={listing.id} listing={listing as any} />
                      : <ListingCard key={listing.id} listing={listing} />
                  )
                : (
                  <div className="col-span-full py-10 text-center text-muted-foreground border border-dashed rounded-xl">
                    No listings yet. <Link href="/list" className="text-primary underline ml-1">Be the first to list.</Link>
                  </div>
                )}
            </div>
          </section>
        )}

        {/* How NearMe works */}
        <section className="mb-16 bg-muted/30 rounded-2xl border p-8 md:p-12">
          <div className="text-center mb-10">
            <h2 className="text-2xl md:text-3xl font-bold mb-2">How NearMe works</h2>
            <p className="text-muted-foreground max-w-xl mx-auto">Finding and hiring trusted local providers in South Africa has never been easier.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            {HOW_IT_WORKS.map(({ step, icon: Icon, title, desc }) => (
              <div key={step} className="flex flex-col items-center text-center gap-4">
                <div className="relative">
                  <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center">
                    <Icon className="w-7 h-7 text-primary" />
                  </div>
                  <span className="absolute -top-2 -right-2 bg-primary text-primary-foreground text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center leading-none">
                    {step.slice(1)}
                  </span>
                </div>
                <div>
                  <h3 className="font-bold text-base mb-1">{title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Trusted providers strip */}
        {activeVerticalData?.live && (
          <section className="mb-16">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-2xl font-bold">Trusted providers</h2>
                <p className="text-sm text-muted-foreground mt-1">Verified businesses with a track record of great service</p>
              </div>
            </div>
            <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { id: 1, name: "Thabo Nkosi", area: "Johannesburg", listings: 3, rating: 4.8 },
                { id: 2, name: "Zanele Mokoena", area: "Cape Town", listings: 5, rating: 4.7 },
                { id: 4, name: "Ayanda Zulu", area: "Durban", listings: 4, rating: 4.9 },
                { id: 9, name: "Priya Naidoo", area: "KwaZulu-Natal", listings: 4, rating: 4.8 },
              ].map(provider => (
                <Link key={provider.id} href={`/provider/${provider.id}`}>
                  <div className="bg-card border hover:border-primary/50 hover:shadow-md transition-all rounded-xl p-5 flex flex-col items-center text-center gap-3 cursor-pointer group">
                    <div className="w-14 h-14 rounded-full bg-primary/15 text-primary font-bold text-xl flex items-center justify-center">
                      {provider.name.charAt(0)}
                    </div>
                    <div>
                      <div className="flex items-center justify-center gap-1.5 mb-0.5">
                        <span className="font-semibold text-sm group-hover:text-primary transition-colors">{provider.name}</span>
                        <CheckCircle2 className="w-3.5 h-3.5 text-primary shrink-0" />
                      </div>
                      <p className="text-xs text-muted-foreground">{provider.area}</p>
                    </div>
                    <div className="flex items-center gap-3 text-xs font-medium">
                      <span className="flex items-center gap-0.5 text-amber-600">
                        <Star className="w-3 h-3 fill-current" /> {provider.rating}
                      </span>
                      <span className="text-muted-foreground">{provider.listings} listings</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Trust signals */}
        <section className="mb-16 grid sm:grid-cols-3 gap-6">
          {TRUST_SIGNALS.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="flex items-start gap-4 p-5 bg-card border rounded-xl">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                <Icon className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="font-semibold text-sm mb-1">{title}</p>
                <p className="text-xs text-muted-foreground">{desc}</p>
              </div>
            </div>
          ))}
        </section>

        {/* CTA banner */}
        <section className="bg-primary rounded-2xl p-8 md:p-12 text-center mb-8">
          <h2 className="text-2xl md:text-3xl font-bold mb-3 text-primary-foreground">Are you a local business or provider?</h2>
          <p className="text-primary-foreground/80 max-w-xl mx-auto mb-8">
            Join thousands of South African businesses growing their customer base on NearMe. It takes less than 5 minutes to list.
          </p>
          <Link href="/list">
            <Button size="lg" variant="secondary" className="px-8 font-bold text-base" data-testid="cta-list-service">
              List your service today
            </Button>
          </Link>
        </section>
      </div>
    </Layout>
  );
}
