import { Link, useLocation } from "wouter";
import { useState } from "react";
import { Menu, X, ChevronDown, LogOut, LayoutDashboard, ShieldCheck, MapPin, PlusCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/auth";
import { AuthModal } from "@/components/auth-modal";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";

const roleBadge = (role: string) =>
  role === "ADMIN"
    ? "bg-purple-100 text-purple-700"
    : role === "PROVIDER"
    ? "bg-blue-100 text-blue-700"
    : "bg-muted text-muted-foreground";

export function Layout({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [authTab, setAuthTab] = useState<"login" | "signup">("login");
  const [location] = useLocation();
  const { user, logout } = useAuth();
  const { toast } = useToast();

  const openLogin = () => { setAuthTab("login"); setAuthOpen(true); };
  const openSignup = () => { setAuthTab("signup"); setAuthOpen(true); };
  const closeMobile = () => setMobileOpen(false);

  const handleLogout = async () => {
    closeMobile();
    await logout();
    toast({ title: "Signed out", description: "You have been signed out." });
  };

  const isProviderOrAdmin = user && (user.role === "PROVIDER" || user.role === "ADMIN");
  const isAdmin = user?.role === "ADMIN";

  const navLinkClass = (href: string) =>
    `transition-colors text-sm font-medium ${
      location === href ? "text-primary" : "text-muted-foreground hover:text-foreground"
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="border-b bg-card sticky top-0 z-50">
        <div className="container mx-auto px-4 h-14 flex items-center justify-between gap-4">

          {/* Logo */}
          <Link href="/" className="text-[1.05rem] font-bold text-primary flex items-center gap-1.5 shrink-0">
            <span className="bg-primary text-primary-foreground w-7 h-7 rounded-lg flex items-center justify-center shrink-0">
              <MapPin className="w-4 h-4" strokeWidth={2.5} />
            </span>
            NearMe
          </Link>

          {/* ── Desktop nav ── */}
          <nav className="hidden md:flex items-center gap-5 ml-2 flex-1">
            <Link href="/browse" className={navLinkClass("/browse")}>Browse</Link>
            <Link href="/shops" className={navLinkClass("/shops")}>Shops &amp; Deals</Link>
            <Link href="/restaurants" className={navLinkClass("/restaurants")}>Restaurants</Link>
            <Link href="/property" className={navLinkClass("/property")}>Property</Link>
            <Link href="/personal" className={navLinkClass("/personal")}>Personal</Link>
            <Link href="/jobs" className={navLinkClass("/jobs")}>Jobs</Link>
            <Link href="/events" className={navLinkClass("/events")}>Events</Link>
            <Link href="/activities" className={navLinkClass("/activities")}>Sports &amp; Activities</Link>

            {isProviderOrAdmin && (
              <Link href="/dashboard" className={navLinkClass("/dashboard")}>Dashboard</Link>
            )}
            {isAdmin && (
              <Link href="/admin" className={navLinkClass("/admin")}>Admin</Link>
            )}
          </nav>

          <div className="hidden md:flex items-center gap-2 shrink-0">
            {user ? (
              <>
                {isProviderOrAdmin && (
                  <Button asChild size="sm" className="gap-1.5">
                    <Link href="/list">
                      <PlusCircle className="w-3.5 h-3.5" />
                      List your service
                    </Link>
                  </Button>
                )}

                {/* User dropdown */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button className="flex items-center gap-1.5 text-sm font-medium text-foreground hover:text-primary transition-colors ml-1 focus:outline-none">
                      <span className="w-7 h-7 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold shrink-0">
                        {user.name.charAt(0).toUpperCase()}
                      </span>
                      <span className="max-w-[6rem] truncate">{user.name.split(" ")[0]}</span>
                      <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-52">
                    <div className="px-2 py-2">
                      <p className="text-sm font-medium truncate">{user.name}</p>
                      <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                      <span className={`inline-block mt-1.5 text-[10px] px-1.5 py-0.5 rounded font-semibold tracking-wide ${roleBadge(user.role)}`}>
                        {user.role}
                      </span>
                    </div>
                    <DropdownMenuSeparator />
                    {isProviderOrAdmin && (
                      <DropdownMenuItem asChild>
                        <Link href="/dashboard" className="flex items-center gap-2 cursor-pointer">
                          <LayoutDashboard className="w-4 h-4" /> Dashboard
                        </Link>
                      </DropdownMenuItem>
                    )}
                    {isAdmin && (
                      <DropdownMenuItem asChild>
                        <Link href="/admin" className="flex items-center gap-2 cursor-pointer">
                          <ShieldCheck className="w-4 h-4" /> Admin panel
                        </Link>
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={handleLogout} className="text-destructive focus:text-destructive cursor-pointer gap-2">
                      <LogOut className="w-4 h-4" /> Sign out
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </>
            ) : (
              <>
                <Button variant="ghost" size="sm" onClick={openLogin}>Sign in</Button>
                <Button size="sm" onClick={openSignup}>Sign up</Button>
              </>
            )}
          </div>

          {/* ── Mobile right side ── */}
          <div className="md:hidden flex items-center gap-2 shrink-0">
            {/* Show user avatar or sign-in button inline — no extra tap needed */}
            {user ? (
              <span className="w-7 h-7 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold">
                {user.name.charAt(0).toUpperCase()}
              </span>
            ) : (
              <button
                onClick={openLogin}
                className="text-sm font-medium text-primary hover:underline"
              >
                Sign in
              </button>
            )}

            <button
              className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              onClick={() => setMobileOpen(o => !o)}
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* ── Mobile menu panel ── */}
        {mobileOpen && (
          <div className="md:hidden border-t bg-card shadow-md">
            <div className="container mx-auto px-4 py-3 flex flex-col gap-0.5">

              {/* User info strip */}
              {user && (
                <div className="flex items-center gap-2.5 py-2.5 mb-1 border-b">
                  <span className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center text-sm font-bold shrink-0">
                    {user.name.charAt(0).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">{user.name}</p>
                    <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                  </div>
                  <span className={`ml-auto shrink-0 text-[10px] px-1.5 py-0.5 rounded font-semibold ${roleBadge(user.role)}`}>
                    {user.role}
                  </span>
                </div>
              )}

              {/* Nav links */}
              <MobileLink href="/browse" label="Browse" active={location === "/browse"} onClick={closeMobile} />
              <MobileLink href="/shops" label="Shops & Deals" active={location === "/shops"} onClick={closeMobile} />
              <MobileLink href="/restaurants" label="Restaurants" active={location === "/restaurants"} onClick={closeMobile} />
              <MobileLink href="/property" label="Property" active={location === "/property"} onClick={closeMobile} />
              <MobileLink href="/personal" label="Personal" active={location === "/personal"} onClick={closeMobile} />
              <MobileLink href="/jobs" label="Jobs" active={location === "/jobs"} onClick={closeMobile} />
              <MobileLink href="/events" label="Events" active={location === "/events"} onClick={closeMobile} />
              <MobileLink href="/activities" label="Sports & Activities" active={location === "/activities"} onClick={closeMobile} />

              {isProviderOrAdmin && (
                <MobileLink href="/dashboard" label="Dashboard" active={location === "/dashboard"} onClick={closeMobile} />
              )}
              {isAdmin && (
                <MobileLink href="/admin" label="Admin" active={location === "/admin"} onClick={closeMobile} />
              )}

              <div className="mt-2 pt-2 border-t flex flex-col gap-2">
                {user ? (
                  <>
                    {isProviderOrAdmin && (
                      <Button asChild className="w-full gap-1.5">
                        <Link href="/list" onClick={closeMobile}>
                          <PlusCircle className="w-4 h-4" /> List your service
                        </Link>
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      className="w-full gap-1.5 text-destructive border-destructive/30 hover:bg-destructive/5"
                      onClick={handleLogout}
                    >
                      <LogOut className="w-4 h-4" /> Sign out
                    </Button>
                  </>
                ) : (
                  <>
                    <Button variant="outline" className="w-full" onClick={() => { openLogin(); closeMobile(); }}>
                      Sign in
                    </Button>
                    <Button className="w-full" onClick={() => { openSignup(); closeMobile(); }}>
                      Sign up
                    </Button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        {children}
      </main>

      <footer className="border-t bg-muted/30 py-8">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          &copy; {new Date().getFullYear()} NearMe South Africa. Bringing neighbours together.
        </div>
      </footer>

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        defaultTab={authTab}
      />
    </div>
  );
}

function MobileLink({ href, label, active, onClick }: { href: string; label: string; active: boolean; onClick: () => void }) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className={`px-1 py-2.5 text-sm font-medium rounded-md transition-colors ${
        active ? "text-primary font-semibold" : "text-foreground hover:text-primary"
      }`}
    >
      {label}
    </Link>
  );
}
