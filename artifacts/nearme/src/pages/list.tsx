import { Layout } from "@/components/layout";
import { useCreateListing, useGetCategories } from "@workspace/api-client-react";
import { useState, useEffect, useRef } from "react";
import { useLocation, Link } from "wouter";
import { detectListingCategory, VERTICAL_LABELS, type DetectableVertical } from "@/utils/detect-category";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { MapPin, Tag, FileText, Phone, DollarSign, AlertCircle, Lock, CheckCircle2, Clock, Copy, Check, Eye, MessageCircle, Facebook, Twitter, LayoutDashboard, Users, Briefcase, Shield, Calendar, Ticket, Dumbbell, Sun, Home as HomeIcon, TriangleAlert, ArrowRight } from "lucide-react";
import { useAuth } from "@/context/auth";
import { AuthModal } from "@/components/auth-modal";
import { Skeleton } from "@/components/ui/skeleton";

const PROVINCES = [
  "Gauteng", "Western Cape", "KwaZulu-Natal", "Eastern Cape",
  "Limpopo", "Mpumalanga", "Free State", "North West", "Northern Cape"
];

const VERTICALS = [
  { id: "SERVICES", label: "Services" },
  { id: "SHOPS_DEALS", label: "Shops & Deals" },
  { id: "RESTAURANTS", label: "Restaurants" },
  { id: "PROPERTY", label: "Property" },
  { id: "PERSONAL", label: "Personal" },
  { id: "JOBS", label: "Jobs" },
  { id: "EVENTS", label: "Events" },
  { id: "SPORTS_ACTIVITIES", label: "Sports & Activities" },
];

const CONDITIONS = [
  { id: "New", label: "New" },
  { id: "Used", label: "Used" },
  { id: "Refurbished", label: "Refurbished" },
  { id: "Service", label: "Service (repair / skill)" },
];

interface FormErrors {
  vertical?: string;
  categoryId?: string;
  title?: string;
  description?: string;
  province?: string;
  city?: string;
  suburb?: string;
  priceType?: string;
  whatsappNumber?: string;
}

function FieldError({ msg }: { msg?: string }) {
  if (!msg) return null;
  return (
    <div className="flex items-center gap-1 text-destructive text-xs mt-1">
      <AlertCircle className="w-3 h-3" /> {msg}
    </div>
  );
}

interface CreatedListingInfo {
  id: number;
  title: string;
  isLive: boolean;
}

function ListingSuccessScreen({ listingId, title, isLive }: { listingId: number; title: string; isLive: boolean }) {
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();
  const listingUrl = `${window.location.origin}/listing/${listingId}`;
  const eu = encodeURIComponent(listingUrl);
  const et = encodeURIComponent(title);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(listingUrl);
      setCopied(true);
      toast({ title: "Link copied", description: "Listing link copied to clipboard." });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({ title: "Copy failed", variant: "destructive" });
    }
  };

  return (
    <Layout>
      <div className="container mx-auto px-4 py-16 max-w-lg text-center">
        <div className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 ${isLive ? "bg-green-100" : "bg-amber-50 border-2 border-amber-200"}`}>
          {isLive
            ? <CheckCircle2 className="w-10 h-10 text-green-600" />
            : <Clock className="w-10 h-10 text-amber-500" />
          }
        </div>

        <h1 className="text-3xl font-extrabold mb-3">
          {isLive ? "Your listing is live!" : "Your listing is pending review"}
        </h1>
        <p className="text-muted-foreground mb-8 text-base max-w-sm mx-auto">
          {isLive
            ? "Congratulations! Your listing is now visible to customers across South Africa. Share it to start getting enquiries."
            : "Great work! Our team reviews new listings within 24 hours. In the meantime, share the link with people you know."}
        </p>

        <div className="flex items-center gap-2 bg-muted rounded-xl px-3 py-2.5 mb-6 text-left">
          <span className="text-xs text-muted-foreground truncate flex-1 font-mono select-all">
            {listingUrl}
          </span>
          <Button variant="secondary" size="sm" onClick={handleCopy} className="shrink-0 gap-1.5 h-8">
            {copied ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? "Copied!" : "Copy link"}
          </Button>
        </div>

        <p className="text-xs font-semibold text-muted-foreground mb-3 uppercase tracking-wider">Share your listing</p>
        <div className="flex flex-wrap justify-center gap-2 mb-8">
          <a
            href={`https://wa.me/?text=${encodeURIComponent(`${title} — Check it out on NearMe: ${listingUrl}`)}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Button className="bg-[#25D366] hover:bg-[#1ebe5d] text-white gap-2 h-9">
              <MessageCircle className="w-4 h-4" /> WhatsApp
            </Button>
          </a>
          <a
            href={`https://www.facebook.com/sharer/sharer.php?u=${eu}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Button className="bg-[#1877F2] hover:bg-[#1464d8] text-white gap-2 h-9">
              <Facebook className="w-4 h-4" /> Facebook
            </Button>
          </a>
          <a
            href={`https://twitter.com/intent/tweet?text=${et}&url=${eu}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Button variant="outline" className="gap-2 h-9">
              <Twitter className="w-4 h-4" /> X / Twitter
            </Button>
          </a>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          {isLive && (
            <Link href={`/listing/${listingId}`}>
              <Button size="lg" className="w-full sm:w-auto gap-2">
                <Eye className="w-4 h-4" /> View listing
              </Button>
            </Link>
          )}
          <Link href="/dashboard">
            <Button variant="outline" size="lg" className="w-full sm:w-auto gap-2">
              <LayoutDashboard className="w-4 h-4" /> Go to dashboard
            </Button>
          </Link>
        </div>
      </div>
    </Layout>
  );
}

