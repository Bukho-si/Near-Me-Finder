import { useRef, useState } from "react";
import { Share2, Copy, Mail, Check, Facebook, Twitter, Linkedin, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useToast } from "@/hooks/use-toast";

// TODO: wire up to your analytics provider when available
// Events: SHARE_CLICK | COPY_LINK | WHATSAPP_SHARE | FACEBOOK_SHARE | X_SHARE | LINKEDIN_SHARE | EMAIL_SHARE
function trackShare(_event: string, _listingId: number) {
  // e.g. window.analytics?.track(_event, { listingId: _listingId });
}

interface ShareButtonProps {
  listingId: number;
  title: string;
  description?: string;
  variant?: "icon" | "labeled";
  isPending?: boolean;
}

export function ShareButton({ listingId, title, description, variant = "icon", isPending = false }: ShareButtonProps) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const skipNextOpen = useRef(false);
  const { toast } = useToast();

  const listingUrl = `${window.location.origin}/listing/${listingId}`;
  const shareText = description
    ? description.slice(0, 120).trimEnd() + (description.length > 120 ? "…" : "")
    : "Check this out on NearMe";

  const handleOpenChange = (next: boolean) => {
    if (next && skipNextOpen.current) return;
    setOpen(next);
  };

  const handleClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (typeof navigator !== "undefined" && typeof (navigator as any).share === "function") {
      skipNextOpen.current = true;
      try {
        await (navigator as any).share({ title, text: shareText, url: listingUrl });
        trackShare("SHARE_CLICK", listingId);
        skipNextOpen.current = false;
        return;
      } catch {
        skipNextOpen.current = false;
      }
    }
    setOpen(o => !o);
  };

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(listingUrl);
      setCopied(true);
      trackShare("COPY_LINK", listingId);
      toast({ title: "Link copied", description: "Listing link copied to clipboard." });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({ title: "Copy failed", description: "Please copy the URL from your browser.", variant: "destructive" });
    }
    setOpen(false);
  };

  const openLink = (url: string, trackEvent: string, e: React.MouseEvent) => {
    e.stopPropagation();
    trackShare(trackEvent, listingId);
    window.open(url, "_blank", "noopener,noreferrer");
    setOpen(false);
  };

  const eu = encodeURIComponent(listingUrl);
  const et = encodeURIComponent(title);
  const emailBody = encodeURIComponent(`${shareText}\n\n${listingUrl}`);

  const ITEMS = [
    {
      label: "Copy link",
      icon: copied
        ? <Check className="w-3.5 h-3.5 text-green-600 shrink-0" />
        : <Copy className="w-3.5 h-3.5 shrink-0" />,
      onClick: handleCopy,
      className: copied ? "text-green-600" : "",
    },
    {
      label: "WhatsApp",
      icon: <MessageCircle className="w-3.5 h-3.5 text-[#25D366] shrink-0" />,
      onClick: (e: React.MouseEvent) =>
        openLink(`https://wa.me/?text=${encodeURIComponent(`${title} ${listingUrl}`)}`, "WHATSAPP_SHARE", e),
    },
    {
      label: "Facebook",
      icon: <Facebook className="w-3.5 h-3.5 text-[#1877F2] shrink-0" />,
      onClick: (e: React.MouseEvent) =>
        openLink(`https://www.facebook.com/sharer/sharer.php?u=${eu}`, "FACEBOOK_SHARE", e),
    },
    {
      label: "X / Twitter",
      icon: <Twitter className="w-3.5 h-3.5 shrink-0" />,
      onClick: (e: React.MouseEvent) =>
        openLink(`https://twitter.com/intent/tweet?text=${et}&url=${eu}`, "X_SHARE", e),
    },
    {
      label: "LinkedIn",
      icon: <Linkedin className="w-3.5 h-3.5 text-[#0A66C2] shrink-0" />,
      onClick: (e: React.MouseEvent) =>
        openLink(`https://www.linkedin.com/sharing/share-offsite/?url=${eu}`, "LINKEDIN_SHARE", e),
    },
    {
      label: "Email",
      icon: <Mail className="w-3.5 h-3.5 text-muted-foreground shrink-0" />,
      onClick: (e: React.MouseEvent) =>
        openLink(`mailto:?subject=${et}&body=${emailBody}`, "EMAIL_SHARE", e),
    },
  ];

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        {variant === "labeled" ? (
          <Button variant="outline" size="sm" onClick={handleClick} className="gap-1.5">
            <Share2 className="w-4 h-4" />
            Share
          </Button>
        ) : (
          <button
            onClick={handleClick}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors shrink-0"
            aria-label="Share listing"
          >
            <Share2 className="w-3.5 h-3.5" />
          </button>
        )}
      </PopoverTrigger>
      <PopoverContent
        className="w-52 p-1.5"
        align="end"
        side="bottom"
        onClick={e => e.stopPropagation()}
      >
        <p className="text-[10px] font-semibold text-muted-foreground px-2 pt-1 pb-1.5 uppercase tracking-wider">
          Share this listing
        </p>
        {ITEMS.map(item => (
          <button
            key={item.label}
            onClick={item.onClick}
            className={`w-full flex items-center gap-2.5 px-2 py-1.5 rounded-md text-sm hover:bg-muted transition-colors text-left ${item.className ?? ""}`}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}
        {isPending && (
          <div className="mt-1.5 mx-1 mb-1 rounded-md bg-amber-50 border border-amber-200 px-2.5 py-2">
            <p className="text-[11px] text-amber-700 leading-snug">
              This listing is pending review and may not be visible publicly yet.
            </p>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
