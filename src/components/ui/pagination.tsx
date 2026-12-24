import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface PaginationProps {
  current: number;
  pageCount: number;
  total: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  /** Shows a "Rows per page" select together with `onPageSizeChange`. */
  pageSizeOptions?: number[];
  onPageSizeChange?: (size: number) => void;
}

const MAX_BUTTONS = 5;

/** A window of page numbers around the current page. */
function getVisiblePages(current: number, pageCount: number): number[] {
  const length = Math.min(MAX_BUTTONS, pageCount);
  const centered = current - Math.floor(MAX_BUTTONS / 2);
  const first = Math.max(1, Math.min(centered, pageCount - length + 1));
  return Array.from({ length }, (_, i) => first + i);
}

export function Pagination({
  current,
  pageCount,
  total,
  pageSize,
  onPageChange,
  pageSizeOptions,
  onPageSizeChange,
}: PaginationProps) {
  const showPageSize = Boolean(pageSizeOptions && onPageSizeChange);
  if (!total || (pageCount <= 1 && !showPageSize)) return null;

  // The current page can be out of range after deleting the last row of the last page.
  const page = Math.min(Math.max(current, 1), Math.max(pageCount, 1));
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  // The size can come from the address bar, so it may not be one of the options.
  const sizes = [...new Set([...(pageSizeOptions ?? []), pageSize])].sort((a, b) => a - b);

  return (
    <div className="flex flex-col items-center gap-3 sm:flex-row sm:justify-between">
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
        <p>
          Showing {from} to {to} of {total} results
        </p>
        {showPageSize && (
          <div className="flex items-center gap-2">
            <span aria-hidden="true">Rows per page</span>
            <Select
              value={String(pageSize)}
              onValueChange={(value) => onPageSizeChange?.(Number(value))}
            >
              <SelectTrigger aria-label="Rows per page" className="h-8 w-auto text-foreground">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {sizes.map((size) => (
                  <SelectItem key={size} value={String(size)}>
                    {size}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </div>
      {pageCount > 1 && (
        <nav aria-label="Pagination" className="flex items-center gap-1">
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-label="Previous page"
            className="min-w-9 px-2 sm:px-3"
            onClick={() => onPageChange(page - 1)}
            disabled={page === 1}
          >
            <ChevronLeft />
            <span className="hidden sm:inline">Previous</span>
          </Button>
          {getVisiblePages(page, pageCount).map((number) => (
            <Button
              key={number}
              type="button"
              variant={number === page ? 'default' : 'outline'}
              size="sm"
              aria-label={`Page ${number}`}
              aria-current={number === page ? 'page' : undefined}
              className="min-w-9 px-1"
              onClick={() => onPageChange(number)}
            >
              {number}
            </Button>
          ))}
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-label="Next page"
            className="min-w-9 px-2 sm:px-3"
            onClick={() => onPageChange(page + 1)}
            disabled={page === pageCount}
          >
            <span className="hidden sm:inline">Next</span>
            <ChevronRight />
          </Button>
        </nav>
      )}
    </div>
  );
}
