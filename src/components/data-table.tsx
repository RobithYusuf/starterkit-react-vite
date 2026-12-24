import type { BaseKey } from '@refinedev/core';
import {
  ArrowDown,
  ArrowUp,
  ChevronsUpDown,
  Inbox,
  SearchX,
  TriangleAlert,
  type LucideIcon,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Pagination } from '@/components/ui/pagination';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { PAGE_SIZE_OPTIONS, type ResourceTable } from '@/hooks/use-resource-table';
import { cn } from '@/lib/utils';
import { toast } from '@/stores';

export interface Column<T> {
  /** Field of the row. Also the field sent to the server when sorting. */
  key: string;
  header: string;
  /** Shows the plain field value when left out. */
  render?: (row: T) => ReactNode;
  sortable?: boolean;
  className?: string;
  hideOnMobile?: boolean;
}

interface DataTableProps<T> {
  table: ResourceTable<T>;
  columns: readonly Column<T>[];
  /** Describes the table to screen readers, for example "Users". */
  label: string;
  /** Names one row, for example in "Select Ayu Pratama". */
  getRowLabel: (row: T) => string;
  rowActions?: (row: T) => ReactNode;
  /** Turns on row selection. Shown while at least one row is selected. */
  bulkActions?: (rows: T[], clearSelection: () => void) => ReactNode;
  /** Explains why a row cannot be selected. */
  getSelectionBlock?: (row: T) => string | undefined;
  /** Shown when the resource has no rows at all. */
  empty: { title: string; description?: string; action?: ReactNode };
}

const SKELETON_ROWS = 5;

function toText(value: unknown): string {
  return value === null || value === undefined || value === '' ? '—' : String(value);
}

