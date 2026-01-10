import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
  current: number;
  pageCount: number;
  total: number;
  pageSize: number;
  onPageChange: (page: number) => void;
}

export function Pagination({ current, pageCount, total, pageSize, onPageChange }: PaginationProps) {
  const safeCurrent = current || 1;
  const safePageSize = pageSize || 10;
  const safePageCount = pageCount || 1;
  const safeTotal = total || 0;

  if (safePageCount <= 1) return null;

  const from = (safeCurrent - 1) * safePageSize + 1;
  const to = Math.min(safeCurrent * safePageSize, safeTotal);

  return (
    <div className="flex items-center justify-between">
      <p className="text-sm text-muted-foreground">
        Showing {from} to {to} of {safeTotal} results
      </p>
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onPageChange(safeCurrent - 1)}
          disabled={safeCurrent === 1}
        >
          <ChevronLeft className="h-4 w-4 mr-1" />
          Previous
        </Button>
        <div className="flex items-center gap-1">
          {Array.from({ length: Math.min(5, safePageCount) }, (_, i) => {
            let pageNum: number;
            if (safePageCount <= 5) {
              pageNum = i + 1;
            } else if (safeCurrent <= 3) {
              pageNum = i + 1;
            } else if (safeCurrent >= safePageCount - 2) {
              pageNum = safePageCount - 4 + i;
            } else {
              pageNum = safeCurrent - 2 + i;
            }
            return (
              <Button
                key={pageNum}
                type="button"
                variant={safeCurrent === pageNum ? 'default' : 'outline'}
                size="sm"
                className="w-9"
                onClick={() => onPageChange(pageNum)}
              >
                {pageNum}
              </Button>
            );
          })}
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onPageChange(safeCurrent + 1)}
          disabled={safeCurrent === safePageCount}
        >
          Next
          <ChevronRight className="h-4 w-4 ml-1" />
        </Button>
      </div>
    </div>
  );
}
