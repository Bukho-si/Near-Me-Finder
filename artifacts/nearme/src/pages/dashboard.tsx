import { Layout } from "@/components/layout";
import {
  useGetListingsByUser,
  useDeleteListing,
  useRenewListing,
  useConfirmListingFreshness,
  getGetListingsByUserQueryKey,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Link } from "wouter";
import {
  Edit, Trash2, Eye, Star, MessageSquare, PlusCircle, Store, ShieldX, Lock,
  Clock, CheckCircle2, XCircle, AlertTriangle, BarChart2, MousePointerClick,
  ListChecks, Megaphone, Activity, RefreshCw, ShieldCheck, AlertCircle,
} from "lucide-react";
import { ShareButton } from "@/components/share-button";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/context/auth";
import { AuthModal } from "@/components/auth-modal";
import { useState } from "react";

// ── Vertical-specific lifespan labels ────────────────────────────────────────
const VERTICAL_LIFESPAN: Record<string, string> = {
  PERSONAL: "48 hours",
  JOBS: "30 days",
  SHOPS_DEALS: "30 days",
  PROPERTY: "45 days",
};

const FRESHNESS_VERTICALS = ["SERVICES", "RESTAURANTS"];

function getExpiryDays(vertical: string): number | null {
  if (vertical === "PERSONAL") return 2 / 24;
  if (vertical === "JOBS" || vertical === "SHOPS_DEALS") return 30;
  if (vertical === "PROPERTY") return 45;
  return null;
}

function formatCountdown(expiresAt: string): string {
  const now = new Date();
  const expiry = new Date(expiresAt);
  const diffMs = expiry.getTime() - now.getTime();
  if (diffMs <= 0) return "Expired";
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  if (diffHours < 1) {
    const diffMins = Math.floor(diffMs / (1000 * 60));
    return `${diffMins}m left`;
  }
  if (diffHours < 24) return `${diffHours}h left`;
  const diffDays = Math.floor(diffHours / 24);
  const remHours = diffHours % 24;
  return remHours > 0 ? `${diffDays}d ${remHours}h left` : `${diffDays}d left`;
}

