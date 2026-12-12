import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/context/auth";
import { LocationProvider } from "@/context/location";
import { LocationPrompt } from "@/components/location-prompt";
import NotFound from "@/pages/not-found";
import Home from "@/pages/home";
import Browse from "@/pages/browse";
import Shops from "@/pages/shops";
import ListingDetail from "@/pages/listing-detail";
import AdminDashboard from "@/pages/admin";
import AdminSettings from "@/pages/admin-settings";
import ProviderProfile from "@/pages/provider";
import CreateListing from "@/pages/list";
import Dashboard from "@/pages/dashboard";
import Restaurants from "@/pages/restaurants";
import Property from "@/pages/property";
import Personal from "@/pages/personal";
import Jobs from "@/pages/jobs";
import Events from "@/pages/events";
import Activities from "@/pages/activities";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/browse" component={Browse} />
      <Route path="/shops" component={Shops} />
      <Route path="/restaurants" component={Restaurants} />
      <Route path="/property" component={Property} />
      <Route path="/personal" component={Personal} />
      <Route path="/jobs" component={Jobs} />
      <Route path="/events" component={Events} />
      <Route path="/activities" component={Activities} />
      <Route path="/listing/:id" component={ListingDetail} />
      <Route path="/provider/:id" component={ProviderProfile} />
      <Route path="/list" component={CreateListing} />
      <Route path="/dashboard" component={Dashboard} />
      <Route path="/admin" component={AdminDashboard} />
      <Route path="/admin/settings" component={AdminSettings} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <LocationProvider>
          <AuthProvider>
            <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
              <Router />
            </WouterRouter>
            <LocationPrompt />
            <Toaster />
          </AuthProvider>
        </LocationProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
