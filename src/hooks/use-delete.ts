import { useCallback } from 'react';
import { axiosInstance } from '@/providers/data-provider';

interface UseDeleteOptions {
  resource: string;
  onSuccess?: () => void;
  confirmMessage?: string;
}

export function useDelete({ resource, onSuccess, confirmMessage }: UseDeleteOptions) {
  const handleDelete = useCallback(
    async (id: number) => {
      const message = confirmMessage || `Are you sure you want to delete this ${resource.slice(0, -1)}?`;
      if (!confirm(message)) return;

      try {
        await axiosInstance.delete(`/${resource}/${id}`);
        onSuccess?.();
      } catch (error) {
        console.error(`Failed to delete ${resource}:`, error);
      }
    },
    [resource, onSuccess, confirmMessage]
  );

  return { handleDelete };
}
