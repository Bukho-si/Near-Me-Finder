import { Layout } from "@/components/layout";
import { useGetListing, useGetEnquiriesByListing, useCreateEnquiry, useCreateReview, useGetReviewsByListing, getGetReviewsByListingQueryKey } from "@workspace/api-client-react";
import { useRoute } from "wouter";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MapPin, Star, MessageSquare, Mail, Heart, ShieldCheck, Megaphone, Flag, Clock, CheckCircle, XCircle, UtensilsCrossed, ExternalLink, BedDouble, Bath, Car, PawPrint, Home, Users, Calendar, Shield, Briefcase, Wifi, Building, Ticket, Sun, Music, PartyPopper, CalendarDays, Dumbbell } from "lucide-react";
import { Link } from "wouter";
import { ShareButton } from "@/components/share-button";
import { CategoryIcon } from "@/components/category-icon";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";

export default function ListingDetail() {
  const [, params] = useRoute("/listing/:id");
  const id = parseInt(params?.id || "0", 10);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: listing, isLoading } = useGetListing(id, {
    query: { enabled: !!id } as any
  });

  const { data: reviews } = useGetReviewsByListing(id, {
    query: { enabled: !!id } as any
  });

  const createEnquiry = useCreateEnquiry();
  const createReview = useCreateReview();

  const [enquiryForm, setEnquiryForm] = useState({ name: "", phone: "", email: "", message: "" });
  const [reviewForm, setReviewForm] = useState({ name: "", rating: 5, comment: "" });

  if (isLoading) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-8">
          <Skeleton className="h-8 w-1/2 mb-4" />
          <Skeleton className="h-64 w-full mb-8" />
          <div className="grid md:grid-cols-3 gap-8">
            <div className="md:col-span-2">
              <Skeleton className="h-32 w-full mb-4" />
              <Skeleton className="h-32 w-full" />
            </div>
            <div>
              <Skeleton className="h-64 w-full" />
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  if (!listing) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-20 text-center">
          <h2 className="text-2xl font-bold mb-2">Listing Not Found</h2>
          <p className="text-muted-foreground mb-6">The listing you are looking for does not exist or has been removed.</p>
          <Button onClick={() => window.history.back()}>Go Back</Button>
        </div>
      </Layout>
    );
  }

  // Personal listings expire 48 hours after creation
  const isPersonalExpired = (listing.vertical as string) === "PERSONAL" &&
    !!(listing as any).expiresAt &&
    new Date((listing as any).expiresAt as string) < new Date();

  const handleEnquirySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createEnquiry.mutate({
      data: {
        listingId: id,
        senderName: enquiryForm.name,
        senderPhone: enquiryForm.phone,
        senderEmail: enquiryForm.email,
        message: enquiryForm.message
      }
    }, {
      onSuccess: () => {
        toast({ title: "Enquiry sent", description: "Your message has been sent to the provider." });
        setEnquiryForm({ name: "", phone: "", email: "", message: "" });
      },
      onError: () => {
        toast({ title: "Error", description: "Failed to send enquiry.", variant: "destructive" });
      }
    });
  };

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createReview.mutate({
      data: {
        listingId: id,
        reviewerName: reviewForm.name,
        rating: reviewForm.rating,
        comment: reviewForm.comment
      }
    }, {
      onSuccess: () => {
        toast({ title: "Review posted", description: "Thank you for your feedback!" });
        setReviewForm({ name: "", rating: 5, comment: "" });
        queryClient.invalidateQueries({ queryKey: getGetReviewsByListingQueryKey(id) });
      },
      onError: () => {
        toast({ title: "Error", description: "Failed to post review.", variant: "destructive" });
      }
    });
  };

  const formatWhatsAppLink = (number: string) => {
    // Remove any non-numeric characters
    const clean = number.replace(/\D/g, "");
    // Ensure it starts with South African country code if it doesn't already
    const withCode = clean.startsWith("27") ? clean : clean.startsWith("0") ? `27${clean.substring(1)}` : `27${clean}`;
    return `https://wa.me/${withCode}`;
  };

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8 max-w-5xl">
        {/* Breadcrumbs placeholder */}
        <div className="flex items-center gap-2 text-sm text-muted-foreground mb-6">
          <span className="hover:text-primary cursor-pointer">{listing.vertical}</span>
          <span>/</span>
          <span className="hover:text-primary cursor-pointer">{listing.categoryName}</span>
          <span>/</span>
          <span className="hover:text-primary cursor-pointer">{listing.province}</span>
        </div>

        {/* Expired Personal post banner */}
        {isPersonalExpired && (
          <div className="mb-6 flex items-center gap-2 rounded-lg px-4 py-3 text-sm font-medium border bg-gray-50 border-gray-300 text-gray-700">
            <Clock className="w-4 h-4 shrink-0" />
            This plan has expired. Personal posts are only visible for 48 hours to keep plans fresh.
          </div>
        )}

        {/* Admin approval status banner */}
        {listing.status !== "ACTIVE" && !isPersonalExpired && (
          <div className={`mb-6 flex items-center gap-2 rounded-lg px-4 py-3 text-sm font-medium border ${
            listing.status === "PENDING"
              ? "bg-amber-50 border-amber-200 text-amber-800"
              : listing.status === "SUSPENDED"
              ? "bg-red-50 border-red-200 text-red-800"
              : "bg-muted border-border text-muted-foreground"
          }`}>
            {listing.status === "PENDING" && <Clock className="w-4 h-4 shrink-0" />}
            {listing.status === "SUSPENDED" && <XCircle className="w-4 h-4 shrink-0" />}
            {listing.status === "PENDING" && "This listing is awaiting admin approval and is not yet visible to the public."}
            {listing.status === "SUSPENDED" && "This listing has been suspended by an administrator."}
          </div>
        )}
        {listing.status === "ACTIVE" && listing.isPromoted && (
          <div className="mb-4 flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium bg-primary/5 border border-primary/20 text-primary w-fit">
            <Megaphone className="w-4 h-4" />
            Promoted listing
          </div>
        )}

        <div className="grid md:grid-cols-3 gap-8">
          <div className="md:col-span-2 space-y-8">
            <div>
              <div className="flex flex-wrap items-start justify-between gap-4 mb-2">
                <h1 className="text-3xl md:text-4xl font-extrabold">{listing.title}</h1>
                <div className="flex gap-2">
                  <ShareButton variant="labeled" listingId={id} title={listing.title} description={listing.description} />
                  <Button variant="outline" size="icon"><Heart className="w-4 h-4" /></Button>
                </div>
              </div>
              
              <div className="flex flex-wrap items-center gap-4 text-muted-foreground text-sm mb-6">
                {Number(listing.ratingAverage) > 0 && (
                  <div className="flex items-center gap-1 text-amber-500 font-medium">
                    <Star className="w-4 h-4 fill-current" />
                    <span>{Number(listing.ratingAverage).toFixed(1)} ({listing.reviewCount} reviews)</span>
                  </div>
                )}
                <div className="flex items-center gap-1">
                  <MapPin className="w-4 h-4" />
                  <span>{listing.suburb}, {listing.city}, {listing.province}</span>
                </div>
                <Badge variant="secondary">{listing.categoryName}</Badge>
                <span className="text-xs">Listed {new Date(listing.createdAt).toLocaleDateString()}</span>
              </div>
            </div>

            <div className="aspect-[16/9] bg-muted rounded-xl flex items-center justify-center border text-muted-foreground">
              <CategoryIcon name={listing.categoryIcon} className="w-20 h-20 text-muted-foreground/30" />
            </div>

            <section>
              <h2 className="text-2xl font-bold mb-4">About this {
                (listing.vertical as string) === "RESTAURANTS" ? "restaurant"
                : (listing.vertical as string) === "PROPERTY" ? "property"
                : (listing.vertical as string) === "SERVICES" ? "service"
                : (listing.vertical as string) === "SHOPS_DEALS" ? "listing"
                : (listing.vertical as string) === "PERSONAL" ? "plan"
                : (listing.vertical as string) === "JOBS" ? "job"
                : (listing.vertical as string) === "SPORTS_ACTIVITIES" ? "activity"
                : "listing"
              }</h2>
              <div className="prose max-w-none text-foreground">
                {listing.description.split('\n').map((paragraph, i) => (
                  <p key={i} className="mb-4">{paragraph}</p>
                ))}
              </div>
            </section>

            {listing.vertical === "RESTAURANTS" && (listing as any).restaurantDetails && (
              <section>
                <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
                  <UtensilsCrossed className="w-5 h-5 text-primary" />
                  Restaurant Info
                </h2>
                <Card>
                  <CardContent className="p-5 space-y-4">
                    {/* Service options */}
                    <div className="flex flex-wrap gap-2">
                      {(listing as any).restaurantDetails?.dineInAvailable && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full bg-blue-50 text-blue-700 border border-blue-100">
                          <CheckCircle className="w-3.5 h-3.5" /> Dine-in
                        </span>
                      )}
                      {(listing as any).restaurantDetails?.takeawayAvailable && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full bg-amber-50 text-amber-700 border border-amber-100">
                          <CheckCircle className="w-3.5 h-3.5" /> Takeaway
                        </span>
                      )}
                      {(listing as any).restaurantDetails?.deliveryAvailable && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full bg-green-50 text-green-700 border border-green-100">
                          <CheckCircle className="w-3.5 h-3.5" /> Delivery
                        </span>
                      )}
                      {(listing as any).restaurantDetails?.priceLevel && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full bg-muted text-foreground border">
                          {(listing as any).restaurantDetails.priceLevel === "R" ? "Budget friendly"
                            : (listing as any).restaurantDetails.priceLevel === "RR" ? "Mid-range"
                            : "Fine dining"} ({(listing as any).restaurantDetails.priceLevel})
                        </span>
                      )}
                    </div>

                    {/* Cuisine */}
                    {(listing as any).restaurantDetails?.cuisine && (
                      <div className="flex items-center gap-2 text-sm">
                        <UtensilsCrossed className="w-4 h-4 text-muted-foreground shrink-0" />
                        <span className="font-medium">Cuisine:</span>
                        <span className="text-muted-foreground">{(listing as any).restaurantDetails.cuisine}</span>
                      </div>
                    )}

                    {/* Opening hours */}
                    {(listing as any).restaurantDetails?.openingHours && (
                      <div className="flex items-start gap-2 text-sm">
                        <Clock className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
                        <span className="font-medium">Hours:</span>
                        <span className="text-muted-foreground">{(listing as any).restaurantDetails.openingHours}</span>
                      </div>
                    )}

                    {/* Links */}
                    <div className="flex flex-wrap gap-2">
                      {(listing as any).restaurantDetails?.menuUrl && (
                        <a href={(listing as any).restaurantDetails.menuUrl} target="_blank" rel="noopener noreferrer">
                          <button className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline">
                            <ExternalLink className="w-3.5 h-3.5" /> View Menu
                          </button>
                        </a>
                      )}
                      {(listing as any).restaurantDetails?.bookingUrl && (
                        <a href={(listing as any).restaurantDetails.bookingUrl} target="_blank" rel="noopener noreferrer">
                          <button className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline">
                            <ExternalLink className="w-3.5 h-3.5" /> Book a Table
                          </button>
                        </a>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </section>
            )}

            {listing.vertical === "PERSONAL" && (
              <section>
                <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
                  <Users className="w-5 h-5 text-violet-600" />
                  Plan Details
                </h2>
                <Card className="border-violet-200/60">
                  <CardContent className="p-5 space-y-4">
                    <div className="flex flex-wrap gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full bg-violet-100 text-violet-700 border border-violet-200">
                        18+ only
                      </span>
                      {(listing as any).personalDetails?.lookingFor && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full bg-violet-50 text-violet-700 border border-violet-100">
                          <Users className="w-3 h-3" /> Looking for: {(listing as any).personalDetails.lookingFor}
                        </span>
                      )}
                      {(listing as any).personalDetails?.safetyPreference && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full bg-green-50 text-green-700 border border-green-100">
                          <Shield className="w-3 h-3" /> {(listing as any).personalDetails.safetyPreference}
                        </span>
                      )}
                    </div>
                    {(listing as any).personalDetails?.intent && (
                      <div className="flex items-start gap-2 text-sm">
                        <Users className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
                        <span className="font-medium">Intent:</span>
                        <span className="text-muted-foreground">{(listing as any).personalDetails.intent}</span>
                      </div>
                    )}
                    {(listing as any).personalDetails?.ageRange && (
                      <div className="flex items-center gap-2 text-sm">
                        <Users className="w-4 h-4 text-muted-foreground shrink-0" />
                        <span className="font-medium">Age range:</span>
                        <span className="text-muted-foreground">{(listing as any).personalDetails.ageRange}</span>
                      </div>
                    )}
                    {(listing as any).personalDetails?.eventDate && (
                      <div className="flex items-center gap-2 text-sm">
                        <Calendar className="w-4 h-4 text-muted-foreground shrink-0" />
                        <span className="font-medium">Event date:</span>
                        <span className="text-muted-foreground">
                          {new Date((listing as any).personalDetails.eventDate).toLocaleDateString("en-ZA", { day: "numeric", month: "long", year: "numeric" })}
                        </span>
                      </div>
                    )}
                    {(listing as any).expiresAt && (
                      <div className="flex items-center gap-2 text-sm">
                        <Clock className="w-4 h-4 text-muted-foreground shrink-0" />
                        <span className="font-medium">Visibility:</span>
                        <span className={`text-muted-foreground ${isPersonalExpired ? "line-through" : ""}`}>
                          {isPersonalExpired
                            ? "Expired"
                            : `Until ${new Date((listing as any).expiresAt).toLocaleDateString("en-ZA", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}`}
                        </span>
                        {isPersonalExpired && <span className="text-xs text-gray-500">— Plans are visible for 48 hours</span>}
                      </div>
                    )}
                    <div className="flex items-start gap-2 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2.5">
                      <Shield className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-500" />
                      <span><strong>Safety reminder:</strong> Always meet in a public place, let someone know where you're going, and trust your instincts.</span>
                    </div>
                    {/* Cross-link to Events */}
                    <div className="flex items-center justify-between bg-orange-50 border border-orange-200 rounded-lg px-4 py-3">
                      <div className="flex items-center gap-2 text-sm">
                        <CalendarDays className="w-4 h-4 text-orange-500 shrink-0" />
                        <span className="text-orange-800">Looking for the actual event? Browse listings on Events.</span>
                      </div>
                      <Link href="/events">
                        <button className="text-xs font-semibold text-orange-600 hover:text-orange-800 whitespace-nowrap ml-3 underline underline-offset-2">Browse Events</button>
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              </section>
            )}

            {listing.vertical === "JOBS" && (
              <section>
                <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
                  <Briefcase className="w-5 h-5 text-amber-600" />
                  Job Details
                </h2>
                <Card className="border-amber-200/60">
                  <CardContent className="p-5 space-y-4">
                    <div className="flex flex-wrap gap-2">
                      {(listing as any).jobDetails?.jobType && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                          <Briefcase className="w-3.5 h-3.5" /> {(listing as any).jobDetails.jobType}
                        </span>
                      )}
                      {(listing as any).jobDetails?.remoteOrOnsite && (
                        <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full border ${
                          (listing as any).jobDetails.remoteOrOnsite === "Remote"
                            ? "bg-violet-50 text-violet-700 border-violet-200"
                            : (listing as any).jobDetails.remoteOrOnsite === "Hybrid"
                            ? "bg-sky-50 text-sky-700 border-sky-200"
                            : "bg-slate-50 text-slate-700 border-slate-200"
                        }`}>
                          {(listing as any).jobDetails.remoteOrOnsite === "Remote"
                            ? <Wifi className="w-3.5 h-3.5" />
                            : <Building className="w-3.5 h-3.5" />}
                          {(listing as any).jobDetails.remoteOrOnsite}
                        </span>
                      )}
                    </div>

                    {(listing as any).jobDetails?.salaryRange && (
                      <div className="flex items-center gap-2 text-sm">
                        <span className="text-amber-600 font-bold text-base">R</span>
                        <span className="font-semibold">{(listing as any).jobDetails.salaryRange}</span>
                        <span className="text-muted-foreground text-xs">per month</span>
                      </div>
                    )}

                    {(listing as any).jobDetails?.experienceRequired && (
                      <div className="flex items-center gap-2 text-sm">
                        <Clock className="w-4 h-4 text-muted-foreground shrink-0" />
                        <span className="font-medium">Experience required:</span>
                        <span className="text-muted-foreground">{(listing as any).jobDetails.experienceRequired}</span>
                      </div>
                    )}

                    <div className="flex items-start gap-2 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2.5">
                      <Shield className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-500" />
                      <span><strong>Safety:</strong> Never pay upfront to apply for a job. Report suspicious listings immediately.</span>
                    </div>
                  </CardContent>
                </Card>
              </section>
            )}

            {(listing.vertical as string) === "SPORTS_ACTIVITIES" && (
              <section>
                <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
                  <Dumbbell className="w-5 h-5 text-green-600" />
                  Activity Details
                </h2>
                <Card className="border-green-200/60">
                  <CardContent className="p-5 space-y-4">
                    {/* Badges row */}
                    <div className="flex flex-wrap gap-2">
                      {(listing as any).activityDetails?.skillLevel && (
                        <span className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full border ${
                          (listing as any).activityDetails.skillLevel === "Beginner"
                            ? "bg-green-50 text-green-700 border-green-200"
                            : (listing as any).activityDetails.skillLevel === "Intermediate"
                            ? "bg-yellow-50 text-yellow-700 border-yellow-200"
                            : (listing as any).activityDetails.skillLevel === "Advanced"
                            ? "bg-red-50 text-red-700 border-red-200"
                            : "bg-blue-50 text-blue-700 border-blue-200"
                        }`}>
                          {(listing as any).activityDetails.skillLevel}
                        </span>
                      )}
                      {(listing as any).activityDetails?.freeOrPaid && (
                        <span className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full border ${
                          (listing as any).activityDetails.freeOrPaid === "Free"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-orange-50 text-orange-700 border-orange-200"
                        }`}>
                          {(listing as any).activityDetails.freeOrPaid === "Free" ? "Free" : "Paid"}
                        </span>
                      )}
                      {(listing as any).activityDetails?.indoorOutdoor && (
                        <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full border ${
                          (listing as any).activityDetails.indoorOutdoor === "Outdoor"
                            ? "bg-sky-50 text-sky-700 border-sky-200"
                            : "bg-slate-50 text-slate-700 border-slate-200"
                        }`}>
                          {(listing as any).activityDetails.indoorOutdoor === "Outdoor"
                            ? <Sun className="w-3.5 h-3.5 inline mr-0.5" />
                            : null}
                          {(listing as any).activityDetails.indoorOutdoor}
                        </span>
                      )}
                      {(listing as any).activityDetails?.groupOrSolo && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full bg-violet-50 text-violet-700 border border-violet-100">
                          <Users className="w-3.5 h-3.5" />
                          {(listing as any).activityDetails.groupOrSolo}
                        </span>
                      )}
                    </div>

                    {/* Organizer */}
                    {(listing as any).activityDetails?.organizerName && (
                      <div className="flex items-center gap-2 text-sm">
                        <Users className="w-4 h-4 text-muted-foreground shrink-0" />
                        <span className="font-medium">Organizer:</span>
                        <span className="text-muted-foreground">{(listing as any).activityDetails.organizerName}</span>
                      </div>
                    )}

                    {/* Schedule */}
                    {(listing as any).activityDetails?.schedule && (
                      <div className="flex items-center gap-2 text-sm">
                        <Clock className="w-4 h-4 text-green-500 shrink-0" />
                        <span className="font-medium">Schedule:</span>
                        <span className="text-muted-foreground">{(listing as any).activityDetails.schedule}</span>
                      </div>
                    )}

                    {/* Activity type */}
                    {(listing as any).activityDetails?.activityType && (
                      <div className="flex items-center gap-2 text-sm">
                        <Dumbbell className="w-4 h-4 text-muted-foreground shrink-0" />
                        <span className="font-medium">Type:</span>
                        <span className="text-muted-foreground">{(listing as any).activityDetails.activityType}</span>
                      </div>
                    )}

                    {/* Equipment */}
                    {(listing as any).activityDetails?.equipmentNeeded && (
                      <div className="flex items-center gap-2 text-sm">
                        <CheckCircle className="w-4 h-4 text-muted-foreground shrink-0" />
                        <span className="font-medium">Equipment needed:</span>
                        <span className="text-muted-foreground">{(listing as any).activityDetails.equipmentNeeded}</span>
                      </div>
                    )}

                    {/* Contact method */}
                    {(listing as any).activityDetails?.contactMethod && (
                      <div className="flex items-center gap-2 text-sm">
                        <MessageSquare className="w-4 h-4 text-muted-foreground shrink-0" />
                        <span className="font-medium">How to join:</span>
                        <span className="text-muted-foreground">{(listing as any).activityDetails.contactMethod}</span>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </section>
            )}

            {listing.vertical === "EVENTS" && (
              <section>
                <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
                  <Music className="w-5 h-5 text-orange-600" />
                  Event Details
                </h2>
                <Card className="border-orange-200/60">
                  <CardContent className="p-5 space-y-4">
                    {/* Badges row */}
                    <div className="flex flex-wrap gap-2">
                      {(listing as any).eventDetails?.freeOrPaid && (
                        <span className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full border ${
                          (listing as any).eventDetails.freeOrPaid === "Free"
                            ? "bg-green-50 text-green-700 border-green-200"
                            : "bg-orange-50 text-orange-700 border-orange-200"
                        }`}>
                          <Ticket className="w-3.5 h-3.5" />
                          {(listing as any).eventDetails.freeOrPaid === "Free" ? "Free Entry" : "Paid Event"}
                        </span>
                      )}
                      {(listing as any).eventDetails?.indoorOutdoor && (
                        <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full border ${
                          (listing as any).eventDetails.indoorOutdoor === "Outdoor"
                            ? "bg-green-50 text-green-700 border-green-200"
                            : "bg-blue-50 text-blue-700 border-blue-200"
                        }`}>
                          {(listing as any).eventDetails.indoorOutdoor === "Outdoor"
                            ? <Sun className="w-3.5 h-3.5" />
                            : <Ticket className="w-3.5 h-3.5" />}
                          {(listing as any).eventDetails.indoorOutdoor}
                        </span>
                      )}
                      {(listing as any).eventDetails?.familyFriendly && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full bg-violet-50 text-violet-700 border border-violet-100">
                          <Users className="w-3.5 h-3.5" /> Family-friendly
                        </span>
                      )}
                    </div>

                    {/* Date and time */}
                    {(listing as any).eventDetails?.eventDate && (
                      <div className="flex items-center gap-2 text-sm">
                        <Calendar className="w-4 h-4 text-orange-500 shrink-0" />
                        <span className="font-medium">Date:</span>
                        <span className="text-muted-foreground">
                          {new Date((listing as any).eventDetails.eventDate + "T00:00:00").toLocaleDateString("en-ZA", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
                          {(listing as any).eventDetails?.eventTime && ` at ${(listing as any).eventDetails.eventTime}`}
                        </span>
                      </div>
                    )}

                    {/* Venue */}
                    {(listing as any).eventDetails?.venue && (
                      <div className="flex items-center gap-2 text-sm">
                        <MapPin className="w-4 h-4 text-muted-foreground shrink-0" />
                        <span className="font-medium">Venue:</span>
                        <span className="text-muted-foreground">{(listing as any).eventDetails.venue}</span>
                      </div>
                    )}

                    {/* Organizer */}
                    {(listing as any).eventDetails?.organizerName && (
                      <div className="flex items-center gap-2 text-sm">
                        <Users className="w-4 h-4 text-muted-foreground shrink-0" />
                        <span className="font-medium">Organizer:</span>
                        <span className="text-muted-foreground">{(listing as any).eventDetails.organizerName}</span>
                      </div>
                    )}

                    {/* Ticket URL */}
                    {(listing as any).eventDetails?.ticketUrl && (
                      <div className="flex items-center gap-2 text-sm">
                        <Ticket className="w-4 h-4 text-muted-foreground shrink-0" />
                        <span className="font-medium">Tickets:</span>
                        <a
                          href={(listing as any).eventDetails.ticketUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-orange-600 hover:underline flex items-center gap-1"
                        >
                          Get tickets <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    )}
                    {/* Cross-link to Personal */}
                    <div className="flex items-center justify-between bg-violet-50 border border-violet-200 rounded-lg px-4 py-3">
                      <div className="flex items-center gap-2 text-sm">
                        <PartyPopper className="w-4 h-4 text-violet-500 shrink-0" />
                        <span className="text-violet-800">Looking for someone to go with? Post a companion plan.</span>
                      </div>
                      <Link href="/list?vertical=PERSONAL">
                        <button className="text-xs font-semibold text-violet-600 hover:text-violet-800 whitespace-nowrap ml-3 underline underline-offset-2">Post a plan</button>
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              </section>
            )}

            {listing.vertical === "PROPERTY" && (listing as any).propertyDetails && (
              <section>
                <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
                  <Home className="w-5 h-5 text-primary" />
                  Property Details
                </h2>
                <Card>
                  <CardContent className="p-5 space-y-4">
                    {/* Rent/Sale badge */}
                    <div className="flex flex-wrap gap-2">
                      {(listing as any).propertyDetails?.rentOrSale && (
                        <span className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full border ${
                          (listing as any).propertyDetails.rentOrSale === "SALE"
                            ? "bg-amber-50 text-amber-700 border-amber-200"
                            : "bg-blue-50 text-blue-700 border-blue-200"
                        }`}>
                          {(listing as any).propertyDetails.rentOrSale === "SALE" ? "For Sale" : "To Rent"}
                        </span>
                      )}
                      {(listing as any).propertyDetails?.furnished && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full bg-purple-50 text-purple-700 border border-purple-100">
                          <CheckCircle className="w-3.5 h-3.5" /> Furnished
                        </span>
                      )}
                      {(listing as any).propertyDetails?.parkingAvailable && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full bg-slate-50 text-slate-700 border border-slate-100">
                          <Car className="w-3.5 h-3.5" /> Parking available
                        </span>
                      )}
                      {(listing as any).propertyDetails?.petFriendly && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full bg-green-50 text-green-700 border border-green-100">
                          <PawPrint className="w-3.5 h-3.5" /> Pet friendly
                        </span>
                      )}
                    </div>

                    {/* Beds / Baths / Floor size */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                      {(listing as any).propertyDetails?.bedrooms != null && (
                        <div className="flex items-center gap-2 text-sm">
                          <BedDouble className="w-4 h-4 text-muted-foreground shrink-0" />
                          <span className="font-medium">Bedrooms:</span>
                          <span className="text-muted-foreground">
                            {(listing as any).propertyDetails.bedrooms === 0 ? "Studio" : (listing as any).propertyDetails.bedrooms}
                          </span>
                        </div>
                      )}
                      {(listing as any).propertyDetails?.bathrooms != null && (
                        <div className="flex items-center gap-2 text-sm">
                          <Bath className="w-4 h-4 text-muted-foreground shrink-0" />
                          <span className="font-medium">Bathrooms:</span>
                          <span className="text-muted-foreground">{(listing as any).propertyDetails.bathrooms}</span>
                        </div>
                      )}
                      {(listing as any).propertyDetails?.floorSize && (
                        <div className="flex items-center gap-2 text-sm">
                          <Home className="w-4 h-4 text-muted-foreground shrink-0" />
                          <span className="font-medium">Floor size:</span>
                          <span className="text-muted-foreground">{(listing as any).propertyDetails.floorSize}</span>
                        </div>
                      )}
                    </div>

                    {/* Property type */}
                    {(listing as any).propertyDetails?.propertyType && (
                      <div className="flex items-center gap-2 text-sm">
                        <Home className="w-4 h-4 text-muted-foreground shrink-0" />
                        <span className="font-medium">Property type:</span>
                        <span className="text-muted-foreground">{(listing as any).propertyDetails.propertyType}</span>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </section>
            )}

            <section>
              <h2 className="text-2xl font-bold mb-4">Reviews</h2>
              <div className="space-y-6">
                {reviews?.length === 0 ? (
                  <p className="text-muted-foreground">No reviews yet. Be the first to review!</p>
                ) : (
                  reviews?.map(review => (
                    <div key={review.id} className="border-b pb-6">
                      <div className="flex items-center gap-2 mb-2">
                        <div className="font-semibold">{review.reviewerName}</div>
                        <div className="flex items-center text-amber-500 text-xs">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star key={i} className={`w-3 h-3 ${i < review.rating ? "fill-current" : "text-muted opacity-30"}`} />
                          ))}
                        </div>
                        <div className="text-xs text-muted-foreground ml-auto">
                          {new Date(review.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                      <p className="text-sm">{review.comment}</p>
                    </div>
                  ))
                )}
              </div>

              <Card className="mt-8">
                <CardHeader>
                  <CardTitle className="text-lg">Leave a Review</CardTitle>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleReviewSubmit} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-sm font-medium">Name</label>
                        <Input required value={reviewForm.name} onChange={e => setReviewForm({...reviewForm, name: e.target.value})} placeholder="Your name" />
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-medium">Rating (1-5)</label>
                        <Input type="number" min="1" max="5" required value={reviewForm.rating} onChange={e => setReviewForm({...reviewForm, rating: parseInt(e.target.value)})} />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Comment</label>
                      <Textarea required value={reviewForm.comment} onChange={e => setReviewForm({...reviewForm, comment: e.target.value})} placeholder="Share your experience..." />
                    </div>
                    <Button type="submit" disabled={createReview.isPending}>
                      {createReview.isPending ? "Posting..." : "Post Review"}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </section>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            <Card>
              <CardContent className="p-6">
                <div className="text-3xl font-bold mb-6 text-primary">
                  {listing.priceType === "FREE" && "Free"}
                  {listing.priceType === "CONTACT" && "Contact for price"}
                  {listing.priceType === "QUOTE" && "Get a quote"}
                  {(listing.priceType === "FIXED" || listing.priceType === "FROM") && (
                    <>
                      {listing.priceType === "FROM" && <span className="text-muted-foreground text-lg font-normal mr-2">From</span>}
                      R {Number(listing.priceAmount).toLocaleString()}
                    </>
                  )}
                </div>

                <div className="space-y-3 mb-6">
                  {isPersonalExpired ? (
                    <Button disabled className="w-full bg-gray-200 text-gray-500 cursor-not-allowed flex items-center justify-center gap-2">
                      <Clock className="w-4 h-4" />
                      Plan expired
                    </Button>
                  ) : (
                    <a href={formatWhatsAppLink(listing.whatsappNumber)} target="_blank" rel="noopener noreferrer" className="w-full">
                      <Button className="w-full bg-[#25D366] hover:bg-[#128C7E] text-white flex items-center justify-center gap-2">
                        <MessageSquare className="w-4 h-4" />
                        WhatsApp Provider
                      </Button>
                    </a>
                  )}
                  <Button
                    variant="outline"
                    disabled={isPersonalExpired}
                    className="w-full flex items-center justify-center gap-2"
                    onClick={() => {
                      document.getElementById('enquiry-form')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                  >
                    <Mail className="w-4 h-4" />
                    Send Enquiry
                  </Button>
                </div>

                <div className="border-t pt-4">
                  <h3 className="font-semibold mb-3">Provider Details</h3>
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-lg shrink-0">
                      {listing.ownerName?.charAt(0) || "P"}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-medium">{listing.ownerName || "Provider"}</span>
                        {listing.ownerIsVerified && (
                          <span className="inline-flex items-center gap-1 text-xs text-emerald-600 font-medium bg-emerald-50 border border-emerald-200 rounded-full px-2 py-0.5">
                            <ShieldCheck className="w-3 h-3" />
                            Verified
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground">Joined {new Date(listing.createdAt).getFullYear()}</div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card id="enquiry-form">
              <CardHeader>
                <CardTitle>Send an Enquiry</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleEnquirySubmit} className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Name</label>
                    <Input required value={enquiryForm.name} onChange={e => setEnquiryForm({...enquiryForm, name: e.target.value})} placeholder="Your name" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Phone Number</label>
                    <Input required value={enquiryForm.phone} onChange={e => setEnquiryForm({...enquiryForm, phone: e.target.value})} placeholder="082 123 4567" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Email (Optional)</label>
                    <Input type="email" value={enquiryForm.email} onChange={e => setEnquiryForm({...enquiryForm, email: e.target.value})} placeholder="you@example.com" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Message</label>
                    <Textarea required value={enquiryForm.message} onChange={e => setEnquiryForm({...enquiryForm, message: e.target.value})} placeholder={`Hi, I'm interested in ${listing.title}...`} rows={4} />
                  </div>
                  <Button type="submit" className="w-full" disabled={createEnquiry.isPending}>
                    {createEnquiry.isPending ? "Sending..." : "Send Message"}
                  </Button>
                </form>
              </CardContent>
            </Card>
          {/* Report listing */}
          <div className="text-center">
            <button
              className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-destructive transition-colors"
              onClick={() => {
                window.alert("Thank you for your report. Our team will review this listing within 24 hours.");
              }}
            >
              <Flag className="w-3 h-3" />
              Report this listing
            </button>
          </div>
        </div>
        </div>
      </div>
    </Layout>
  );
}
