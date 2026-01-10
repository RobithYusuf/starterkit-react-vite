import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Pencil, Trash2, Eye } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Pagination } from '@/components/ui/pagination';

export interface Column<T> {
  key: string;
  header: string;
  render?: (item: T) => ReactNode;
  className?: string;
}

export interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  isLoading?: boolean;
  emptyMessage?: string;
  basePath?: string;
  showView?: boolean;
  showEdit?: boolean;
  showDelete?: boolean;
  onDelete?: (id: number) => void;
  pagination?: {
    current: number;
    pageCount: number;
    total: number;
    pageSize: number;
    onPageChange: (page: number) => void;
  };
  getRowId?: (item: T) => number;
}

export function DataTable<T extends { id: number }>({
  data,
  columns,
  isLoading = false,
  emptyMessage = 'No data found',
  basePath,
  showView = false,
  showEdit = true,
  showDelete = true,
  onDelete,
  pagination,
  getRowId = (item) => item.id,
}: DataTableProps<T>) {
  const hasActions = showView || showEdit || showDelete;
  const colSpan = columns.length + (hasActions ? 1 : 0);

  return (
    <>
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                {columns.map((col) => (
                  <TableHead key={col.key} className={col.className}>
                    {col.header}
                  </TableHead>
                ))}
                {hasActions && <TableHead className="text-right">Actions</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={colSpan} className="text-center py-8">
                    Loading...
                  </TableCell>
                </TableRow>
              ) : data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={colSpan} className="text-center py-8">
                    {emptyMessage}
                  </TableCell>
                </TableRow>
              ) : (
                data.map((item) => {
                  const id = getRowId(item);
                  return (
                    <TableRow key={id}>
                      {columns.map((col) => (
                        <TableCell key={col.key} className={col.className}>
                          {col.render
                            ? col.render(item)
                            : (item as Record<string, unknown>)[col.key]?.toString() || '-'}
                        </TableCell>
                      ))}
                      {hasActions && (
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            {showView && basePath && (
                              <Button variant="ghost" size="icon" asChild>
                                <Link to={`${basePath}/show/${id}`}>
                                  <Eye className="h-4 w-4" />
                                </Link>
                              </Button>
                            )}
                            {showEdit && basePath && (
                              <Button variant="ghost" size="icon" asChild>
                                <Link to={`${basePath}/edit/${id}`}>
                                  <Pencil className="h-4 w-4" />
                                </Link>
                              </Button>
                            )}
                            {showDelete && onDelete && (
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => onDelete(id)}
                              >
                                <Trash2 className="h-4 w-4 text-destructive" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      )}
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {pagination && pagination.pageCount > 1 && (
        <Pagination
          current={pagination.current}
          pageCount={pagination.pageCount}
          total={pagination.total}
          pageSize={pagination.pageSize}
          onPageChange={pagination.onPageChange}
        />
      )}
    </>
  );
}