export default function CreateListing() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { user, isLoading: authLoading } = useAuth();
  const [authOpen, setAuthOpen] = useState(false);
  const [authTab, setAuthTab] = useState<"login" | "signup">("signup");
  const [createdListing, setCreatedListing] = useState<CreatedListingInfo | null>(null);
  const createListing = useCreateListing();

  const [formData, setFormData] = useState({
    vertical: "SERVICES",
    categoryId: "",
    title: "",
    description: "",
    condition: "",
    province: "",
    city: "",
    suburb: "",
    priceType: "",
    priceAmount: "",
    whatsappNumber: "",
  });

  const [personalData, setPersonalData] = useState({
    intent: "",
    lookingFor: "",
    ageRange: "",
    safetyPreference: "Public meetup",
    eventDate: "",
  });

  const [agreeAdult, setAgreeAdult] = useState(false);
  const [agreeNoUpfrontFees, setAgreeNoUpfrontFees] = useState(false);

  const [jobData, setJobData] = useState({
    jobType: "",
    salaryRange: "",
    remoteOrOnsite: "Onsite",
    experienceRequired: "",
  });

  const [restaurantData, setRestaurantData] = useState({
    cuisine: "",
    openingHours: "",
    menuUrl: "",
    bookingUrl: "",
    priceLevel: "R",
    dineInAvailable: true,
    takeawayAvailable: true,
    deliveryAvailable: false,
  });

  const [propertyData, setPropertyData] = useState({
    propertyType: "",
    bedrooms: "",
    bathrooms: "",
    rentOrSale: "RENT",
    deposit: "",
    furnished: false,
    floorSize: "",
    parkingAvailable: false,
    petFriendly: false,
  });

  const [eventData, setEventData] = useState({
    eventDate: "",
    eventTime: "",
    venue: "",
    organizerName: "",
    freeOrPaid: "Free",
    indoorOutdoor: "Indoor",
    familyFriendly: false,
    ticketAvailable: false,
    ticketUrl: "",
  });

  const [activityData, setActivityData] = useState({
    activityType: "",
    skillLevel: "All levels",
    schedule: "",
    freeOrPaid: "Free",
    indoorOutdoor: "Outdoor",
    groupOrSolo: "Group",
    equipmentNeeded: "",
    organizerName: "",
    contactMethod: "",
  });

  const [errors, setErrors] = useState<FormErrors>({});
  const [categoryWarning, setCategoryWarning] = useState<{
    predictedVertical: DetectableVertical;
    confidence: "high" | "medium" | "low";
    matchedKeywords: string[];
    suggestionMessage: string;
  } | null>(null);
  const [confirmOverride, setConfirmOverride] = useState(false);
  const detectionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { data: categories, isLoading: isCategoriesLoading } = useGetCategories(
    { vertical: formData.vertical as any },
    { query: { enabled: !!formData.vertical } as any }
  );

  useEffect(() => {
    if (detectionTimerRef.current) clearTimeout(detectionTimerRef.current);
    detectionTimerRef.current = setTimeout(() => {
      if (!formData.title && !formData.description) {
        setCategoryWarning(null);
        return;
      }
      const result = detectListingCategory({
        title: formData.title,
        description: formData.description,
        selectedVertical: formData.vertical,
      });
      if (
        result.predictedVertical &&
        result.suggestionMessage &&
        result.confidence !== "none"
      ) {
        setCategoryWarning({
          predictedVertical: result.predictedVertical,
          confidence: result.confidence as "high" | "medium" | "low",
          matchedKeywords: result.matchedKeywords,
          suggestionMessage: result.suggestionMessage,
        });
        setConfirmOverride(false);
      } else {
        setCategoryWarning(null);
      }
    }, 800);
    return () => {
      if (detectionTimerRef.current) clearTimeout(detectionTimerRef.current);
    };
  }, [formData.title, formData.description, formData.vertical]);

  const validate = (): FormErrors => {
    const e: FormErrors = {};
    if (!formData.vertical) e.vertical = "Please select a listing type.";
    if (!formData.categoryId) e.categoryId = "Please select a category.";
    if (!formData.title.trim()) e.title = "Title is required.";
    else if (formData.title.trim().length < 10) e.title = "Title must be at least 10 characters.";
    if (!formData.description.trim()) e.description = "Description is required.";
    else if (formData.description.trim().length < 30) e.description = "Description must be at least 30 characters.";
    if (!formData.province) e.province = "Please select a province.";
    if (!formData.city.trim()) e.city = "City is required.";
    if (!formData.suburb.trim()) e.suburb = "Suburb is required.";
    if (!formData.priceType && formData.vertical !== "PERSONAL" && formData.vertical !== "JOBS" && formData.vertical !== "EVENTS" && formData.vertical !== "SPORTS_ACTIVITIES") e.priceType = "Please select a pricing model.";
    if (formData.vertical === "JOBS" && !agreeNoUpfrontFees) {
      toast({ title: "Confirmation required", description: "You must confirm this job does not require upfront fees.", variant: "destructive" });
      return e;
    }
    if (formData.vertical === "PERSONAL" && !agreeAdult) {
      toast({ title: "18+ confirmation required", description: "You must confirm you are 18 or older to post in the Personal section.", variant: "destructive" });
      return e;
    }
    if (!formData.whatsappNumber.trim()) e.whatsappNumber = "WhatsApp number is required.";
    else if (!/^[\d\s+\-()]{9,15}$/.test(formData.whatsappNumber.trim())) {
      e.whatsappNumber = "Enter a valid South African phone number.";
    }
    return e;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      toast({ title: "Please fix the errors below before submitting.", variant: "destructive" });
      return;
    }
    setErrors({});

    const rawDescription = formData.description.trim();
    const finalDescription =
      isDeals && formData.condition
        ? `Condition: ${formData.condition}\n${rawDescription}`
        : rawDescription;

    if (isPersonal && !formData.priceType) {
      setFormData(prev => ({ ...prev, priceType: "FREE" }));
    }
    if (isJobs && !formData.priceType) {
      setFormData(prev => ({ ...prev, priceType: "CONTACT" }));
    }
    if (isEvents && !formData.priceType) {
      setFormData(prev => ({ ...prev, priceType: eventData.freeOrPaid === "Free" ? "FREE" : "FIXED" }));
    }
    if (isActivities && !formData.priceType) {
      setFormData(prev => ({ ...prev, priceType: activityData.freeOrPaid === "Free" ? "FREE" : "FIXED" }));
    }

    createListing.mutate({
      data: {
        ownerId: user!.id,
        vertical: formData.vertical as any,
        ...(confirmOverride ? { confirmCategoryOverride: true } : {}),
        categoryId: parseInt(formData.categoryId),
        title: formData.title.trim(),
        description: finalDescription,
        province: formData.province,
        city: formData.city.trim(),
        suburb: formData.suburb.trim(),
        priceType: (isPersonal ? "FREE" : isJobs ? (formData.priceType || "CONTACT") : isEvents ? (eventData.freeOrPaid === "Free" ? "FREE" : (formData.priceType || "FIXED")) : isActivities ? (activityData.freeOrPaid === "Free" ? "FREE" : (formData.priceType || "FIXED")) : formData.priceType) as any,
        priceAmount: formData.priceAmount ? parseFloat(formData.priceAmount) : undefined,
        whatsappNumber: formData.whatsappNumber.trim(),
        ...(isRestaurant ? {
          restaurantDetails: {
            cuisine: restaurantData.cuisine || undefined,
            openingHours: restaurantData.openingHours || undefined,
            menuUrl: restaurantData.menuUrl || undefined,
            bookingUrl: restaurantData.bookingUrl || undefined,
            priceLevel: restaurantData.priceLevel,
            dineInAvailable: restaurantData.dineInAvailable,
            takeawayAvailable: restaurantData.takeawayAvailable,
            deliveryAvailable: restaurantData.deliveryAvailable,
          }
        } : {}),
        ...(isProperty ? {
          propertyDetails: {
            propertyType: propertyData.propertyType || undefined,
            bedrooms: propertyData.bedrooms ? parseInt(propertyData.bedrooms) : undefined,
            bathrooms: propertyData.bathrooms ? parseInt(propertyData.bathrooms) : undefined,
            rentOrSale: propertyData.rentOrSale,
            deposit: propertyData.deposit || undefined,
            furnished: propertyData.furnished,
            floorSize: propertyData.floorSize || undefined,
            parkingAvailable: propertyData.parkingAvailable,
            petFriendly: propertyData.petFriendly,
          }
        } : {}),
        ...(isPersonal ? {
          personalDetails: {
            intent: personalData.intent || undefined,
            lookingFor: personalData.lookingFor || undefined,
            ageRange: personalData.ageRange || undefined,
            safetyPreference: personalData.safetyPreference || undefined,
            eventDate: personalData.eventDate || undefined,
          }
        } : {}),
        ...(isJobs ? {
          jobDetails: {
            jobType: jobData.jobType || undefined,
            salaryRange: jobData.salaryRange || undefined,
            remoteOrOnsite: jobData.remoteOrOnsite || undefined,
            experienceRequired: jobData.experienceRequired || undefined,
          }
        } : {}),
        ...(isEvents ? {
          eventDetails: {
            eventDate: eventData.eventDate || undefined,
            eventTime: eventData.eventTime || undefined,
            venue: eventData.venue || undefined,
            organizerName: eventData.organizerName || undefined,
            freeOrPaid: eventData.freeOrPaid,
            indoorOutdoor: eventData.indoorOutdoor,
            familyFriendly: eventData.familyFriendly,
            ticketAvailable: eventData.ticketAvailable,
            ticketUrl: eventData.ticketUrl || undefined,
          }
        } : {}),
        ...(isActivities ? {
          activityDetails: {
            activityType: activityData.activityType || undefined,
            skillLevel: activityData.skillLevel,
            schedule: activityData.schedule || undefined,
            freeOrPaid: activityData.freeOrPaid,
            indoorOutdoor: activityData.indoorOutdoor,
            groupOrSolo: activityData.groupOrSolo,
            equipmentNeeded: activityData.equipmentNeeded || undefined,
            organizerName: activityData.organizerName || undefined,
            contactMethod: activityData.contactMethod || undefined,
          }
        } : {}),
      } as any,
    }, {
      onSuccess: (listing) => {
        setCreatedListing({
          id: listing.id,
          title: listing.title,
          isLive: listing.status === "ACTIVE",
        });
      },
      onError: (err: any) => {
        const errData = err?.response?.data;
        if (errData?.error === "category_mismatch") {
          setCategoryWarning({
            predictedVertical: errData.predictedVertical,
            confidence: errData.confidence,
            matchedKeywords: errData.matchedKeywords,
            suggestionMessage: errData.suggestionMessage,
          });
          setConfirmOverride(false);
          window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" });
          return;
        }
        const msg = errData?.error ?? "Failed to create listing. Please try again.";
        toast({ title: "Error", description: msg, variant: "destructive" });
      },
    });
  };

  const isService = formData.vertical === "SERVICES";
  const isDeals = formData.vertical === "SHOPS_DEALS";
  const isRestaurant = formData.vertical === "RESTAURANTS";
  const isProperty = formData.vertical === "PROPERTY";
  const isPersonal = formData.vertical === "PERSONAL";
  const isJobs = formData.vertical === "JOBS";
  const isEvents = formData.vertical === "EVENTS";
  const isActivities = formData.vertical === "SPORTS_ACTIVITIES";
  const buttonLabel = createListing.isPending
    ? "Submitting…"
    : isService ? "List your service"
    : isRestaurant ? "List your restaurant"
    : isProperty ? "List your property"
    : isPersonal ? "Post your plan"
    : isJobs ? "Post job listing"
    : isEvents ? "Post event"
    : isActivities ? "Post activity"
    : "Create listing";

  const set = (field: keyof typeof formData) => (val: string) => {
    setFormData(prev => ({ ...prev, [field]: val }));
    if (errors[field as keyof FormErrors]) setErrors(prev => ({ ...prev, [field]: undefined }));
  };

  if (authLoading) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-16 max-w-3xl">
          <Skeleton className="h-48 w-full" />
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
          <h1 className="text-2xl font-bold mb-2">Sign in to list a service</h1>
          <p className="text-muted-foreground mb-3">
            You need to be signed in to create a listing on NearMe.
          </p>
          <p className="text-sm text-muted-foreground mb-6">
            New here? Create a provider account — it's free.
          </p>
          <div className="flex gap-3 justify-center">
            <Button variant="outline" onClick={() => { setAuthTab("login"); setAuthOpen(true); }}>Sign in</Button>
            <Button onClick={() => { setAuthTab("signup"); setAuthOpen(true); }}>Create account</Button>
          </div>
          <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} defaultTab={authTab} />
        </div>
      </Layout>
    );
  }

  if (user.role === "CUSTOMER") {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-20 max-w-md text-center">
          <div className="w-16 h-16 rounded-full bg-amber-50 border-2 border-amber-200 flex items-center justify-center mx-auto mb-5">
            <AlertCircle className="w-7 h-7 text-amber-500" />
          </div>
          <h1 className="text-2xl font-bold mb-2">Provider account needed</h1>
          <p className="text-muted-foreground mb-6">
            You're signed in as a customer. To list services on NearMe, you need a provider account.
            Create a new account and select <strong>List my services</strong>.
          </p>
          <Button onClick={() => setAuthOpen(true)}>Create provider account</Button>
          <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} defaultTab="signup" />
        </div>
      </Layout>
    );
  }

  if (createdListing) {
    return (
      <ListingSuccessScreen
        listingId={createdListing.id}
        title={createdListing.title}
        isLive={createdListing.isLive}
      />
    );
  }

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8 max-w-3xl">
        <div className="mb-8">
          <h1 className="text-3xl font-extrabold mb-1">
            {isService ? "List your service" : isDeals ? "List your shop or item" : "Create a listing"}
          </h1>
          <p className="text-muted-foreground">Fill out the details below to reach thousands of South Africans.</p>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          {/* Category */}
          <Card className="mb-5 shadow-sm">
            <CardHeader className="pb-4">
              <CardTitle className="text-base flex items-center gap-2"><Tag className="w-4 h-4 text-primary" /> Type &amp; Category</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Listing type <span className="text-destructive">*</span></label>
                  <Select value={formData.vertical} onValueChange={v => { set("vertical")(v); set("categoryId")(""); }}>
                    <SelectTrigger className={errors.vertical ? "border-destructive" : ""}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {VERTICALS.map(v => <SelectItem key={v.id} value={v.id}>{v.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <FieldError msg={errors.vertical} />
                </div>

                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Category <span className="text-destructive">*</span></label>
                  <Select
                    disabled={!formData.vertical || isCategoriesLoading}
                    value={formData.categoryId}
                    onValueChange={set("categoryId")}
                  >
                    <SelectTrigger className={errors.categoryId ? "border-destructive" : ""}>
                      <SelectValue placeholder={!formData.vertical ? "Select type first" : "Select category"} />
                    </SelectTrigger>
                    <SelectContent>
                      {categories?.map(c => <SelectItem key={c.id} value={c.id.toString()}>{c.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <FieldError msg={errors.categoryId} />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Personal Details */}
          {isPersonal && (
            <Card className="mb-5 shadow-sm border-violet-200/60">
              <CardHeader className="pb-4">
                <CardTitle className="text-base flex items-center gap-2">
                  <Users className="w-4 h-4 text-violet-600" /> Personal Plan Details
                </CardTitle>
                <CardDescription>
                  Help others understand what you're looking for. All fields are optional.
                  <span className="block mt-1 text-violet-600 font-medium">Personal posts stay visible for 48 hours to keep plans fresh.</span>
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="bg-amber-50 border border-amber-200 rounded-lg px-3 py-2.5 flex items-start gap-2">
                  <span className="text-amber-600 text-sm font-semibold shrink-0">18+</span>
                  <p className="text-xs text-amber-700">
                    The Personal section is for adults 18 and older only. Always meet in public places and prioritise your safety.
                  </p>
                </div>
                <label className="flex items-start gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={agreeAdult}
                    onChange={e => setAgreeAdult(e.target.checked)}
                    className="rounded border-input mt-0.5 shrink-0"
                    required
                  />
                  <span className="text-sm font-medium">
                    I confirm I am 18 years or older and agree to the community safety guidelines <span className="text-destructive">*</span>
                  </span>
                </label>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">What are you looking for?</label>
                    <Select value={personalData.lookingFor} onValueChange={v => setPersonalData(p => ({ ...p, lookingFor: v }))}>
                      <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Friend">Friend</SelectItem>
                        <SelectItem value="Group">Group</SelectItem>
                        <SelectItem value="Plus-one">Plus-one</SelectItem>
                        <SelectItem value="Activity partner">Activity partner</SelectItem>
                        <SelectItem value="Date">Date</SelectItem>
                        <SelectItem value="Travel buddy">Travel buddy</SelectItem>
                        <SelectItem value="Study partner">Study partner</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">Age range preference</label>
                    <Input
                      placeholder="e.g. 25-40 or 18+"
                      value={personalData.ageRange}
                      onChange={e => setPersonalData(p => ({ ...p, ageRange: e.target.value }))}
                    />
                  </div>
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">Safety preference</label>
                    <Select value={personalData.safetyPreference} onValueChange={v => setPersonalData(p => ({ ...p, safetyPreference: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Public meetup">Public meetup only</SelectItem>
                        <SelectItem value="Group activity">Group activity</SelectItem>
                        <SelectItem value="Online first">Online chat first</SelectItem>
                        <SelectItem value="Flexible">Flexible</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">Event date (optional)</label>
                    <Input
                      type="date"
                      value={personalData.eventDate}
                      onChange={e => setPersonalData(p => ({ ...p, eventDate: e.target.value }))}
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Your intent (optional)</label>
                  <Input
                    placeholder="e.g. Looking for a casual hiking buddy on weekends"
                    value={personalData.intent}
                    onChange={e => setPersonalData(p => ({ ...p, intent: e.target.value }))}
                  />
                </div>
              </CardContent>
            </Card>
          )}

          {/* Job Details */}
          {isJobs && (
            <Card className="mb-5 shadow-sm border-amber-200/60">
              <CardHeader className="pb-4">
                <CardTitle className="text-base flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-amber-600" /> Job Details
                </CardTitle>
                <CardDescription>
                  Add specific information about this job opportunity.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="bg-amber-50 border border-amber-200 rounded-lg px-3 py-2.5 flex items-start gap-2">
                  <Shield className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                  <p className="text-xs text-amber-700">
                    Never ask applicants to pay upfront fees. NearMe does not allow scam job postings.
                  </p>
                </div>
                <label className="flex items-start gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={agreeNoUpfrontFees}
                    onChange={e => setAgreeNoUpfrontFees(e.target.checked)}
                    className="rounded border-input mt-0.5 shrink-0"
                    required
                  />
                  <span className="text-sm font-medium">
                    I confirm this job post does not require applicants to pay any upfront fees <span className="text-destructive">*</span>
                  </span>
                </label>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">Job type</label>
                    <Select value={jobData.jobType} onValueChange={v => setJobData(p => ({ ...p, jobType: v }))}>
                      <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Full-time">Full-time</SelectItem>
                        <SelectItem value="Part-time">Part-time</SelectItem>
                        <SelectItem value="Freelance">Freelance</SelectItem>
                        <SelectItem value="Contract">Contract</SelectItem>
                        <SelectItem value="Internship">Internship</SelectItem>
                        <SelectItem value="Temporary">Temporary</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">Work location</label>
                    <Select value={jobData.remoteOrOnsite} onValueChange={v => setJobData(p => ({ ...p, remoteOrOnsite: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Onsite">Onsite</SelectItem>
                        <SelectItem value="Remote">Remote</SelectItem>
                        <SelectItem value="Hybrid">Hybrid</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">Salary range (optional)</label>
                    <Input
                      placeholder="e.g. 8,000 – 12,000 pm"
                      value={jobData.salaryRange}
                      onChange={e => setJobData(p => ({ ...p, salaryRange: e.target.value }))}
                    />
                    <p className="text-xs text-muted-foreground">Monthly range in ZAR. Leave blank if negotiable.</p>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">Experience required (optional)</label>
                    <Input
                      placeholder="e.g. 1-2 years, Entry level"
                      value={jobData.experienceRequired}
                      onChange={e => setJobData(p => ({ ...p, experienceRequired: e.target.value }))}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Sports & Activities Details */}
          {isActivities && (
            <Card className="mb-5 shadow-sm border-green-200/60">
              <CardHeader className="pb-4">
                <CardTitle className="text-base flex items-center gap-2">
                  <Dumbbell className="w-4 h-4 text-green-600" /> Activity Details
                </CardTitle>
                <CardDescription>
                  Help people find and join your activity or group.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">Organizer / club name (optional)</label>
                    <input
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      placeholder="e.g. Soweto United FC"
                      value={activityData.organizerName}
                      onChange={e => setActivityData(p => ({ ...p, organizerName: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">Activity type (optional)</label>
                    <input
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      placeholder="e.g. 5-a-side, Boot camp"
                      value={activityData.activityType}
                      onChange={e => setActivityData(p => ({ ...p, activityType: e.target.value }))}
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Schedule</label>
                  <input
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    placeholder="e.g. Sundays 08:00, Every Saturday morning"
                    value={activityData.schedule}
                    onChange={e => setActivityData(p => ({ ...p, schedule: e.target.value }))}
                  />
                </div>
                <div className="grid sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">Skill level</label>
                    <Select value={activityData.skillLevel} onValueChange={v => setActivityData(p => ({ ...p, skillLevel: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="All levels">All levels</SelectItem>
                        <SelectItem value="Beginner">Beginner</SelectItem>
                        <SelectItem value="Intermediate">Intermediate</SelectItem>
                        <SelectItem value="Advanced">Advanced</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">Free or paid</label>
                    <Select value={activityData.freeOrPaid} onValueChange={v => setActivityData(p => ({ ...p, freeOrPaid: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Free">Free</SelectItem>
                        <SelectItem value="Paid">Paid</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">Indoor or outdoor</label>
                    <Select value={activityData.indoorOutdoor} onValueChange={v => setActivityData(p => ({ ...p, indoorOutdoor: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Outdoor">Outdoor</SelectItem>
                        <SelectItem value="Indoor">Indoor</SelectItem>
                        <SelectItem value="Both">Both</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">Group or solo</label>
                    <Select value={activityData.groupOrSolo} onValueChange={v => setActivityData(p => ({ ...p, groupOrSolo: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Group">Group</SelectItem>
                        <SelectItem value="Solo">Solo</SelectItem>
                        <SelectItem value="Both">Both</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">Equipment needed (optional)</label>
                    <input
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      placeholder="e.g. Running shoes, Boxing gloves"
                      value={activityData.equipmentNeeded}
                      onChange={e => setActivityData(p => ({ ...p, equipmentNeeded: e.target.value }))}
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Contact / additional info (optional)</label>
                  <input
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    placeholder="e.g. Message on WhatsApp to join, or walk-ins welcome"
                    value={activityData.contactMethod}
                    onChange={e => setActivityData(p => ({ ...p, contactMethod: e.target.value }))}
                  />
                </div>
              </CardContent>
            </Card>
          )}

          {/* Events Details */}
          {isEvents && (
            <Card className="mb-5 shadow-sm border-orange-200/60">
              <CardHeader className="pb-4">
                <CardTitle className="text-base flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-orange-600" /> Event Details
                </CardTitle>
                <CardDescription>
                  Add specific information about your event.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">Event date <span className="text-destructive">*</span></label>
                    <Input
                      type="date"
                      value={eventData.eventDate}
                      onChange={e => setEventData(p => ({ ...p, eventDate: e.target.value }))}
                      min={new Date().toISOString().split("T")[0]}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">Event time (optional)</label>
                    <Input
                      type="time"
                      value={eventData.eventTime}
                      onChange={e => setEventData(p => ({ ...p, eventTime: e.target.value }))}
                    />
                  </div>
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">Venue / location name</label>
                    <Input
                      placeholder="e.g. The Dome, Orlando Stadium"
                      value={eventData.venue}
                      onChange={e => setEventData(p => ({ ...p, venue: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">Organizer name (optional)</label>
                    <Input
                      placeholder="e.g. Vibez Entertainment"
                      value={eventData.organizerName}
                      onChange={e => setEventData(p => ({ ...p, organizerName: e.target.value }))}
                    />
                  </div>
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">Admission</label>
                    <Select value={eventData.freeOrPaid} onValueChange={v => setEventData(p => ({ ...p, freeOrPaid: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Free">Free</SelectItem>
                        <SelectItem value="Paid">Paid</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">Venue type</label>
                    <Select value={eventData.indoorOutdoor} onValueChange={v => setEventData(p => ({ ...p, indoorOutdoor: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Indoor">Indoor</SelectItem>
                        <SelectItem value="Outdoor">Outdoor</SelectItem>
                        <SelectItem value="Both">Both (Indoor & Outdoor)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Ticket link (optional)</label>
                  <Input
                    type="url"
                    placeholder="https://quicket.co.za/..."
                    value={eventData.ticketUrl}
                    onChange={e => setEventData(p => ({ ...p, ticketUrl: e.target.value }))}
                  />
                  <p className="text-xs text-muted-foreground">Link to Quicket, Webtickets, or any other ticketing platform.</p>
                </div>
                <div className="flex flex-wrap gap-6">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={eventData.ticketAvailable}
                      onChange={e => setEventData(p => ({ ...p, ticketAvailable: e.target.checked }))}
                      className="rounded border-input"
                    />
                    <span className="text-sm font-medium flex items-center gap-1.5"><Ticket className="w-3.5 h-3.5 text-blue-500" /> Tickets available online</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={eventData.familyFriendly}
                      onChange={e => setEventData(p => ({ ...p, familyFriendly: e.target.checked }))}
                      className="rounded border-input"
                    />
                    <span className="text-sm font-medium flex items-center gap-1.5"><Users className="w-3.5 h-3.5 text-violet-500" /> Family-friendly event</span>
                  </label>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Property Details */}
          {isProperty && (
            <Card className="mb-5 shadow-sm border-blue-200/50">
              <CardHeader className="pb-4">
                <CardTitle className="text-base flex items-center gap-2">
                  <span className="text-blue-500">🏠</span> Property Details
                </CardTitle>
                <CardDescription>Add specific information about your property.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">Rent or sale</label>
                    <Select value={propertyData.rentOrSale} onValueChange={v => setPropertyData(p => ({ ...p, rentOrSale: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="RENT">To Rent</SelectItem>
                        <SelectItem value="SALE">For Sale</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">Property type</label>
                    <Input
                      placeholder="e.g. Room, Apartment, House"
                      value={propertyData.propertyType}
                      onChange={e => setPropertyData(p => ({ ...p, propertyType: e.target.value }))}
                    />
                  </div>
                </div>
                <div className="grid sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">Bedrooms</label>
                    <Select value={propertyData.bedrooms || "none"} onValueChange={v => setPropertyData(p => ({ ...p, bedrooms: v === "none" ? "" : v }))}>
                      <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Not specified</SelectItem>
                        <SelectItem value="0">Studio / Bachelor</SelectItem>
                        <SelectItem value="1">1 bedroom</SelectItem>
                        <SelectItem value="2">2 bedrooms</SelectItem>
                        <SelectItem value="3">3 bedrooms</SelectItem>
                        <SelectItem value="4">4 bedrooms</SelectItem>
                        <SelectItem value="5">5+ bedrooms</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">Bathrooms</label>
                    <Select value={propertyData.bathrooms || "none"} onValueChange={v => setPropertyData(p => ({ ...p, bathrooms: v === "none" ? "" : v }))}>
                      <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Not specified</SelectItem>
                        <SelectItem value="1">1 bathroom</SelectItem>
                        <SelectItem value="2">2 bathrooms</SelectItem>
                        <SelectItem value="3">3 bathrooms</SelectItem>
                        <SelectItem value="4">4+ bathrooms</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">Floor size (optional)</label>
                    <Input
                      placeholder="e.g. 45m²"
                      value={propertyData.floorSize}
                      onChange={e => setPropertyData(p => ({ ...p, floorSize: e.target.value }))}
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Reference amount (optional)</label>
                  <Input
                    placeholder="e.g. R3,000 pm or R500,000"
                    value={propertyData.deposit}
                    onChange={e => setPropertyData(p => ({ ...p, deposit: e.target.value }))}
                  />
                  <p className="text-xs text-muted-foreground">You can include a reference amount or contact note here.</p>
                </div>
                <div>
                  <label className="text-sm font-medium mb-2 block">Amenities</label>
                  <div className="flex flex-wrap gap-4">
                    {([
                      { key: "furnished", label: "Furnished" },
                      { key: "parkingAvailable", label: "Parking available" },
                      { key: "petFriendly", label: "Pet friendly" },
                    ] as const).map(({ key, label }) => (
                      <label key={key} className="flex items-center gap-2 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={propertyData[key]}
                          onChange={e => setPropertyData(p => ({ ...p, [key]: e.target.checked }))}
                          className="rounded border-input"
                        />
                        <span className="text-sm font-medium">{label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Restaurant Details */}
          {isRestaurant && (
            <Card className="mb-5 shadow-sm border-orange-200/50">
              <CardHeader className="pb-4">
                <CardTitle className="text-base flex items-center gap-2">
                  <span className="text-orange-500">🍽</span> Restaurant Details
                </CardTitle>
                <CardDescription>Add specific information about your restaurant.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">Cuisine type</label>
                    <Input
                      placeholder="e.g. South African, Indian, Italian"
                      value={restaurantData.cuisine}
                      onChange={e => setRestaurantData(p => ({ ...p, cuisine: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">Price level</label>
                    <Select value={restaurantData.priceLevel} onValueChange={v => setRestaurantData(p => ({ ...p, priceLevel: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="R">R — Budget friendly</SelectItem>
                        <SelectItem value="RR">RR — Mid-range</SelectItem>
                        <SelectItem value="RRR">RRR — Fine dining</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Opening hours</label>
                  <Input
                    placeholder="e.g. Mon–Fri 08:00–22:00, Sat–Sun 09:00–23:00"
                    value={restaurantData.openingHours}
                    onChange={e => setRestaurantData(p => ({ ...p, openingHours: e.target.value }))}
                  />
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">Menu URL (optional)</label>
                    <Input
                      type="url"
                      placeholder="https://..."
                      value={restaurantData.menuUrl}
                      onChange={e => setRestaurantData(p => ({ ...p, menuUrl: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">Booking URL (optional)</label>
                    <Input
                      type="url"
                      placeholder="https://..."
                      value={restaurantData.bookingUrl}
                      onChange={e => setRestaurantData(p => ({ ...p, bookingUrl: e.target.value }))}
                    />
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium mb-2 block">Service options</label>
                  <div className="flex flex-wrap gap-3">
                    {([
                      { key: "dineInAvailable", label: "Dine-in" },
                      { key: "takeawayAvailable", label: "Takeaway" },
                      { key: "deliveryAvailable", label: "Delivery" },
                    ] as const).map(({ key, label }) => (
                      <label key={key} className="flex items-center gap-2 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={restaurantData[key]}
                          onChange={e => setRestaurantData(p => ({ ...p, [key]: e.target.checked }))}
                          className="rounded border-input"
                        />
                        <span className="text-sm font-medium">{label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          <Card className="mb-5 shadow-sm">
            <CardHeader className="pb-4">
              <CardTitle className="text-base flex items-center gap-2"><FileText className="w-4 h-4 text-primary" /> Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {isDeals && (
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Condition</label>
                  <Select value={formData.condition} onValueChange={set("condition")}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select condition (optional)" />
                    </SelectTrigger>
                    <SelectContent>
                      {CONDITIONS.map(c => <SelectItem key={c.id} value={c.id}>{c.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">Is this item new, used, refurbished, or a repair service?</p>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-sm font-medium">Title <span className="text-destructive">*</span></label>
                <Input
                  placeholder={isDeals ? "e.g. Used iPhone 13 – Cape Town" : isService ? "e.g. Reliable Plumber in Sandton" : "e.g. Looking for flatmates in Cape Town"}
                  value={formData.title}
                  onChange={e => set("title")(e.target.value)}
                  className={errors.title ? "border-destructive" : ""}
                />
                <FieldError msg={errors.title} />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Description <span className="text-destructive">*</span></label>
                <Textarea
                  placeholder={isDeals ? "Describe your item or shop — include brand, specs, warranty, and any other relevant details." : "Describe what you offer in detail — include your experience, service area, and what makes you stand out."}
                  rows={5}
                  value={formData.description}
                  onChange={e => set("description")(e.target.value)}
                  className={errors.description ? "border-destructive" : ""}
                />
                <div className="flex justify-between">
                  <FieldError msg={errors.description} />
                  <span className="text-[10px] text-muted-foreground ml-auto">{formData.description.length} chars</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Location */}
          <Card className="mb-5 shadow-sm">
            <CardHeader className="pb-4">
              <CardTitle className="text-base flex items-center gap-2"><MapPin className="w-4 h-4 text-primary" /> Location</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Province <span className="text-destructive">*</span></label>
                  <Select value={formData.province} onValueChange={set("province")}>
                    <SelectTrigger className={errors.province ? "border-destructive" : ""}>
                      <SelectValue placeholder="Select" />
                    </SelectTrigger>
                    <SelectContent>
                      {PROVINCES.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <FieldError msg={errors.province} />
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">City <span className="text-destructive">*</span></label>
                  <Input
                    placeholder="e.g. Johannesburg"
                    value={formData.city}
                    onChange={e => set("city")(e.target.value)}
                    className={errors.city ? "border-destructive" : ""}
                  />
                  <FieldError msg={errors.city} />
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Suburb <span className="text-destructive">*</span></label>
                  <Input
                    placeholder="e.g. Sandton"
                    value={formData.suburb}
                    onChange={e => set("suburb")(e.target.value)}
                    className={errors.suburb ? "border-destructive" : ""}
                  />
                  <FieldError msg={errors.suburb} />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Pricing — hidden for Personal (FREE), Jobs (CONTACT), Events and Activities (derived from freeOrPaid) */}
          {(isPersonal || isJobs || isEvents || isActivities) && (
            <input type="hidden" value={isPersonal ? "FREE" : isJobs ? "CONTACT" : isEvents ? (eventData.freeOrPaid === "Free" ? "FREE" : "FIXED") : (activityData.freeOrPaid === "Free" ? "FREE" : "FIXED")} />
          )}
          <Card className={`mb-5 shadow-sm ${(isPersonal || isJobs || isEvents || isActivities) ? "hidden" : ""}`}>
            <CardHeader className="pb-4">
              <CardTitle className="text-base flex items-center gap-2"><DollarSign className="w-4 h-4 text-primary" /> Pricing</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Pricing model <span className="text-destructive">*</span></label>
                  <Select value={formData.priceType} onValueChange={set("priceType")}>
                    <SelectTrigger className={errors.priceType ? "border-destructive" : ""}>
                      <SelectValue placeholder="How do you charge?" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="FIXED">Fixed Price</SelectItem>
                      <SelectItem value="FROM">Starting From</SelectItem>
                      <SelectItem value="QUOTE">Ask for Quote</SelectItem>
                      <SelectItem value="FREE">Free</SelectItem>
                      <SelectItem value="CONTACT">Contact Me</SelectItem>
                    </SelectContent>
                  </Select>
                  <FieldError msg={errors.priceType} />
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-muted-foreground">Amount (ZAR)</label>
                  <Input
                    type="number"
                    min="0"
                    placeholder="e.g. 500"
                    disabled={["FREE", "CONTACT", "QUOTE"].includes(formData.priceType)}
                    value={formData.priceAmount}
                    onChange={e => set("priceAmount")(e.target.value)}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* WhatsApp */}
          <Card className="mb-8 shadow-sm border-[#25D366]/30">
            <CardHeader className="pb-4">
              <CardTitle className="text-base flex items-center gap-2">
                <Phone className="w-4 h-4 text-[#25D366]" /> WhatsApp Contact
              </CardTitle>
              <CardDescription>Customers will reach you via WhatsApp — no sign-up required for them.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-1.5">
                <label className="text-sm font-medium">WhatsApp number <span className="text-destructive">*</span></label>
                <Input
                  placeholder="e.g. 082 123 4567"
                  value={formData.whatsappNumber}
                  onChange={e => set("whatsappNumber")(e.target.value)}
                  className={errors.whatsappNumber ? "border-destructive" : ""}
                />
                <FieldError msg={errors.whatsappNumber} />
              </div>
            </CardContent>
          </Card>

          {/* Category mismatch warning */}
          {categoryWarning && !confirmOverride && (
            <div className="mb-5 rounded-xl border border-amber-300 bg-amber-50 p-4">
              <div className="flex items-start gap-3">
                <TriangleAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-amber-800 text-sm mb-1">Wrong category?</p>
                  <p className="text-sm text-amber-700 mb-2">{categoryWarning.suggestionMessage}</p>
                  <p className="text-xs text-amber-600 mb-3">
                    Matched keywords: {categoryWarning.matchedKeywords.slice(0, 5).join(", ")}
                    {" "}
                    <span className={`font-semibold ${categoryWarning.confidence === "high" ? "text-red-600" : categoryWarning.confidence === "medium" ? "text-amber-700" : "text-amber-600"}`}>
                      ({categoryWarning.confidence} confidence)
                    </span>
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      className="h-8 bg-amber-600 hover:bg-amber-700 text-white gap-1.5"
                      onClick={() => {
                        setFormData(prev => ({ ...prev, vertical: categoryWarning.predictedVertical, categoryId: "" }));
                        setCategoryWarning(null);
                      }}
                    >
                      <ArrowRight className="w-3.5 h-3.5" />
                      Move to {VERTICAL_LABELS[categoryWarning.predictedVertical]}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-8 border-amber-400 text-amber-800 hover:bg-amber-100"
                      onClick={() => { setConfirmOverride(true); setCategoryWarning(null); }}
                    >
                      Keep current category
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {confirmOverride && (
            <div className="mb-5 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 flex items-center gap-3">
              <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
              <p className="text-sm text-blue-700 flex-1">Your category choice is confirmed. This listing will be flagged for admin review.</p>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 text-xs text-blue-700 hover:bg-blue-100 shrink-0"
                onClick={() => setConfirmOverride(false)}
              >
                Undo
              </Button>
            </div>
          )}

          {/* Submit bar */}
          <div className="flex justify-end gap-3 sticky bottom-4 bg-background/90 backdrop-blur-sm p-4 border rounded-xl shadow-lg">
            <Button type="button" variant="outline" onClick={() => window.history.back()}>Cancel</Button>
            <Button type="submit" size="lg" disabled={createListing.isPending} className="min-w-[160px]">
              {buttonLabel}
            </Button>
          </div>
        </form>
      </div>
    </Layout>
  );
}
