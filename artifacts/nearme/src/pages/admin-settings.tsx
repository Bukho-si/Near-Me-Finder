import { Layout } from "@/components/layout";
import { useAuth } from "@/context/auth";
import { AuthModal } from "@/components/auth-modal";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import {
  useGetAdminSettings,
  useUpsertAdminSettings,
  useGetAdminVerticals,
  useUpdateAdminVertical,
  useGetAdminCategories,
  useCreateAdminCategory,
  useUpdateAdminCategory,
  useGetAdminLocations,
  useCreateAdminLocation,
  useUpdateAdminLocation,
  getGetAdminSettingsQueryKey,
  getGetAdminVerticalsQueryKey,
  getGetAdminCategoriesQueryKey,
  getGetAdminLocationsQueryKey,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Lock, ShieldX, Settings, Layers, Tag, MapPin, ShieldCheck, Home, Save,
  Plus, Pencil, Check, X, ChevronDown, ChevronUp, Eye, EyeOff,
} from "lucide-react";
import { CategoryIcon } from "@/components/category-icon";

// ─── Types (local, matching API) ─────────────────────────────
type PlatformSetting = { id: number; key: string; value: string | null; type: string; updatedAt: string };
type VerticalConfig = { id: number; key: string; label: string; slug: string; status: string; sortOrder: number; showOnHome: boolean; showOnBrowse: boolean; createdAt: string; updatedAt: string };
type AdminCategory = { id: number; name: string; slug: string; vertical: string; icon: string; isActive: boolean; sortOrder: number; listingCount?: number; createdAt: string };
type Location = { id: number; province: string; city: string; suburb: string | null; isActive: boolean; sortOrder: number; createdAt: string; updatedAt: string };

// ─── Helper ───────────────────────────────────────────────────
function sv(settings: PlatformSetting[] | undefined, key: string): string {
  return settings?.find(s => s.key === key)?.value ?? "";
}
function bv(settings: PlatformSetting[] | undefined, key: string): boolean {
  return settings?.find(s => s.key === key)?.value === "true";
}

// ─── Sub-components ───────────────────────────────────────────

