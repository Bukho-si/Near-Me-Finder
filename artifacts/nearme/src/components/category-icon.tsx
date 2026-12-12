import {
  Sparkles, Wrench, Zap, PaintBucket, Leaf, BookOpen, Scissors, Car, Truck,
  UtensilsCrossed, Camera, Monitor, Hamburger, Wine, Utensils, Coffee,
  ShoppingBag, Users, BedSingle, Building2, Home, GraduationCap, Warehouse,
  PartyPopper, Activity, Heart, HeartHandshake, Plane, Dumbbell, Clock,
  House, HardHat, Laptop, Package, ShoppingCart, Music, Laugh, Store, Moon,
  Trophy, Users2, Smartphone, Plug, Tag, Shirt,
  Settings, Palette, Bug, Shield, Sun, Wifi, Hammer, Wind, Brush,
  Ticket, MapPin, Bike, Briefcase,
  LucideProps, HelpCircle
} from "lucide-react";

const iconMap: Record<string, React.ComponentType<LucideProps>> = {
  Sparkles, Wrench, Zap, PaintBucket, Leaf, BookOpen, Scissors, Car, Truck,
  UtensilsCrossed, Camera, Monitor, Hamburger, Wine, Utensils, Coffee,
  ShoppingBag, Users, BedSingle, Building2, Home, GraduationCap, Warehouse,
  PartyPopper, Activity, Heart, HeartHandshake, Plane, Dumbbell, Clock,
  House, HardHat, Laptop, Package, ShoppingCart, Music, Laugh, Store, Moon,
  Trophy, Users2, Smartphone, Plug, Tag, Shirt,
  Settings, Palette, Bug, Shield, Sun, Wifi, Hammer, Wind, Brush,
  Ticket, MapPin, Bike, Briefcase,
};

export function CategoryIcon({ name, className }: { name?: string | null; className?: string }) {
  if (!name) return <HelpCircle className={className} />;
  const Icon = iconMap[name] ?? HelpCircle;
  return <Icon className={className} />;
}
