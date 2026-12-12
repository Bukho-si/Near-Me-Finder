import { Layout } from "@/components/layout";
import { useGetUser, useGetListingsByUser } from "@workspace/api-client-react";
import { useRoute } from "wouter";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ListingCard } from "@/components/listing-card";
import { CheckCircle2, User, MapPin, Calendar } from "lucide-react";

export default function ProviderProfile() {
  const [, params] = useRoute("/provider/:id");
  const id = parseInt(params?.id || "0", 10);

  const { data: user, isLoading: isUserLoading } = useGetUser(id, {
    query: { enabled: !!id } as any
  });

  const { data: listingsResponse, isLoading: isListingsLoading } = useGetListingsByUser(id, {
    query: { enabled: !!id } as any
  });

  const listings = Array.isArray(listingsResponse) ? listingsResponse : [];
  // Calculate average rating across all listings
  const totalReviews = listings.reduce((sum, l) => sum + l.reviewCount, 0);
  const avgRating = totalReviews > 0 
    ? listings.reduce((sum, l) => sum + (Number(l.ratingAverage) * l.reviewCount), 0) / totalReviews 
    : 0;

  if (isUserLoading) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-12">
          <Skeleton className="h-64 w-full rounded-2xl mb-8" />
          <Skeleton className="h-10 w-48 mb-6" />
          <div className="grid md:grid-cols-3 gap-6">
            {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-64 w-full" />)}
          </div>
        </div>
      </Layout>
    );
  }

  if (!user) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-20 text-center">
          <h2 className="text-2xl font-bold mb-2">Provider Not Found</h2>
          <p className="text-muted-foreground">The provider you are looking for does not exist.</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      {/* Profile Header */}
      <div className="bg-primary/5 border-b py-12">
        <div className="container mx-auto px-4 max-w-5xl">
          <div className="flex flex-col md:flex-row items-center md:items-start gap-8 text-center md:text-left">
            <div className="w-32 h-32 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-4xl shadow-inner border-4 border-background">
              {user.name.charAt(0).toUpperCase()}
            </div>
            
            <div className="flex-1 space-y-4">
              <div>
                <h1 className="text-3xl font-extrabold flex items-center justify-center md:justify-start gap-2">
                  {user.name}
                  {user.isVerified && <CheckCircle2 className="w-6 h-6 text-primary" />}
                </h1>
                {user.isVerified && <p className="text-muted-foreground">Verified Provider</p>}
              </div>
              
              <div className="flex flex-wrap justify-center md:justify-start gap-4 text-sm font-medium">
                <div className="flex items-center gap-1 bg-background px-3 py-1.5 rounded-md border">
                  <User className="w-4 h-4 text-muted-foreground" />
                  Joined {new Date(user.createdAt).getFullYear()}
                </div>
                {avgRating > 0 && (
                  <div className="flex items-center gap-1 bg-amber-50 text-amber-700 px-3 py-1.5 rounded-md border border-amber-100">
                    <span className="font-bold">{avgRating.toFixed(1)}</span>
                    <span>Average Rating ({totalReviews} reviews)</span>
                  </div>
                )}
                <div className="flex items-center gap-1 bg-background px-3 py-1.5 rounded-md border">
                  <span className="font-bold">{listings.length}</span>
                  <span>Active Listings</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Provider's Listings */}
      <div className="container mx-auto px-4 py-12 max-w-5xl">
        <h2 className="text-2xl font-bold mb-6">Listings from {user.name}</h2>
        
        {isListingsLoading ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-80 w-full" />)}
          </div>
        ) : listings.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">
              This provider doesn't have any active listings right now.
            </CardContent>
          </Card>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {listings.map(listing => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