function formatFreshnessAge(confirmedAt: string): string {
  const now = new Date();
  const confirmed = new Date(confirmedAt);
  const diffDays = Math.floor((now.getTime() - confirmed.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return "Confirmed today";
  if (diffDays === 1) return "Confirmed yesterday";
  if (diffDays < 30) return `Confirmed ${diffDays} days ago`;
  const months = Math.floor(diffDays / 30);
  return `Confirmed ${months} month${months > 1 ? "s" : ""} ago`;
}

export default function Dashboard() {
  const { user, isLoading: authLoading } = useAuth();
  const [authOpen, setAuthOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const deleteListing = useDeleteListing();
  const renewListing = useRenewListing();
  const confirmFreshness = useConfirmListingFreshness();

  const userId = user?.id ?? 0;

  const { data: listingsResponse, isLoading } = useGetListingsByUser(userId, {
    query: { enabled: !!userId } as any
  });

  const listings = Array.isArray(listingsResponse) ? listingsResponse : [];

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this listing?")) {
      deleteListing.mutate({ id }, {
        onSuccess: () => {
          toast({ title: "Listing deleted" });
          queryClient.invalidateQueries({ queryKey: getGetListingsByUserQueryKey(userId) });
        }
      });
    }
  };

  const handleRenew = (id: number, vertical: string) => {
    renewListing.mutate({ id }, {
      onSuccess: () => {
        const lifespan = VERTICAL_LIFESPAN[vertical] ?? "full period";
        toast({ title: "Listing renewed!", description: `Your listing is now active again for another ${lifespan}.` });
        queryClient.invalidateQueries({ queryKey: getGetListingsByUserQueryKey(userId) });
      },
      onError: () => toast({ title: "Renewal failed", variant: "destructive" }),
    });
  };

  const handleConfirmFreshness = (id: number) => {
    confirmFreshness.mutate({ id }, {
      onSuccess: () => {
        toast({ title: "Confirmed!", description: "Your listing has been marked as accurate. Next check in 90 days." });
        queryClient.invalidateQueries({ queryKey: getGetListingsByUserQueryKey(userId) });
      },
      onError: () => toast({ title: "Failed to confirm", variant: "destructive" }),
    });
  };

  const handlePromote = (e: React.MouseEvent) => {
    e.stopPropagation();
    toast({ title: "Promotions coming soon.", description: "We'll notify you when boosted listings are available." });
  };

  const isExpired = (l: (typeof listings)[number]) => {
    const s = l.status as string;
    if (s === "EXPIRED") return true;
    if ((l as any).expiresAt && new Date((l as any).expiresAt) < new Date()) return true;
    return false;
  };

  const isNeedsRefresh = (l: (typeof listings)[number]) => (l.status as string) === "NEEDS_REFRESH";

  const isExpiringSoon = (l: (typeof listings)[number]) => {
    if (!(l as any).expiresAt) return false;
    const diffMs = new Date((l as any).expiresAt).getTime() - Date.now();
    const diffDays = diffMs / (1000 * 60 * 60 * 24);
    return diffMs > 0 && diffDays <= 3;
  };

  const needsFreshnessConfirm = (l: (typeof listings)[number]) => {
    if (!FRESHNESS_VERTICALS.includes(l.vertical as string)) return false;
    const confirmed = (l as any).freshnessConfirmedAt;
    if (!confirmed) return true;
    const ageDays = (Date.now() - new Date(confirmed).getTime()) / (1000 * 60 * 60 * 24);
    return ageDays >= 80; // warn 10 days before 90-day mark
  };

  const getStatusBadge = (listing: (typeof listings)[number]) => {
    const expired = isExpired(listing);
    const needsRefresh = isNeedsRefresh(listing);
    const s = expired ? "EXPIRED" : (listing.status as string);

    switch (s) {
      case "ACTIVE":    return <Badge className="bg-green-500 hover:bg-green-500 gap-1"><CheckCircle2 className="w-3 h-3" />Active</Badge>;
      case "PENDING":   return <Badge variant="secondary" className="bg-amber-100 text-amber-800 hover:bg-amber-100 gap-1"><Clock className="w-3 h-3" />Pending review</Badge>;
      case "REJECTED":  return <Badge variant="destructive" className="gap-1"><XCircle className="w-3 h-3" />Rejected</Badge>;
      case "SUSPENDED": return <Badge variant="destructive" className="gap-1"><AlertTriangle className="w-3 h-3" />Suspended</Badge>;
      case "EXPIRED":   return <Badge variant="outline" className="bg-gray-100 text-gray-500 border-gray-300 gap-1"><Clock className="w-3 h-3" />Expired</Badge>;
      case "NEEDS_REFRESH": return <Badge variant="outline" className="bg-orange-50 text-orange-600 border-orange-200 gap-1"><AlertCircle className="w-3 h-3" />Needs refresh</Badge>;
      case "PAUSED":    return <Badge variant="outline" className="bg-slate-100 text-slate-600 border-slate-300 gap-1"><Clock className="w-3 h-3" />Paused</Badge>;
      default:          return <Badge variant="outline">{s}</Badge>;
    }
  };

  const verticalColor = (v: string) =>
    v === "SERVICES" ? "bg-blue-50 text-blue-700"
    : v === "SHOPS_DEALS" ? "bg-orange-50 text-orange-700"
    : v === "RESTAURANTS" ? "bg-red-50 text-red-700"
    : v === "PROPERTY" ? "bg-emerald-50 text-emerald-700"
    : v === "PERSONAL" ? "bg-violet-50 text-violet-700"
    : v === "JOBS" ? "bg-amber-50 text-amber-700"
    : "bg-muted text-muted-foreground";

  const verticalLabel = (v: string) =>
    v === "SERVICES" ? "Services"
    : v === "SHOPS_DEALS" ? "Shops & Deals"
    : v === "RESTAURANTS" ? "Restaurants"
    : v === "PROPERTY" ? "Property"
    : v === "PERSONAL" ? "Personal"
    : v === "JOBS" ? "Jobs"
    : v;

  const activeCount = listings.filter(l => (l.status as string) === "ACTIVE" && !isExpired(l)).length;
  const pendingCount = listings.filter(l => (l.status as string) === "PENDING").length;
  const rejectedCount = listings.filter(l => (l.status as string) === "REJECTED").length;
  const expiredCount = listings.filter(l => isExpired(l) || (l.status as string) === "EXPIRED").length;
  const needsRefreshCount = listings.filter(l => isNeedsRefresh(l)).length;
  const expiringSoonCount = listings.filter(l => isExpiringSoon(l)).length;
  const freshnessReminderCount = listings.filter(l => needsFreshnessConfirm(l) && !isNeedsRefresh(l)).length;

  if (authLoading) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-16 flex justify-center">
          <Skeleton className="h-48 w-full max-w-md" />
        </div>
      </Layout>
    );
  }

  if (!user) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-20 max-w-md text-center">
          <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto mb-5">
            <Lock className="w-7 h-7 text-muted-foreground" />
          </div>
          <h1 className="text-2xl font-bold mb-2">Sign in to view your dashboard</h1>
          <p className="text-muted-foreground mb-6">You need to be signed in as a provider to access the dashboard.</p>
          <Button size="lg" onClick={() => setAuthOpen(true)}>Sign in</Button>
          <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} defaultTab="login" />
        </div>
      </Layout>
    );
  }

  if (user.role === "CUSTOMER") {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-20 max-w-md text-center">
          <div className="w-16 h-16 rounded-full bg-amber-50 border-2 border-amber-200 flex items-center justify-center mx-auto mb-5">
            <ShieldX className="w-7 h-7 text-amber-500" />
          </div>
          <h1 className="text-2xl font-bold mb-2">Provider dashboard</h1>
          <p className="text-muted-foreground mb-3">
            You're signed in as a customer. The dashboard is for providers who list services on NearMe.
          </p>
          <p className="text-sm text-muted-foreground mb-6">
            To list your services, create a new account and choose <strong>List my services</strong>.
          </p>
          <Link href="/browse">
            <Button variant="outline">Browse services</Button>
          </Link>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <TooltipProvider>
        <div className="container mx-auto px-4 py-8">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
            <div>
              <h1 className="text-3xl font-bold">Provider Dashboard</h1>
              <p className="text-muted-foreground">Welcome back, {user.name.split(" ")[0]}. Manage your listings.</p>
            </div>
            <Link href="/list">
              <Button className="flex items-center gap-2">
                <PlusCircle className="w-4 h-4" />
                Add New Listing
              </Button>
            </Link>
          </div>

          {/* Pending callout */}
          {!isLoading && pendingCount > 0 && (
            <div className="mb-4 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3.5">
              <Clock className="w-5 h-5 text-amber-600 mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-amber-900">
                  {pendingCount === 1 ? "1 listing is awaiting approval" : `${pendingCount} listings are awaiting approval`}
                </p>
                <p className="text-xs text-amber-700 mt-0.5">
                  Our team reviews new listings within 24 hours.
                </p>
              </div>
            </div>
          )}

          {/* Rejected callout */}
          {!isLoading && rejectedCount > 0 && (
            <div className="mb-4 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3.5">
              <XCircle className="w-5 h-5 text-red-500 mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-red-900">
                  {rejectedCount === 1 ? "1 listing was rejected" : `${rejectedCount} listings were rejected`}
                </p>
                <p className="text-xs text-red-700 mt-0.5">
                  Please review your listing details and contact support if you need help.
                </p>
              </div>
            </div>
          )}

          {/* Expiring soon callout */}
          {!isLoading && expiringSoonCount > 0 && (
            <div className="mb-4 flex items-start gap-3 rounded-xl border border-orange-200 bg-orange-50 px-4 py-3.5">
              <Clock className="w-5 h-5 text-orange-500 mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-orange-900">
                  {expiringSoonCount === 1 ? "1 listing expires within 3 days" : `${expiringSoonCount} listings expire within 3 days`}
                </p>
                <p className="text-xs text-orange-700 mt-0.5">
                  Renew them now to stay visible on NearMe.
                </p>
              </div>
            </div>
          )}

          {/* Needs refresh callout */}
          {!isLoading && (needsRefreshCount > 0 || freshnessReminderCount > 0) && (
            <div className="mb-4 flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3.5">
              <ShieldCheck className="w-5 h-5 text-blue-500 mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-blue-900">
                  {needsRefreshCount > 0
                    ? `${needsRefreshCount} listing${needsRefreshCount > 1 ? "s" : ""} need${needsRefreshCount === 1 ? "s" : ""} a freshness confirmation`
                    : `${freshnessReminderCount} listing${freshnessReminderCount > 1 ? "s" : ""} will need freshness confirmation soon`}
                </p>
                <p className="text-xs text-blue-700 mt-0.5">
                  Confirm your {needsRefreshCount > 0 ? "service or restaurant" : ""} listing is still accurate to keep it visible.
                </p>
              </div>
            </div>
          )}

          {/* Summary cards */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
            <Card>
              <CardHeader className="pb-1 pt-4 px-4">
                <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                  <ListChecks className="w-3.5 h-3.5" /> Total
                </CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-4">
                <div className="text-3xl font-bold">{isLoading ? <Skeleton className="h-8 w-10" /> : listings.length}</div>
              </CardContent>
            </Card>

            <Card className="border-green-200/60">
              <CardHeader className="pb-1 pt-4 px-4">
                <CardTitle className="text-xs font-medium text-green-700 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Active
                </CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-4">
                <div className="text-3xl font-bold text-green-700">{isLoading ? <Skeleton className="h-8 w-10" /> : activeCount}</div>
              </CardContent>
            </Card>

            <Card className="border-amber-200/60">
              <CardHeader className="pb-1 pt-4 px-4">
                <CardTitle className="text-xs font-medium text-amber-700 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" /> Pending
                </CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-4">
                <div className="text-3xl font-bold text-amber-700">{isLoading ? <Skeleton className="h-8 w-10" /> : pendingCount}</div>
              </CardContent>
            </Card>

            {(expiredCount > 0 || needsRefreshCount > 0) && (
              <Card className="border-gray-200/60">
                <CardHeader className="pb-1 pt-4 px-4">
                  <CardTitle className="text-xs font-medium text-gray-500 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" /> Expired
                  </CardTitle>
                </CardHeader>
                <CardContent className="px-4 pb-4">
                  <div className="text-3xl font-bold text-gray-500">{isLoading ? <Skeleton className="h-8 w-10" /> : expiredCount}</div>
                </CardContent>
              </Card>
            )}

            {needsRefreshCount > 0 && (
              <Card className="border-orange-200/60">
                <CardHeader className="pb-1 pt-4 px-4">
                  <CardTitle className="text-xs font-medium text-orange-600 flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5" /> Needs refresh
                  </CardTitle>
                </CardHeader>
                <CardContent className="px-4 pb-4">
                  <div className="text-3xl font-bold text-orange-600">{isLoading ? <Skeleton className="h-8 w-10" /> : needsRefreshCount}</div>
                </CardContent>
              </Card>
            )}

            <Card className="border-dashed">
              <CardHeader className="pb-1 pt-4 px-4">
                <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5" /> Total views
                </CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-4">
                <div className="text-3xl font-bold text-muted-foreground">--</div>
                <p className="text-[10px] text-muted-foreground mt-0.5">Coming soon</p>
              </CardContent>
            </Card>

            <Card className="border-dashed">
              <CardHeader className="pb-1 pt-4 px-4">
                <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                  <MousePointerClick className="w-3.5 h-3.5" /> Contact clicks
                </CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-4">
                <div className="text-3xl font-bold text-muted-foreground">--</div>
                <p className="text-[10px] text-muted-foreground mt-0.5">Coming soon</p>
              </CardContent>
            </Card>
          </div>

          <h2 className="text-xl font-bold mb-4">My Listings</h2>

          {isLoading ? (
            <div className="space-y-4">
              {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24 w-full" />)}
            </div>
          ) : listings.length === 0 ? (
            <Card className="border-dashed border-2">
              <CardContent className="py-16 text-center">
                <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-5">
                  <Store className="w-7 h-7 text-primary" />
                </div>
                <h3 className="text-xl font-bold mb-2">No listings yet</h3>
                <p className="text-muted-foreground mb-2 max-w-sm mx-auto">
                  Create your first listing and start getting enquiries from customers across South Africa.
                </p>
                <p className="text-sm text-muted-foreground mb-6">It takes less than 5 minutes to go live.</p>
                <Link href="/list">
                  <Button size="lg" className="px-8">
                    <PlusCircle className="w-4 h-4 mr-2" />
                    Create your first listing
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ) : (
            <div className="bg-card rounded-xl border overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-muted/50 text-muted-foreground font-medium">
                    <tr>
                      <th className="px-6 py-4">Listing</th>
                      <th className="px-6 py-4">Status</th>
                      <th className="px-6 py-4 text-center">Stats</th>
                      <th className="px-6 py-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {listings.map(listing => {
                      const expired = isExpired(listing);
                      const needsRefresh = isNeedsRefresh(listing);
                      const expiringSoon = isExpiringSoon(listing);
                      const freshnessReminder = needsFreshnessConfirm(listing);
                      const canRenew = expired || expiringSoon;
                      const isFreshnessVertical = FRESHNESS_VERTICALS.includes(listing.vertical as string);
                      const hasExpiry = !!(listing as any).expiresAt;
                      const isPending = (listing.status as string) === "PENDING";
                      const dimRow = expired || needsRefresh;

                      return (
                        <tr key={listing.id} className={`hover:bg-muted/30 transition-colors ${dimRow ? "opacity-60" : ""}`}>
                          <td className="px-6 py-4">
                            <div className="font-medium text-base mb-1">{listing.title}</div>
                            <div className="flex items-center gap-2 text-xs text-muted-foreground flex-wrap">
                              <span className={`px-2 py-0.5 rounded font-semibold ${verticalColor(listing.vertical as string)}`}>
                                {verticalLabel(listing.vertical as string)}
                              </span>
                              <span className="bg-muted px-2 py-0.5 rounded">{listing.categoryName}</span>
                              <span>{listing.city}</span>
                            </div>
                          </td>

                          <td className="px-6 py-4">
                            <div className="flex flex-col items-start gap-1.5">
                              {getStatusBadge(listing)}

                              {listing.isPromoted && (
                                <Badge variant="outline" className="text-primary border-primary text-xs">Promoted</Badge>
                              )}

                              {/* Expiry countdown */}
                              {hasExpiry && !expired && (
                                <p className={`text-xs font-medium ${expiringSoon ? "text-orange-600" : "text-muted-foreground"}`}>
                                  <Clock className="w-3 h-3 inline mr-0.5" />
                                  {formatCountdown((listing as any).expiresAt)}
                                  {expiringSoon && " — renew soon"}
                                </p>
                              )}

                              {/* Lifespan info for active expiring listings */}
                              {hasExpiry && !expired && !expiringSoon && (
                                <p className="text-xs text-muted-foreground/70">
                                  Lasts {VERTICAL_LIFESPAN[listing.vertical as string] ?? ""}
                                </p>
                              )}

                              {/* Freshness info */}
                              {isFreshnessVertical && (listing as any).freshnessConfirmedAt && !needsRefresh && (
                                <p className={`text-xs ${freshnessReminder ? "text-blue-600" : "text-muted-foreground/70"}`}>
                                  <ShieldCheck className="w-3 h-3 inline mr-0.5" />
                                  {formatFreshnessAge((listing as any).freshnessConfirmedAt)}
                                  {freshnessReminder && " — confirm soon"}
                                </p>
                              )}

                              {isPending && (
                                <p className="text-xs text-muted-foreground max-w-[180px]">
                                  Waiting for admin review.
                                </p>
                              )}
                              {(listing.status as string) === "REJECTED" && (
                                <p className="text-xs text-destructive max-w-[180px]">
                                  Didn't meet our guidelines. Contact support.
                                </p>
                              )}
                            </div>
                          </td>

                          <td className="px-6 py-4">
                            <div className="flex items-center justify-center gap-4 text-muted-foreground">
                              <div className="flex flex-col items-center" title="Reviews">
                                <Star className="w-4 h-4 mb-1 text-amber-500" />
                                <span>{listing.reviewCount}</span>
                              </div>
                              <div className="flex flex-col items-center" title="Enquiries">
                                <MessageSquare className="w-4 h-4 mb-1 text-blue-500" />
                                <span>--</span>
                              </div>
                            </div>
                          </td>

                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-1.5 flex-wrap">

                              {/* Renew button — for expired or expiring-soon listings with hard expiry */}
                              {canRenew && hasExpiry && (
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      className="h-8 gap-1.5 text-green-700 border-green-300 hover:bg-green-50"
                                      onClick={() => handleRenew(listing.id, listing.vertical as string)}
                                      disabled={renewListing.isPending}
                                    >
                                      <RefreshCw className="w-3.5 h-3.5" />
                                      Renew
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>Renew for another {VERTICAL_LIFESPAN[listing.vertical as string] ?? "period"}</TooltipContent>
                                </Tooltip>
                              )}

                              {/* Confirm freshness button — for SERVICES/RESTAURANTS */}
                              {(isFreshnessVertical && (needsRefresh || freshnessReminder)) && (
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      className="h-8 gap-1.5 text-blue-700 border-blue-300 hover:bg-blue-50"
                                      onClick={() => handleConfirmFreshness(listing.id)}
                                      disabled={confirmFreshness.isPending}
                                    >
                                      <ShieldCheck className="w-3.5 h-3.5" />
                                      Still accurate
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>Confirm this listing is still up to date</TooltipContent>
                                </Tooltip>
                              )}

                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Link href={`/listing/${listing.id}`}>
                                    <Button variant="ghost" size="icon" className="h-8 w-8"><Eye className="w-4 h-4" /></Button>
                                  </Link>
                                </TooltipTrigger>
                                <TooltipContent>View listing</TooltipContent>
                              </Tooltip>

                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <span>
                                    <ShareButton
                                      listingId={listing.id}
                                      title={listing.title}
                                      isPending={isPending}
                                    />
                                  </span>
                                </TooltipTrigger>
                                <TooltipContent>Share your listing</TooltipContent>
                              </Tooltip>

                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 text-primary hover:bg-primary/10 hover:text-primary"
                                    onClick={handlePromote}
                                  >
                                    <Megaphone className="w-4 h-4" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>Boost visibility</TooltipContent>
                              </Tooltip>

                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button variant="ghost" size="icon" className="h-8 w-8" disabled>
                                    <Edit className="w-4 h-4" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>Edit (coming soon)</TooltipContent>
                              </Tooltip>

                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 text-destructive hover:bg-destructive/10"
                                    onClick={() => handleDelete(listing.id)}
                                    disabled={deleteListing.isPending}
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>Delete listing</TooltipContent>
                              </Tooltip>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </TooltipProvider>
    </Layout>
  );
}
