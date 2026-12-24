import { Search, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { ResourceTable } from '@/hooks/use-resource-table';

interface ListFiltersProps {
  table: Pick<
    ResourceTable<unknown>,
    'search' | 'setSearch' | 'hasFilters' | 'clearFilters'
  >;
  /** Names the search box, for example "Search users". */
  searchLabel: string;
  /** Extra filters, usually `FilterSelect`. */
  children?: ReactNode;
}

export function ListFilters({ table, searchLabel, children }: ListFiltersProps) {
  return (
    <div role="search" className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
      <div className="relative sm:w-72">
        <Search
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          type="search"
          aria-label={searchLabel}
          placeholder={`${searchLabel}...`}
          className="pl-9"
          value={table.search}
          onChange={(event) => table.setSearch(event.target.value)}
        />
      </div>
      {children}
      {(table.hasFilters || table.search !== '') && (
        <Button type="button" variant="ghost" onClick={table.clearFilters}>
          <X aria-hidden="true" />
          Clear filters
        </Button>
      )}
    </div>
  );
}

/** Radix Select does not allow an empty value. */
const ALL = '__all__';

interface FilterSelectProps {
  label: string;
  allLabel: string;
  value: string | undefined;
  onChange: (value: string | undefined) => void;
  options: readonly { value: string; label: string }[];
}

export function FilterSelect({ label, allLabel, value, onChange, options }: FilterSelectProps) {
  return (
    <Select
      value={value ?? ALL}
      onValueChange={(next) => onChange(next === ALL ? undefined : next)}
    >
      <SelectTrigger aria-label={label} className="sm:w-44">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL}>{allLabel}</SelectItem>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