export function DataTable<T extends { id: BaseKey }>({
  table,
  columns,
  label,
  getRowLabel,
  rowActions,
  bulkActions,
  getSelectionBlock,
  empty,
}: DataTableProps<T>) {
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<BaseKey>>(new Set());
  const { rows, sort } = table;

  // Only visible rows count, so a bulk action never touches a row out of sight.
  const selectableRows = rows.filter((row) => !getSelectionBlock?.(row));
  const selectedRows = selectableRows.filter((row) => selectedIds.has(row.id));
  const allSelected = selectableRows.length > 0 && selectedRows.length === selectableRows.length;
  const clearSelection = () => setSelectedIds(new Set());

  const toggleRow = (id: BaseKey) => {
    const next = new Set(selectedRows.map((row) => row.id));
    if (!next.delete(id)) next.add(id);
    setSelectedIds(next);
  };

  if (table.error) {
    return (
      <Card>
        <StateMessage
          role="alert"
          icon={TriangleAlert}
          title={`Could not load ${label.toLowerCase()}`}
          description={table.error.message}
          action={
            <Button type="button" variant="outline" onClick={table.retry}>
              Try again
            </Button>
          }
        />
      </Card>
    );
  }

  if (!table.isLoading && rows.length === 0) {
    return (
      <Card>
        {table.hasFilters ? (
          <StateMessage
            role="status"
            icon={SearchX}
            title="No results"
            description="Nothing matches the current search and filters."
            action={
              <Button type="button" variant="outline" onClick={table.clearFilters}>
                Clear search and filters
              </Button>
            }
          />
        ) : (
          <StateMessage role="status" icon={Inbox} {...empty} />
        )}
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {bulkActions && selectedRows.length > 0 && (
        <div
          role="region"
          aria-label="Bulk actions"
          className="flex flex-wrap items-center gap-2 rounded-lg border bg-muted px-4 py-2"
        >
          <p role="status" className="mr-auto text-sm font-medium">
            {selectedRows.length} selected
          </p>
          <Button type="button" variant="ghost" size="sm" onClick={clearSelection}>
            Clear selection
          </Button>
          {bulkActions(selectedRows, clearSelection)}
        </div>
      )}

      <Card>
        <Table aria-busy={table.isLoading || table.isRefetching}>
          <TableCaption className="sr-only">{label}</TableCaption>
          <TableHeader>
            <TableRow>
              {bulkActions && (
                <TableHead scope="col" className="w-10 pl-4">
                  <Checkbox
                    aria-label="Select all rows on this page"
                    disabled={selectableRows.length === 0}
                    checked={allSelected || (selectedRows.length > 0 && 'indeterminate')}
                    onCheckedChange={() =>
                      setSelectedIds(new Set(allSelected ? [] : selectableRows.map(({ id }) => id)))
                    }
                  />
                </TableHead>
              )}
              {columns.map((column) => {
                const order = sort?.field === column.key ? sort.order : undefined;
                const SortIcon =
                  order === 'asc' ? ArrowUp : order === 'desc' ? ArrowDown : ChevronsUpDown;
                return (
                  <TableHead
                    key={column.key}
                    scope="col"
                    aria-sort={
                      !column.sortable
                        ? undefined
                        : order === 'asc'
                          ? 'ascending'
                          : order === 'desc'
                            ? 'descending'
                            : 'none'
                    }
                    className={cn(
                      'first:pl-4',
                      column.hideOnMobile && 'hidden md:table-cell',
                      column.className,
                    )}
                  >
                    {column.sortable ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="-ml-2 px-2 text-sm"
                        onClick={() => table.toggleSort(column.key)}
                      >
                        {column.header}
                        <SortIcon className={cn(!order && 'opacity-50')} aria-hidden="true" />
                      </Button>
                    ) : (
                      column.header
                    )}
                  </TableHead>
                );
              })}
              {rowActions && (
                <TableHead scope="col" className="pr-4 text-right">
                  Actions
                </TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody className={cn('transition-opacity', table.isRefetching && 'opacity-60')}>
            {table.isLoading
              ? Array.from({ length: SKELETON_ROWS }, (_, index) => (
                  <TableRow key={index}>
                    {bulkActions && (
                      <TableCell className="pl-4">
                        <Skeleton className="size-4" />
                      </TableCell>
                    )}
                    {columns.map((column) => (
                      <TableCell
                        key={column.key}
                        className={cn('first:pl-4', column.hideOnMobile && 'hidden md:table-cell')}
                      >
                        <Skeleton className="h-5 w-full max-w-32" />
                      </TableCell>
                    ))}
                    {rowActions && (
                      <TableCell className="pr-4">
                        <Skeleton className="ml-auto h-8 w-20" />
                      </TableCell>
                    )}
                  </TableRow>
                ))
              : rows.map((row) => {
                  const block = getSelectionBlock?.(row);
                  const isSelected = !block && selectedIds.has(row.id);
                  const rowLabel = getRowLabel(row);
                  return (
                    <TableRow key={row.id} data-state={isSelected ? 'selected' : undefined}>
                      {bulkActions && (
                        <TableCell className="pl-4">
                          <Checkbox
                            aria-label={
                              block ? `Cannot select ${rowLabel}: ${block}` : `Select ${rowLabel}`
                            }
                            disabled={Boolean(block)}
                            checked={isSelected}
                            onCheckedChange={() => toggleRow(row.id)}
                          />
                        </TableCell>
                      )}
                      {columns.map((column) => (
                        <TableCell
                          key={column.key}
                          className={cn(
                            'first:pl-4',
                            column.hideOnMobile && 'hidden md:table-cell',
                            column.className,
                          )}
                        >
                          {column.render
                            ? column.render(row)
                            : toText((row as Record<string, unknown>)[column.key])}
                        </TableCell>
                      ))}
                      {rowActions && (
                        <TableCell className="pr-4">
                          <div className="flex justify-end">{rowActions(row)}</div>
                        </TableCell>
                      )}
                    </TableRow>
                  );
                })}
          </TableBody>
        </Table>
      </Card>

      {!table.isLoading && (
        <Pagination
          current={table.page}
          pageCount={table.pageCount}
          total={table.total}
          pageSize={table.pageSize}
          onPageChange={table.setPage}
          pageSizeOptions={PAGE_SIZE_OPTIONS}
          onPageSizeChange={table.setPageSize}
        />
      )}
    </div>
  );
}

interface RowActionProps {
  /** Include the row, for example "Edit Ayu Pratama". */
  label: string;
  icon: LucideIcon;
  /** Renders a link. Otherwise pass `onClick`. */
  to?: string;
  onClick?: () => void;
  /** Keeps the button visible but inert, and explains why. */
  disabledReason?: string;
  destructive?: boolean;
}

/** Icon button for the `rowActions` slot. */
export function RowAction({
  label,
  icon: Icon,
  to,
  onClick,
  disabledReason,
  destructive,
}: RowActionProps) {
  const icon = <Icon className={cn(destructive && 'text-destructive')} aria-hidden="true" />;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        {disabledReason ? (
          // Not `disabled`: it has to stay focusable, and touch has no hover.
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-disabled="true"
            aria-label={label}
            className="cursor-not-allowed opacity-50"
            onClick={() => toast.info(disabledReason)}
          >
            {icon}
          </Button>
        ) : to ? (
          <Button asChild variant="ghost" size="icon">
            <Link to={to} aria-label={label}>
              {icon}
            </Link>
          </Button>
        ) : (
          <Button type="button" variant="ghost" size="icon" aria-label={label} onClick={onClick}>
            {icon}
          </Button>
        )}
      </TooltipTrigger>
      <TooltipContent>{disabledReason ?? label}</TooltipContent>
    </Tooltip>
  );
}

interface StateMessageProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
  role?: 'status' | 'alert';
}

/** Centered message for empty, error and "not found" states. */
export function StateMessage({ icon: Icon, title, description, action, role }: StateMessageProps) {
  return (
    <div role={role} className="flex flex-col items-center gap-2 px-4 py-12 text-center">
      <Icon className="size-10 text-muted-foreground" aria-hidden="true" />
      <p className="text-lg font-semibold">{title}</p>
      {description && <p className="max-w-md text-sm text-muted-foreground">{description}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}