function PlatformTab({ settings, onSave }: { settings: PlatformSetting[] | undefined; onSave: (rows: { key: string; value: string; type: string }[]) => void }) {
  const [form, setForm] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  function field(key: string) {
    return key in form ? form[key] : sv(settings, key);
  }
  function bfield(key: string): boolean {
    const raw = key in form ? form[key] : (settings?.find(s => s.key === key)?.value ?? "false");
    return raw === "true";
  }
  function set(key: string, val: string) { setForm(f => ({ ...f, [key]: val })); }
  function setB(key: string, val: boolean) { set(key, val ? "true" : "false"); }

  async function handleSave() {
    setSaving(true);
    const rows = Object.entries(form).map(([key, value]) => ({
      key, value, type: settings?.find(s => s.key === key)?.type ?? "string",
    }));
    if (rows.length === 0) { setSaving(false); return; }
    await onSave(rows);
    setSaving(false);
  }

  if (!settings) return <div className="space-y-3">{[...Array(6)].map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}</div>;

  return (
    <div className="space-y-8">
      <Card>
        <CardHeader><CardTitle className="text-base">General</CardTitle></CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="space-y-1.5">
            <Label>Platform name</Label>
            <Input value={field("platform_name")} onChange={e => set("platform_name", e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Support email</Label>
            <Input type="email" value={field("support_email")} onChange={e => set("support_email", e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Support WhatsApp</Label>
            <Input value={field("support_whatsapp")} onChange={e => set("support_whatsapp", e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Default country</Label>
            <Input value={field("default_country")} onChange={e => set("default_country", e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Default currency</Label>
            <Input value={field("default_currency")} onChange={e => set("default_currency", e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Default active vertical</Label>
            <Select value={field("default_vertical")} onValueChange={v => set("default_vertical", v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {["SERVICES", "SHOPS_DEALS", "RESTAURANTS", "PROPERTY", "PERSONAL", "JOBS", "EVENTS"].map(v => (
                  <SelectItem key={v} value={v}>{v}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="sm:col-span-2 flex items-center justify-between rounded-lg border px-4 py-3 bg-amber-50/40">
            <div>
              <div className="font-medium text-sm">Maintenance mode</div>
              <div className="text-xs text-muted-foreground">Displays an "under maintenance" banner to all users</div>
            </div>
            <Switch checked={bfield("maintenance_mode")} onCheckedChange={v => setB("maintenance_mode", v)} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Hero section</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label>Hero headline</Label>
            <Input value={field("hero_headline")} onChange={e => set("hero_headline", e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Hero subtext</Label>
            <Input value={field("hero_subtext")} onChange={e => set("hero_subtext", e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Popular chips (comma-separated)</Label>
            <Input value={field("popular_chips")} onChange={e => set("popular_chips", e.target.value)} placeholder="Cleaning,Plumbing,Electrical" />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Homepage sections</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {[
            { key: "show_popular_services", label: "Show Popular services near you" },
            { key: "show_recently_listed", label: "Show Recently listed" },
            { key: "show_trusted_providers", label: "Show Trusted providers" },
            { key: "show_deals_section", label: "Show Deals around you" },
          ].map(({ key, label }) => (
            <div key={key} className="flex items-center justify-between rounded-lg border px-4 py-3">
              <span className="text-sm font-medium">{label}</span>
              <Switch checked={bfield(key)} onCheckedChange={v => setB(key, v)} />
            </div>
          ))}
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button onClick={handleSave} disabled={saving} className="gap-2">
          <Save className="w-4 h-4" />
          {saving ? "Saving…" : "Save platform settings"}
        </Button>
      </div>
    </div>
  );
}

function ListingRulesTab({ settings, onSave }: { settings: PlatformSetting[] | undefined; onSave: (rows: { key: string; value: string; type: string }[]) => void }) {
  const [form, setForm] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  function field(key: string) { return key in form ? form[key] : sv(settings, key); }
  function bfield(key: string): boolean {
    const raw = key in form ? form[key] : (settings?.find(s => s.key === key)?.value ?? "false");
    return raw === "true";
  }
  function set(key: string, val: string) { setForm(f => ({ ...f, [key]: val })); }
  function setB(key: string, val: boolean) { set(key, val ? "true" : "false"); }

  async function handleSave() {
    setSaving(true);
    const rows = Object.entries(form).map(([key, value]) => ({
      key, value, type: settings?.find(s => s.key === key)?.type ?? "string",
    }));
    if (rows.length > 0) await onSave(rows);
    setSaving(false);
  }

  if (!settings) return <div className="space-y-3">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}</div>;

  const approvalRules = [
    {
      key: "listings_require_approval",
      label: "New listings require approval",
      description: "Master switch — when off, all new listings are published immediately.",
    },
    {
      key: "verified_providers_auto_approve",
      label: "Verified providers auto-approve",
      description: "Listings from providers with a verified badge go live without review.",
    },
    {
      key: "first_listing_requires_approval",
      label: "First listing requires approval",
      description: "A brand-new provider's very first listing must be reviewed before going live.",
    },
    {
      key: "auto_approve_after_first",
      label: "Auto-approve after first approved listing",
      description: "Once a provider has one approved listing, all future listings go live immediately.",
    },
  ];

  const boolRules = [
    { key: "admin_auto_approve", label: "Admin listings auto-approve" },
    { key: "allow_whatsapp", label: "Allow WhatsApp contact" },
    { key: "require_location", label: "Require location fields" },
    { key: "require_category", label: "Require category" },
    { key: "allow_promoted_badge", label: "Allow promoted badge" },
  ];

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Approval rules</CardTitle>
          <CardDescription>Control when new listings go live. These settings work together — the most permissive matching rule wins.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {approvalRules.map(({ key, label, description }) => (
            <div key={key} className="flex items-center justify-between rounded-lg border px-4 py-3 gap-4">
              <div>
                <div className="text-sm font-medium">{label}</div>
                <div className="text-xs text-muted-foreground mt-0.5">{description}</div>
              </div>
              <Switch checked={bfield(key)} onCheckedChange={v => setB(key, v)} />
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Other listing rules</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {boolRules.map(({ key, label }) => (
            <div key={key} className="flex items-center justify-between rounded-lg border px-4 py-3">
              <span className="text-sm font-medium">{label}</span>
              <Switch checked={bfield(key)} onCheckedChange={v => setB(key, v)} />
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Limits</CardTitle></CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="space-y-1.5">
            <Label>Min description length</Label>
            <Input type="number" value={field("description_min_length")} onChange={e => set("description_min_length", e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Max images per listing</Label>
            <Input type="number" value={field("max_images")} onChange={e => set("max_images", e.target.value)} />
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button onClick={handleSave} disabled={saving} className="gap-2">
          <Save className="w-4 h-4" />
          {saving ? "Saving…" : "Save listing rules"}
        </Button>
      </div>
    </div>
  );
}

function TrustTab({ settings, onSave }: { settings: PlatformSetting[] | undefined; onSave: (rows: { key: string; value: string; type: string }[]) => void }) {
  const [form, setForm] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  function field(key: string) { return key in form ? form[key] : sv(settings, key); }
  function bfield(key: string): boolean {
    const raw = key in form ? form[key] : (settings?.find(s => s.key === key)?.value ?? "false");
    return raw === "true";
  }
  function set(key: string, val: string) { setForm(f => ({ ...f, [key]: val })); }
  function setB(key: string, val: boolean) { set(key, val ? "true" : "false"); }

  async function handleSave() {
    setSaving(true);
    const rows = Object.entries(form).map(([key, value]) => ({
      key, value, type: settings?.find(s => s.key === key)?.type ?? "string",
    }));
    if (rows.length > 0) await onSave(rows);
    setSaving(false);
  }

  if (!settings) return <div className="space-y-3">{[...Array(3)].map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}</div>;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader><CardTitle className="text-base">Trust & Safety</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {[
            { key: "enable_reports", label: "Enable listing reports" },
            { key: "enable_reviews", label: "Enable reviews" },
            { key: "enable_verified_badges", label: "Enable verified badges" },
            { key: "auto_hide_reported", label: "Auto-hide reported listings" },
          ].map(({ key, label }) => (
            <div key={key} className="flex items-center justify-between rounded-lg border px-4 py-3">
              <span className="text-sm font-medium">{label}</span>
              <Switch checked={bfield(key)} onCheckedChange={v => setB(key, v)} />
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Thresholds</CardTitle></CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="space-y-1.5">
            <Label>Minimum rating display threshold</Label>
            <Input type="number" step="0.5" min="1" max="5" value={field("min_rating_display")} onChange={e => set("min_rating_display", e.target.value)} />
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button onClick={handleSave} disabled={saving} className="gap-2">
          <Save className="w-4 h-4" />
          {saving ? "Saving…" : "Save trust settings"}
        </Button>
      </div>
    </div>
  );
}

const STATUS_OPTIONS = [
  { value: "ACTIVE", label: "Active", color: "bg-green-100 text-green-700" },
  { value: "COMING_SOON", label: "Coming Soon", color: "bg-amber-100 text-amber-700" },
  { value: "HIDDEN", label: "Hidden", color: "bg-gray-100 text-gray-500" },
];

function VerticalsTab() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: verticals, isLoading } = useGetAdminVerticals();
  const updateVertical = useUpdateAdminVertical();
  const [editId, setEditId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState<Partial<VerticalConfig>>({});

  function startEdit(v: VerticalConfig) {
    setEditId(v.id);
    setEditForm({ label: v.label, status: v.status, sortOrder: v.sortOrder, showOnHome: v.showOnHome, showOnBrowse: v.showOnBrowse });
  }

  function cancelEdit() { setEditId(null); setEditForm({}); }

  function saveEdit(id: number) {
    updateVertical.mutate({ id, data: editForm as any }, {
      onSuccess: () => {
        toast({ title: "Vertical updated" });
        queryClient.invalidateQueries({ queryKey: getGetAdminVerticalsQueryKey() });
        cancelEdit();
      },
      onError: () => toast({ title: "Error", description: "Failed to update vertical", variant: "destructive" }),
    });
  }

  if (isLoading) return <div className="space-y-3">{[...Array(6)].map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}</div>;

  return (
    <div className="space-y-3">
      {(verticals as VerticalConfig[] | undefined)?.map(v => {
        const isEditing = editId === v.id;
        const statusOpt = STATUS_OPTIONS.find(s => s.value === (isEditing ? editForm.status : v.status));

        return (
          <Card key={v.id} className={isEditing ? "ring-2 ring-primary/30" : ""}>
            <CardContent className="py-4">
              {isEditing ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                      <Label>Label</Label>
                      <Input value={editForm.label ?? ""} onChange={e => setEditForm(f => ({ ...f, label: e.target.value }))} />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Status</Label>
                      <Select value={editForm.status ?? "COMING_SOON"} onValueChange={v => setEditForm(f => ({ ...f, status: v }))}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {STATUS_OPTIONS.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label>Sort order</Label>
                      <Input type="number" value={editForm.sortOrder ?? 0} onChange={e => setEditForm(f => ({ ...f, sortOrder: Number(e.target.value) }))} />
                    </div>
                  </div>
                  <div className="flex items-center gap-6">
                    <div className="flex items-center gap-2">
                      <Switch checked={editForm.showOnHome ?? true} onCheckedChange={val => setEditForm(f => ({ ...f, showOnHome: val }))} id={`home-${v.id}`} />
                      <Label htmlFor={`home-${v.id}`} className="text-sm cursor-pointer">Show on homepage</Label>
                    </div>
                    <div className="flex items-center gap-2">
                      <Switch checked={editForm.showOnBrowse ?? true} onCheckedChange={val => setEditForm(f => ({ ...f, showOnBrowse: val }))} id={`browse-${v.id}`} />
                      <Label htmlFor={`browse-${v.id}`} className="text-sm cursor-pointer">Show on browse</Label>
                    </div>
                  </div>
                  <div className="flex gap-2 justify-end">
                    <Button variant="outline" size="sm" onClick={cancelEdit}><X className="w-3.5 h-3.5 mr-1" />Cancel</Button>
                    <Button size="sm" onClick={() => saveEdit(v.id)} disabled={updateVertical.isPending}><Check className="w-3.5 h-3.5 mr-1" />Save</Button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium">{v.label}</span>
                      <span className="text-xs text-muted-foreground">/{v.slug}</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusOpt?.color}`}>{statusOpt?.label}</span>
                    </div>
                    <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                      <span>Order: {v.sortOrder}</span>
                      <span className={v.showOnHome ? "text-green-600" : "line-through"}>Homepage</span>
                      <span className={v.showOnBrowse ? "text-green-600" : "line-through"}>Browse</span>
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => startEdit(v)}>
                    <Pencil className="w-3.5 h-3.5" />
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

const VERTICALS = ["SERVICES", "SHOPS_DEALS", "RESTAURANTS", "PROPERTY", "PERSONAL", "JOBS", "EVENTS"];

function CategoriesTab() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [filterVertical, setFilterVertical] = useState("ALL");
  const [editId, setEditId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState<Partial<AdminCategory>>({});
  const [showAdd, setShowAdd] = useState(false);
  const [addForm, setAddForm] = useState({ name: "", slug: "", vertical: "SERVICES", icon: "briefcase", isActive: true, sortOrder: 0 });

  const params = filterVertical !== "ALL" ? { vertical: filterVertical } : undefined;
  const { data: cats, isLoading } = useGetAdminCategories(params as any);
  const updateCat = useUpdateAdminCategory();
  const createCat = useCreateAdminCategory();

  function startEdit(c: AdminCategory) { setEditId(c.id); setEditForm({ name: c.name, slug: c.slug, icon: c.icon, isActive: c.isActive, sortOrder: c.sortOrder, vertical: c.vertical }); }
  function cancelEdit() { setEditId(null); setEditForm({}); }

  function saveEdit(id: number) {
    updateCat.mutate({ id, data: editForm as any }, {
      onSuccess: () => {
        toast({ title: "Category updated" });
        queryClient.invalidateQueries({ queryKey: getGetAdminCategoriesQueryKey() });
        cancelEdit();
      },
      onError: () => toast({ title: "Error", description: "Failed to update", variant: "destructive" }),
    });
  }

  function handleAdd() {
    if (!addForm.name || !addForm.slug || !addForm.icon) {
      toast({ title: "Name, slug, icon are required", variant: "destructive" });
      return;
    }
    createCat.mutate({ data: addForm as any }, {
      onSuccess: () => {
        toast({ title: "Category created" });
        queryClient.invalidateQueries({ queryKey: getGetAdminCategoriesQueryKey() });
        setShowAdd(false);
        setAddForm({ name: "", slug: "", vertical: "SERVICES", icon: "briefcase", isActive: true, sortOrder: 0 });
      },
      onError: () => toast({ title: "Error", description: "Failed to create", variant: "destructive" }),
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Select value={filterVertical} onValueChange={setFilterVertical}>
          <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All verticals</SelectItem>
            {VERTICALS.map(v => <SelectItem key={v} value={v}>{v}</SelectItem>)}
          </SelectContent>
        </Select>
        <Button size="sm" variant="outline" onClick={() => setShowAdd(s => !s)} className="ml-auto gap-1.5">
          <Plus className="w-3.5 h-3.5" /> Add category
        </Button>
      </div>

      {showAdd && (
        <Card className="ring-2 ring-primary/30">
          <CardHeader><CardTitle className="text-sm">New category</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <Label>Name</Label>
                <Input value={addForm.name} onChange={e => setAddForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Slug</Label>
                <Input value={addForm.slug} onChange={e => setAddForm(f => ({ ...f, slug: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Icon name</Label>
                <Input value={addForm.icon} onChange={e => setAddForm(f => ({ ...f, icon: e.target.value }))} placeholder="e.g. wrench" />
              </div>
              <div className="space-y-1.5">
                <Label>Vertical</Label>
                <Select value={addForm.vertical} onValueChange={v => setAddForm(f => ({ ...f, vertical: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{VERTICALS.map(v => <SelectItem key={v} value={v}>{v}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Sort order</Label>
                <Input type="number" value={addForm.sortOrder} onChange={e => setAddForm(f => ({ ...f, sortOrder: Number(e.target.value) }))} />
              </div>
              <div className="flex items-end pb-0.5">
                <div className="flex items-center gap-2">
                  <Switch checked={addForm.isActive} onCheckedChange={v => setAddForm(f => ({ ...f, isActive: v }))} />
                  <Label className="text-sm">Active</Label>
                </div>
              </div>
            </div>
            <div className="flex gap-2 justify-end">
              <Button variant="outline" size="sm" onClick={() => setShowAdd(false)}>Cancel</Button>
              <Button size="sm" onClick={handleAdd} disabled={createCat.isPending}>Create</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {isLoading ? (
        <div className="space-y-2">{[...Array(8)].map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
      ) : (
        <div className="space-y-2">
          {(cats as AdminCategory[] | undefined)?.map(c => {
            const isEditing = editId === c.id;
            return (
              <Card key={c.id} className={isEditing ? "ring-2 ring-primary/30" : ""}>
                <CardContent className="py-3">
                  {isEditing ? (
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <div className="space-y-1">
                          <Label className="text-xs">Name</Label>
                          <Input className="h-8 text-sm" value={editForm.name ?? ""} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Slug</Label>
                          <Input className="h-8 text-sm" value={editForm.slug ?? ""} onChange={e => setEditForm(f => ({ ...f, slug: e.target.value }))} />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Icon</Label>
                          <Input className="h-8 text-sm" value={editForm.icon ?? ""} onChange={e => setEditForm(f => ({ ...f, icon: e.target.value }))} />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Sort order</Label>
                          <Input className="h-8 text-sm" type="number" value={editForm.sortOrder ?? 0} onChange={e => setEditForm(f => ({ ...f, sortOrder: Number(e.target.value) }))} />
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="space-y-1 flex-1">
                          <Label className="text-xs">Vertical</Label>
                          <Select value={editForm.vertical ?? "SERVICES"} onValueChange={v => setEditForm(f => ({ ...f, vertical: v }))}>
                            <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                            <SelectContent>{VERTICALS.map(v => <SelectItem key={v} value={v}>{v}</SelectItem>)}</SelectContent>
                          </Select>
                        </div>
                        <div className="flex items-center gap-2 pt-4">
                          <Switch checked={editForm.isActive ?? true} onCheckedChange={v => setEditForm(f => ({ ...f, isActive: v }))} />
                          <Label className="text-sm">Active</Label>
                        </div>
                      </div>
                      <div className="flex gap-2 justify-end">
                        <Button variant="outline" size="sm" onClick={cancelEdit}><X className="w-3 h-3 mr-1" />Cancel</Button>
                        <Button size="sm" onClick={() => saveEdit(c.id)} disabled={updateCat.isPending}><Check className="w-3 h-3 mr-1" />Save</Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                        <CategoryIcon name={c.icon} className="w-4 h-4 text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium text-sm">{c.name}</span>
                          <span className="text-xs text-muted-foreground">/{c.slug}</span>
                          <Badge variant="outline" className="text-xs">{c.vertical}</Badge>
                          {!c.isActive && <Badge variant="secondary" className="text-xs text-muted-foreground">Disabled</Badge>}
                        </div>
                        <div className="text-xs text-muted-foreground mt-0.5">
                          {c.listingCount ?? 0} active listings · order {c.sortOrder}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          variant="ghost" size="icon" className="h-7 w-7"
                          title={c.isActive ? "Disable" : "Enable"}
                          onClick={() => updateCat.mutate({ id: c.id, data: { isActive: !c.isActive } as any }, {
                            onSuccess: () => { toast({ title: c.isActive ? "Category disabled" : "Category enabled" }); queryClient.invalidateQueries({ queryKey: getGetAdminCategoriesQueryKey() }); },
                          })}
                        >
                          {c.isActive ? <Eye className="w-3.5 h-3.5 text-green-600" /> : <EyeOff className="w-3.5 h-3.5 text-muted-foreground" />}
                        </Button>
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => startEdit(c)}>
                          <Pencil className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

function LocationsTab() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [filterProvince, setFilterProvince] = useState("ALL");
  const [editId, setEditId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState<Partial<Location>>({});
  const [showAdd, setShowAdd] = useState(false);
  const [addForm, setAddForm] = useState({ province: "", city: "", suburb: "", isActive: true, sortOrder: 0 });

  const params = filterProvince !== "ALL" ? { province: filterProvince } : undefined;
  const { data: locs, isLoading } = useGetAdminLocations(params as any);
  const updateLoc = useUpdateAdminLocation();
  const createLoc = useCreateAdminLocation();

  const locArray = (locs as Location[] | undefined) ?? [];
  const provinces = Array.from(new Set(locArray.map(l => l.province))).sort();

  function startEdit(l: Location) { setEditId(l.id); setEditForm({ province: l.province, city: l.city, suburb: l.suburb ?? "", isActive: l.isActive, sortOrder: l.sortOrder }); }
  function cancelEdit() { setEditId(null); setEditForm({}); }

  function saveEdit(id: number) {
    const data = { ...editForm, suburb: editForm.suburb || null };
    updateLoc.mutate({ id, data: data as any }, {
      onSuccess: () => {
        toast({ title: "Location updated" });
        queryClient.invalidateQueries({ queryKey: getGetAdminLocationsQueryKey() });
        cancelEdit();
      },
      onError: () => toast({ title: "Error", description: "Failed to update", variant: "destructive" }),
    });
  }

  function handleAdd() {
    if (!addForm.province || !addForm.city) {
      toast({ title: "Province and city are required", variant: "destructive" });
      return;
    }
    createLoc.mutate({ data: { ...addForm, suburb: addForm.suburb || null } as any }, {
      onSuccess: () => {
        toast({ title: "Location added" });
        queryClient.invalidateQueries({ queryKey: getGetAdminLocationsQueryKey() });
        setShowAdd(false);
        setAddForm({ province: "", city: "", suburb: "", isActive: true, sortOrder: 0 });
      },
      onError: () => toast({ title: "Error", description: "Failed to add", variant: "destructive" }),
    });
  }

  const grouped = locArray.reduce<Record<string, Location[]>>((acc, l) => {
    if (filterProvince !== "ALL" && l.province !== filterProvince) return acc;
    if (!acc[l.province]) acc[l.province] = [];
    acc[l.province].push(l);
    return acc;
  }, {});

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Select value={filterProvince} onValueChange={setFilterProvince}>
          <SelectTrigger className="w-52"><SelectValue placeholder="All provinces" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All provinces</SelectItem>
            {provinces.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
          </SelectContent>
        </Select>
        <Button size="sm" variant="outline" onClick={() => setShowAdd(s => !s)} className="ml-auto gap-1.5">
          <Plus className="w-3.5 h-3.5" /> Add location
        </Button>
      </div>

      {showAdd && (
        <Card className="ring-2 ring-primary/30">
          <CardHeader><CardTitle className="text-sm">New location</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <Label>Province</Label>
                <Input value={addForm.province} onChange={e => setAddForm(f => ({ ...f, province: e.target.value }))} placeholder="e.g. Gauteng" />
              </div>
              <div className="space-y-1.5">
                <Label>City</Label>
                <Input value={addForm.city} onChange={e => setAddForm(f => ({ ...f, city: e.target.value }))} placeholder="e.g. Johannesburg" />
              </div>
              <div className="space-y-1.5">
                <Label>Suburb (optional)</Label>
                <Input value={addForm.suburb} onChange={e => setAddForm(f => ({ ...f, suburb: e.target.value }))} placeholder="e.g. Sandton" />
              </div>
              <div className="space-y-1.5">
                <Label>Sort order</Label>
                <Input type="number" value={addForm.sortOrder} onChange={e => setAddForm(f => ({ ...f, sortOrder: Number(e.target.value) }))} />
              </div>
              <div className="flex items-end pb-0.5">
                <div className="flex items-center gap-2">
                  <Switch checked={addForm.isActive} onCheckedChange={v => setAddForm(f => ({ ...f, isActive: v }))} />
                  <Label className="text-sm">Active</Label>
                </div>
              </div>
            </div>
            <div className="flex gap-2 justify-end">
              <Button variant="outline" size="sm" onClick={() => setShowAdd(false)}>Cancel</Button>
              <Button size="sm" onClick={handleAdd} disabled={createLoc.isPending}>Add location</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {isLoading ? (
        <div className="space-y-2">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-20 w-full" />)}</div>
      ) : (
        <div className="space-y-4">
          {Object.entries(grouped).map(([province, cities]) => (
            <Card key={province}>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">{province}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-1 pt-0">
                {cities.map(loc => {
                  const isEditing = editId === loc.id;
                  return (
                    <div key={loc.id} className={`rounded-lg border px-3 py-2 ${isEditing ? "ring-2 ring-primary/30" : ""}`}>
                      {isEditing ? (
                        <div className="space-y-3">
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                            <div className="space-y-1">
                              <Label className="text-xs">Province</Label>
                              <Input className="h-8 text-sm" value={editForm.province ?? ""} onChange={e => setEditForm(f => ({ ...f, province: e.target.value }))} />
                            </div>
                            <div className="space-y-1">
                              <Label className="text-xs">City</Label>
                              <Input className="h-8 text-sm" value={editForm.city ?? ""} onChange={e => setEditForm(f => ({ ...f, city: e.target.value }))} />
                            </div>
                            <div className="space-y-1">
                              <Label className="text-xs">Suburb</Label>
                              <Input className="h-8 text-sm" value={editForm.suburb ?? ""} onChange={e => setEditForm(f => ({ ...f, suburb: e.target.value }))} placeholder="optional" />
                            </div>
                            <div className="space-y-1">
                              <Label className="text-xs">Sort order</Label>
                              <Input className="h-8 text-sm" type="number" value={editForm.sortOrder ?? 0} onChange={e => setEditForm(f => ({ ...f, sortOrder: Number(e.target.value) }))} />
                            </div>
                          </div>
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Switch checked={editForm.isActive ?? true} onCheckedChange={v => setEditForm(f => ({ ...f, isActive: v }))} />
                              <Label className="text-sm">Active</Label>
                            </div>
                            <div className="flex gap-2">
                              <Button variant="outline" size="sm" onClick={cancelEdit}><X className="w-3 h-3 mr-1" />Cancel</Button>
                              <Button size="sm" onClick={() => saveEdit(loc.id)} disabled={updateLoc.isPending}><Check className="w-3 h-3 mr-1" />Save</Button>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center gap-3">
                          <MapPin className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                          <div className="flex-1 min-w-0">
                            <span className="text-sm font-medium">{loc.city}</span>
                            {loc.suburb && <span className="text-xs text-muted-foreground ml-1.5">({loc.suburb})</span>}
                            {!loc.isActive && <Badge variant="secondary" className="ml-2 text-xs">Inactive</Badge>}
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <Button
                              variant="ghost" size="icon" className="h-7 w-7"
                              onClick={() => updateLoc.mutate({ id: loc.id, data: { isActive: !loc.isActive } as any }, {
                                onSuccess: () => { toast({ title: loc.isActive ? "Location deactivated" : "Location activated" }); queryClient.invalidateQueries({ queryKey: getGetAdminLocationsQueryKey() }); },
                              })}
                            >
                              {loc.isActive ? <Eye className="w-3.5 h-3.5 text-green-600" /> : <EyeOff className="w-3.5 h-3.5 text-muted-foreground" />}
                            </Button>
                            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => startEdit(loc)}>
                              <Pencil className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────
export default function AdminSettings() {
  const { user, isLoading: authLoading } = useAuth();
  const [authOpen, setAuthOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: settings } = useGetAdminSettings({ query: { enabled: user?.role === "ADMIN" } as any });
  const upsertSettings = useUpsertAdminSettings();

  function handleSave(rows: { key: string; value: string; type: string }[]) {
    return new Promise<void>((resolve, reject) => {
      upsertSettings.mutate({ data: { settings: rows } }, {
        onSuccess: () => {
          toast({ title: "Settings saved" });
          queryClient.invalidateQueries({ queryKey: getGetAdminSettingsQueryKey() });
          resolve();
        },
        onError: () => {
          toast({ title: "Save failed", variant: "destructive" });
          reject();
        },
      });
    });
  }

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
          <p className="text-muted-foreground mb-6">You must be signed in as an admin to access settings.</p>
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
          <p className="text-muted-foreground mb-6">This area is reserved for administrators.</p>
          <Link href="/"><Button variant="outline">Go to home</Button></Link>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="mb-6 flex items-center gap-3">
          <Link href="/admin">
            <Button variant="ghost" size="sm" className="gap-1.5 text-muted-foreground">
              ← Admin dashboard
            </Button>
          </Link>
        </div>
        <div className="mb-8">
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <Settings className="w-7 h-7 text-primary" />
            Platform Settings
          </h1>
          <p className="text-muted-foreground mt-1">Manage platform configuration, verticals, categories, and locations.</p>
        </div>

        <Tabs defaultValue="platform" className="space-y-6">
          <TabsList className="flex flex-wrap h-auto gap-1 p-1">
            <TabsTrigger value="platform" className="gap-1.5"><Settings className="w-3.5 h-3.5" />Platform</TabsTrigger>
            <TabsTrigger value="verticals" className="gap-1.5"><Layers className="w-3.5 h-3.5" />Verticals</TabsTrigger>
            <TabsTrigger value="categories" className="gap-1.5"><Tag className="w-3.5 h-3.5" />Categories</TabsTrigger>
            <TabsTrigger value="locations" className="gap-1.5"><MapPin className="w-3.5 h-3.5" />Locations</TabsTrigger>
            <TabsTrigger value="listing-rules" className="gap-1.5"><Home className="w-3.5 h-3.5" />Listing Rules</TabsTrigger>
            <TabsTrigger value="trust" className="gap-1.5"><ShieldCheck className="w-3.5 h-3.5" />Trust & Safety</TabsTrigger>
          </TabsList>

          <TabsContent value="platform">
            <PlatformTab settings={settings as PlatformSetting[] | undefined} onSave={handleSave} />
          </TabsContent>
          <TabsContent value="verticals">
            <VerticalsTab />
          </TabsContent>
          <TabsContent value="categories">
            <CategoriesTab />
          </TabsContent>
          <TabsContent value="locations">
            <LocationsTab />
          </TabsContent>
          <TabsContent value="listing-rules">
            <ListingRulesTab settings={settings as PlatformSetting[] | undefined} onSave={handleSave} />
          </TabsContent>
          <TabsContent value="trust">
            <TrustTab settings={settings as PlatformSetting[] | undefined} onSave={handleSave} />
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}
