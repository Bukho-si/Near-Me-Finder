import { Layout } from "@/components/layout";
import {
  useGetStatsSummary,
  useGetCategories,
  useGetListings,
  useUpdateListingStatus,
  useRenewListing,
  useResolveListingCategoryReview,
  getGetListingsQueryKey,
  getGetStatsSummaryQueryKey,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Building, Users, MessageSquare, Star, CheckCircle, Clock, XCircle, ShieldX,
  Lock, Settings, AlertCircle, RefreshCw, RotateCcw, TriangleAlert, ArrowRight, CheckCircle2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { CategoryIcon } from "@/components/category-icon";
import { Link } from "wouter";
import { useAuth } from "@/context/auth";
import { AuthModal } from "@/components/auth-modal";
import { useState } from "react";

type AdminTab = "pending" | "expired" | "needs_refresh" | "category_review";

export default function AdminDashboard() {
  const { user, isLoading: authLoading } = useAuth();
  const [authOpen, setAuthOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>("pending");
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const updateStatus = useUpdateListingStatus();
  const renewListing = useRenewListing();
  const resolveCategoryReview = useResolveListingCategoryReview();

  const { data: stats, isLoading: isLoadingStats } = useGetStatsSummary();
  const { data: categories, isLoading: isLoadingCategories } = useGetCategories();

  const { data: pendingResponse, isLoading: isLoadingPending } = useGetListings(
    { status: "PENDING" as any, limit: 50 },
    { query: { refetchInterval: 30000, enabled: user?.role === "ADMIN" } as any }
  );
  const { data: expiredResponse, isLoading: isLoadingExpired } = useGetListings(
    { status: "EXPIRED" as any, limit: 50 },
    { query: { enabled: user?.role === "ADMIN" } as any }
  );
  const { data: needsRefreshResponse, isLoading: isLoadingNeedsRefresh } = useGetListings(
    { status: "NEEDS_REFRESH" as any, limit: 50 },
    { query: { enabled: user?.role === "ADMIN" } as any }
  );
  const { data: categoryReviewResponse, isLoading: isLoadingCategoryReview } = useGetListings(
    { needsCategoryReview: true, limit: 50 } as any,
    { query: { enabled: user?.role === "ADMIN" } as any }
  );

  const pendingListings = pendingResponse?.listings ?? [];
  const expiredListings = expiredResponse?.listings ?? [];
  const needsRefreshListings = needsRefreshResponse?.listings ?? [];
  const categoryReviewListings = categoryReviewResponse?.listings ?? [];

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: getGetListingsQueryKey({ status: "PENDING" as any }) });
    queryClient.invalidateQueries({ queryKey: getGetListingsQueryKey({ status: "EXPIRED" as any }) });
    queryClient.invalidateQueries({ queryKey: getGetListingsQueryKey({ status: "NEEDS_REFRESH" as any }) });
    queryClient.invalidateQueries({ queryKey: getGetListingsQueryKey({ needsCategoryReview: true } as any) });
    queryClient.invalidateQueries({ queryKey: getGetStatsSummaryQueryKey() });
  };

  const handleCategoryReview = (id: number, action: "keep" | "move" | "reject") => {
    resolveCategoryReview.mutate(
      { id, data: { action } },
      {
        onSuccess: () => {
          const msg =
            action === "keep" ? "Listing kept in original category."
            : action === "move" ? "Listing moved to suggested category."
            : "Listing rejected.";
          toast({ title: msg });
          invalidateAll();
        },
        onError: () => toast({ title: "Error", description: "Failed to resolve category review.", variant: "destructive" }),
      }
    );
  };

  const handleStatusChange = (id: number, status: "ACTIVE" | "REJECTED" | "SUSPENDED") => {
    updateStatus.mutate(
      { id, data: { status } },
      {
        onSuccess: () => {
          const msg =
            status === "ACTIVE" ? "Listing approved and now live."
            : status === "REJECTED" ? "Listing rejected."
            : "Listing suspended.";
          toast({ title: msg });
          invalidateAll();
        },
        onError: () => toast({ title: "Error", description: "Failed to update listing status.", variant: "destructive" }),
      }
    );
  };

  const handleReactivate = (id: number) => {
    updateStatus.mutate(
      { id, data: { status: "ACTIVE" } },
      {
        onSuccess: () => {
          toast({ title: "Listing reactivated", description: "The listing is now visible to the public." });
          invalidateAll();
        },
        onError: () => toast({ title: "Error", description: "Failed to reactivate listing.", variant: "destructive" }),
      }
    );
  };

  const handleAdminRenew = (id: number) => {
    renewListing.mutate({ id }, {
      onSuccess: () => {
        toast({ title: "Listing renewed", description: "Expiry extended and listing reactivated." });
        invalidateAll();
      },
      onError: () => toast({ title: "Renewal failed", variant: "destructive" }),
    });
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
    : v === "PERSONAL" ? "Personal 18+"
    : v === "JOBS" ? "Jobs"
    : v;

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
          <h1 className="text-2xl font-bold mb-2">Sign in required</h1>
          <p className="text-muted-foreground mb-6">The admin panel is only accessible to administrators.</p>
          <Button size="lg" onClick={() => setAuthOpen(true)}>Sign in</Button>
          <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} defaultTab="login" />
        </div>
      </Layout>
    );
  }

  if (user.role !== "ADMIN") {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-20 max-w-md text-center">
          <div className="w-16 h-16 rounded-full bg-red-50 border-2 border-red-200 flex items-center justify-center mx-auto mb-5">
            <ShieldX className="w-7 h-7 text-red-500" />
          </div>
          <h1 className="text-2xl font-bold mb-2">Access denied</h1>
          <p className="text-muted-foreground mb-6">
            You don't have permission to access the admin panel.
          </p>
          <Link href="/"><Button variant="outline">Go to home</Button></Link>
        </div>
      </Layout>
    );
  }

  const listingRow = (
    listing: NonNullable<typeof pendingListings>[number],
    actions: React.ReactNode
  ) => (
    <div
      key={listing.id}
      className="flex flex-col sm:flex-row sm:items-center gap-3 p-4 rounded-lg border bg-card"
    >
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center shrink-0">
          <CategoryIcon name={listing.categoryIcon} className="w-5 h-5 text-primary" />
        </div>
        <div className="min-w-0">
          <Link href={`/listing/${listing.id}`}>
            <div className="font-medium text-sm hover:text-primary cursor-pointer line-clamp-1">
              {listing.title}
            </div>
          </Link>
          <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5 flex-wrap">
            <span className={`px-1.5 py-0.5 rounded font-semibold ${verticalColor(listing.vertical as string)}`}>
              {verticalLabel(listing.vertical as string)}
            </span>
            <span>·</span>
            <span>{listing.categoryName}</span>
            <span>·</span>
            <span>{listing.city}, {listing.province}</span>
            <span>·</span>
            <span>{listing.ownerName}</span>
          </div>
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {actions}
      </div>
    </div>
  );

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8 flex items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">Admin Dashboard</h1>
            <p className="text-muted-foreground">Review listings, monitor activity, and manage categories.</p>
          </div>
          <Link href="/admin/settings">
            <Button variant="outline" className="gap-2 shrink-0">
              <Settings className="w-4 h-4" />
              Settings
            </Button>
          </Link>
        </div>

        {/* Stats */}
        {isLoadingStats ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-28 w-full" />)}
          </div>
        ) : stats ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Total Listings</CardTitle>
                <Building className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.totalListings}</div>
                <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                  <Badge variant="outline" className="text-green-600 bg-green-50 border-green-200 text-xs">
                    {stats.activeListings} active
                  </Badge>
                  <Badge variant="outline" className="text-amber-600 bg-amber-50 border-amber-200 text-xs">
                    {stats.pendingListings} pending
                  </Badge>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Total Users</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.totalUsers}</div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Enquiries</CardTitle>
                <MessageSquare className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.totalEnquiries}</div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Reviews</CardTitle>
                <Star className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.totalReviews}</div>
              </CardContent>
            </Card>
          </div>
        ) : null}

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main panel */}
          <div className="lg:col-span-2">
            <Card>
              {/* Tabs */}
              <CardHeader className="pb-0">
                <div className="flex items-center gap-1 border-b -mx-6 px-6 pb-0">
                  {([
                    { key: "pending", label: "Pending", count: pendingListings.length, color: "amber" },
                    { key: "expired", label: "Expired", count: expiredListings.length, color: "gray" },
                    { key: "needs_refresh", label: "Needs Refresh", count: needsRefreshListings.length, color: "orange" },
                    { key: "category_review", label: "Category Review", count: categoryReviewListings.length, color: "red" },
                  ] as const).map(tab => (
                    <button
                      key={tab.key}
                      onClick={() => setActiveTab(tab.key)}
                      className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                        activeTab === tab.key
                          ? "border-primary text-primary"
                          : "border-transparent text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {tab.label}
                      {tab.count > 0 && (
                        <span className={`text-xs px-1.5 py-0.5 rounded-full font-semibold ${
                          tab.color === "amber" ? "bg-amber-100 text-amber-700"
                          : tab.color === "orange" ? "bg-orange-100 text-orange-700"
                          : tab.color === "red" ? "bg-red-100 text-red-700"
                          : "bg-gray-100 text-gray-600"
                        }`}>
                          {tab.count}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </CardHeader>

              <CardContent className="pt-5">
                {/* Pending tab */}
                {activeTab === "pending" && (
                  isLoadingPending ? (
                    <div className="space-y-4">{[...Array(3)].map((_, i) => <Skeleton key={i} className="h-20 w-full" />)}</div>
                  ) : pendingListings.length === 0 ? (
                    <div className="text-center py-10 text-muted-foreground">
                      <CheckCircle className="h-10 w-10 mx-auto text-green-500 mb-3 opacity-60" />
                      <p className="font-medium">All caught up!</p>
                      <p className="text-sm mt-1">No listings are waiting for review.</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {pendingListings.map(listing => listingRow(listing, (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-destructive border-destructive/30 hover:bg-destructive/5 h-8"
                            disabled={updateStatus.isPending}
                            onClick={() => handleStatusChange(listing.id, "REJECTED")}
                          >
                            <XCircle className="w-3.5 h-3.5 mr-1" />
                            Reject
                          </Button>
                          <Button
                            size="sm"
                            className="bg-green-600 hover:bg-green-700 text-white h-8"
                            disabled={updateStatus.isPending}
                            onClick={() => handleStatusChange(listing.id, "ACTIVE")}
                          >
                            <CheckCircle className="w-3.5 h-3.5 mr-1" />
                            Approve
                          </Button>
                        </>
                      )))}
                    </div>
                  )
                )}

                {/* Expired tab */}
                {activeTab === "expired" && (
                  isLoadingExpired ? (
                    <div className="space-y-4">{[...Array(3)].map((_, i) => <Skeleton key={i} className="h-20 w-full" />)}</div>
                  ) : expiredListings.length === 0 ? (
                    <div className="text-center py-10 text-muted-foreground">
                      <Clock className="h-10 w-10 mx-auto text-gray-400 mb-3 opacity-60" />
                      <p className="font-medium">No expired listings</p>
                      <p className="text-sm mt-1">All listings with expiry rules are still active.</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {expiredListings.map(listing => listingRow(listing, (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 gap-1.5 text-blue-700 border-blue-200 hover:bg-blue-50"
                            disabled={renewListing.isPending}
                            onClick={() => handleAdminRenew(listing.id)}
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            Renew
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-destructive border-destructive/30 hover:bg-destructive/5 h-8"
                            disabled={updateStatus.isPending}
                            onClick={() => handleStatusChange(listing.id, "SUSPENDED")}
                          >
                            <XCircle className="w-3.5 h-3.5 mr-1" />
                            Suspend
                          </Button>
                        </>
                      )))}
                    </div>
                  )
                )}

                {/* Needs Refresh tab */}
                {activeTab === "needs_refresh" && (
                  isLoadingNeedsRefresh ? (
                    <div className="space-y-4">{[...Array(3)].map((_, i) => <Skeleton key={i} className="h-20 w-full" />)}</div>
                  ) : needsRefreshListings.length === 0 ? (
                    <div className="text-center py-10 text-muted-foreground">
                      <CheckCircle className="h-10 w-10 mx-auto text-green-500 mb-3 opacity-60" />
                      <p className="font-medium">All listings are fresh</p>
                      <p className="text-sm mt-1">No Services or Restaurants need a freshness check.</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {needsRefreshListings.map(listing => listingRow(listing, (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 gap-1.5 text-green-700 border-green-200 hover:bg-green-50"
                            disabled={updateStatus.isPending}
                            onClick={() => handleReactivate(listing.id)}
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            Reactivate
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-destructive border-destructive/30 hover:bg-destructive/5 h-8"
                            disabled={updateStatus.isPending}
                            onClick={() => handleStatusChange(listing.id, "SUSPENDED")}
                          >
                            <XCircle className="w-3.5 h-3.5 mr-1" />
                            Suspend
                          </Button>
                        </>
                      )))}
                    </div>
                  )
                )}
                {/* Category Review tab */}
                {activeTab === "category_review" && (
                  isLoadingCategoryReview ? (
                    <div className="space-y-4">{[...Array(3)].map((_, i) => <Skeleton key={i} className="h-20 w-full" />)}</div>
                  ) : categoryReviewListings.length === 0 ? (
                    <div className="text-center py-10 text-muted-foreground">
                      <CheckCircle className="h-10 w-10 mx-auto text-green-500 mb-3 opacity-60" />
                      <p className="font-medium">No category issues</p>
                      <p className="text-sm mt-1">All listings have been reviewed.</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {categoryReviewListings.map((listing: any) => (
                        <div key={listing.id} className="border rounded-lg p-4 space-y-3">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2 flex-wrap mb-1">
                                <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${verticalColor(listing.vertical)}`}>
                                  {verticalLabel(listing.vertical)}
                                </span>
                                <TriangleAlert className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                                <span className="text-xs text-amber-700 font-medium">Wrong category flag</span>
                              </div>
                              <p className="font-medium text-sm truncate">{listing.title}</p>
                              {listing.categoryReviewReason && (
                                <p className="text-xs text-muted-foreground mt-1">{listing.categoryReviewReason}</p>
                              )}
                              {listing.suggestedVertical && (
                                <div className="flex items-center gap-1.5 mt-1.5">
                                  <span className="text-xs text-muted-foreground">Suggested:</span>
                                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${verticalColor(listing.suggestedVertical)}`}>
                                    <ArrowRight className="w-3 h-3 inline mr-0.5" />
                                    {verticalLabel(listing.suggestedVertical)}
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <Button
                              size="sm"
                              className="h-8 bg-green-600 hover:bg-green-700 text-white gap-1"
                              disabled={resolveCategoryReview.isPending}
                              onClick={() => handleCategoryReview(listing.id, "keep")}
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Keep as posted
                            </Button>
                            {listing.suggestedVertical && (
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-8 gap-1 text-blue-700 border-blue-200 hover:bg-blue-50"
                                disabled={resolveCategoryReview.isPending}
                                onClick={() => handleCategoryReview(listing.id, "move")}
                              >
                                <ArrowRight className="w-3.5 h-3.5" />
                                Move to {verticalLabel(listing.suggestedVertical)}
                              </Button>
                            )}
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 text-destructive border-destructive/30 hover:bg-destructive/5 gap-1"
                              disabled={resolveCategoryReview.isPending}
                              onClick={() => handleCategoryReview(listing.id, "reject")}
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              Reject
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )
                )}
              </CardContent>
            </Card>

            {stats?.listingsByVertical && stats.listingsByVertical.length > 0 && (
              <Card className="mt-6">
                <CardHeader>
                  <CardTitle className="text-base">Listings by Vertical</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {stats.listingsByVertical.map((v: { vertical: string; count: number }) => (
                      <div key={v.vertical} className="flex items-center gap-3">
                        <div className="text-sm font-medium w-28 shrink-0">{v.vertical}</div>
                        <div className="flex-1 bg-muted rounded-full h-2 overflow-hidden">
                          <div
                            className="bg-primary h-full rounded-full"
                            style={{ width: `${Math.min(100, (Number(v.count) / (stats.totalListings || 1)) * 100)}%` }}
                          />
                        </div>
                        <div className="text-sm text-muted-foreground w-8 text-right">{v.count}</div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Categories sidebar */}
          <div>
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Categories</CardTitle>
              </CardHeader>
              <CardContent>
                {isLoadingCategories ? (
                  <div className="space-y-3">
                    {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {categories?.slice(0, 8).map(category => (
                      <div key={category.id} className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                            <CategoryIcon name={category.icon} className="w-4 h-4 text-primary" />
                          </div>
                          <div>
                            <div className="font-medium text-sm">{category.name}</div>
                            <div className="text-xs text-muted-foreground">{category.vertical}</div>
                          </div>
                        </div>
                        <Badge variant="secondary" className="text-xs">{category.listingCount ?? 0}</Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </Layout>
  );
}
