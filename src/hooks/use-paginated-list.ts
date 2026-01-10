import { useState, useEffect, useCallback, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { axiosInstance } from '@/providers/data-provider';

interface UsePaginatedListOptions {
  resource: string;
  pageSize?: number;
  defaultFilters?: Record<string, string>;
}

interface UsePaginatedListResult<T> {
  data: T[];
  isLoading: boolean;
  total: number;
  pageCount: number;
  current: number;
  pageSize: number;
  filters: Record<string, string>;
  setCurrent: (page: number) => void;
  setFilters: (filters: Record<string, string> | ((prev: Record<string, string>) => Record<string, string>)) => void;
  refetch: () => void;
}

export function usePaginatedList<T>({ resource, pageSize = 10, defaultFilters = {} }: UsePaginatedListOptions): UsePaginatedListResult<T> {
  const location = useLocation();
  const [data, setData] = useState<T[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [current, setCurrent] = useState(1);
  const [total, setTotal] = useState(0);
  const [pageCount, setPageCount] = useState(1);
  const [filters, setFiltersState] = useState<Record<string, string>>(defaultFilters);
  
  // Track previous location key to detect navigation
  const prevLocationKeyRef = useRef(location.key);

  // Reset state when navigating to this page (location.key changes)
  useEffect(() => {
    if (prevLocationKeyRef.current !== location.key) {
      setData([]);
      setCurrent(1);
      setTotal(0);
      setPageCount(1);
      setFiltersState(defaultFilters);
      setIsLoading(true);
      prevLocationKeyRef.current = location.key;
    }
  }, [location.key, defaultFilters]);

  const fetchData = useCallback(async (page: number, currentFilters: Record<string, string>) => {
    setIsLoading(true);
    try {
      const params: Record<string, unknown> = { page, per_page: pageSize };
      Object.entries(currentFilters).forEach(([key, value]) => {
        if (value && value !== 'all') {
          params[key] = value;
        }
      });
      
      const res = await axiosInstance.get(`/${resource}`, { params });
      
      if (res.data) {
        setData(res.data.data || []);
        setTotal(res.data.total || 0);
        setPageCount(res.data.pageCount || Math.ceil((res.data.total || 0) / pageSize));
      }
    } catch (error) {
      console.error(`Failed to fetch ${resource}:`, error);
      setData([]);
    } finally {
      setIsLoading(false);
    }
  }, [resource, pageSize]);

  // Fetch data when dependencies change or on navigation
  useEffect(() => {
    fetchData(current, filters);
  }, [current, filters, fetchData, location.key]);

  const setFilters = useCallback((newFilters: Record<string, string> | ((prev: Record<string, string>) => Record<string, string>)) => {
    if (typeof newFilters === 'function') {
      setFiltersState(newFilters);
    } else {
      setFiltersState(newFilters);
    }
    setCurrent(1);
  }, []);

  const refetch = useCallback(() => {
    fetchData(current, filters);
  }, [current, filters, fetchData]);

  return {
    data,
    isLoading,
    total,
    pageCount,
    current,
    pageSize,
    filters,
    setCurrent,
    setFilters,
    refetch,
  };
}
