import type { ReactNode } from 'react';
import { Search, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

interface ListFiltersProps {
  search?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  onSearch: () => void;
  onClear: () => void;
  hasFilters: boolean;
  children?: ReactNode;
}

export function ListFilters({
  search,
  onSearchChange,
  searchPlaceholder = 'Search...',
  onSearch,
  onClear,
  hasFilters,
  children,
}: ListFiltersProps) {
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') onSearch();
  };

  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex flex-wrap items-center gap-4">
          {onSearchChange && (
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder={searchPlaceholder}
                className="pl-9"
                value={search}
                onChange={(e) => onSearchChange(e.target.value)}
                onKeyDown={handleKeyDown}
              />
            </div>
          )}
          {children}
          <Button type="button" onClick={onSearch}>
            Search
          </Button>
          {hasFilters && (
            <Button type="button" variant="ghost" onClick={onClear}>
              <X className="h-4 w-4 mr-1" /> Clear
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
