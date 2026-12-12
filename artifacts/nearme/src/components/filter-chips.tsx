import { X } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const PROVINCES = [
  "Gauteng", "Western Cape", "KwaZulu-Natal", "Eastern Cape",
  "Limpopo", "Mpumalanga", "Free State", "North West", "Northern Cape",
];

export interface SortOption {
  value: string;
  label: string;
}

export const NEAREST_SORT: SortOption = { value: "nearest", label: "Nearest first" };

export const SORT_ALL: SortOption[] = [
  { value: "recommended", label: "Recommended" },
  { value: "newest",      label: "Newest first" },
  { value: "rating",      label: "Highest rated" },
  { value: "price_asc",   label: "Lowest price" },
  { value: "price_desc",  label: "Highest price" },
];

export const SORT_NO_PRICE: SortOption[] = [
  { value: "recommended", label: "Recommended" },
  { value: "newest",      label: "Newest first" },
  { value: "rating",      label: "Highest rated" },
];

export const SORT_PERSONAL: SortOption[] = [
  { value: "newest",          label: "Newest first" },
  { value: "recommended",     label: "Recommended" },
  { value: "expiring_soon",   label: "Expiring soon" },
];

export const SORT_JOBS: SortOption[] = [
  { value: "newest",      label: "Newest first" },
  { value: "recommended", label: "Recommended" },
];

export function buildSortOptions(base: SortOption[], hasLocation: boolean): SortOption[] {
  return hasLocation ? [NEAREST_SORT, ...base] : base;
}

export interface Chip {
  label: string;
  onRemove: () => void;
}

interface FilterChipsProps {
  chips: Chip[];
  onClearAll: () => void;
}

export function FilterChips({ chips, onClearAll }: FilterChipsProps) {
  if (chips.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-2 mb-4">
      {chips.map((chip, i) => (
        <button
          key={i}
          onClick={chip.onRemove}
          className="flex items-center gap-1 bg-primary/10 text-primary text-xs font-medium px-2.5 py-1 rounded-full hover:bg-primary/20 transition-colors"
        >
          {chip.label}
          <X className="w-3 h-3 shrink-0" />
        </button>
      ))}
      {chips.length > 1 && (
        <button
          onClick={onClearAll}
          className="flex items-center gap-1 text-xs text-muted-foreground px-2.5 py-1 rounded-full hover:text-foreground hover:bg-muted transition-colors border"
        >
          Clear all
        </button>
      )}
    </div>
  );
}

interface SortSelectProps {
  value: string;
  options: SortOption[];
  onChange: (v: string) => void;
}

export function SortSelect({ value, options, onChange }: SortSelectProps) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="h-8 text-xs w-44 shrink-0">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map(o => (
          <SelectItem key={o.value} value={o.value} className="text-xs">{o.label}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

interface PriceRangeProps {
  min: string;
  max: string;
  onMinChange: (v: string) => void;
  onMaxChange: (v: string) => void;
  placeholder?: [string, string];
}

export function PriceRangeInputs({ min, max, onMinChange, onMaxChange, placeholder = ["Min", "Max"] }: PriceRangeProps) {
  return (
    <div className="flex gap-2">
      <input
        type="number"
        value={min}
        onChange={e => onMinChange(e.target.value)}
        placeholder={placeholder[0]}
        className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
        min={0}
      />
      <input
        type="number"
        value={max}
        onChange={e => onMaxChange(e.target.value)}
        placeholder={placeholder[1]}
        className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
        min={0}
      />
    </div>
  );
}
