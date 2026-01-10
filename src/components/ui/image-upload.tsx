import { useState, useRef, useCallback } from 'react';
import { Upload, X, Image as ImageIcon, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { axiosInstance } from '@/providers/data-provider';
import { BACKEND_URL, WEB_URL } from '@/config';

interface ImageUploadProps {
  value?: string;
  onChange: (url: string) => void;
  folder?: 'products' | 'categories' | 'banners' | 'payments' | 'users' | 'settings';
  className?: string;
  aspectRatio?: 'square' | 'video' | 'banner' | 'logo' | 'icon' | 'auto';
  maxSize?: number; // in MB, default 5
}

export function ImageUpload({ 
  value, 
  onChange, 
  folder = 'products',
  className,
  aspectRatio = 'square',
  maxSize = 5
}: ImageUploadProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const triggerFileInput = useCallback(() => {
    inputRef.current?.click();
  }, []);

  const aspectClasses = {
    square: 'aspect-square w-32',
    video: 'aspect-video',
    banner: 'aspect-[3/1]',
    logo: 'aspect-[4/1]',
    icon: 'aspect-square w-20',
    auto: 'min-h-[128px] min-w-[128px]',
  };

  const getImageUrl = (url: string) => {
    if (!url) return '';
    let fullUrl = url;
    if (url.startsWith('/storage')) {
      fullUrl = `${BACKEND_URL}${url}`;
    } else if (url.startsWith('/images')) {
      fullUrl = `${WEB_URL}${url}`;
    } else if (!url.startsWith('http')) {
      return url;
    }
    // Add cache buster for newly uploaded images
    if (fullUrl.includes('/storage/')) {
      return `${fullUrl}?t=${Date.now()}`;
    }
    return fullUrl;
  };

  const handleUpload = useCallback(async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('Please select an image file');
      return;
    }

    if (file.size > maxSize * 1024 * 1024) {
      setError(`File size must be less than ${maxSize}MB`);
      return;
    }

    setIsUploading(true);
    setError(null);

    const formData = new FormData();
    formData.append('file', file);
    formData.append('folder', folder);

    try {
      const response = await axiosInstance.post('/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      if (response.data.success) {
        onChange(response.data.data.url);
      } else {
        setError('Upload failed');
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Upload failed');
    } finally {
      setIsUploading(false);
    }
  }, [folder, onChange, maxSize]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const file = e.dataTransfer.files[0];
    if (file) handleUpload(file);
  }, [handleUpload]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleUpload(file);
    }
    // Reset input so same file can be selected again
    e.target.value = '';
  }, [handleUpload]);

  const handleRemove = useCallback(() => {
    onChange('');
  }, [onChange]);

  return (
    <div className={cn('space-y-2', className)}>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />

      {value ? (
        <div className={cn(
          'relative rounded-lg overflow-hidden border bg-muted',
          aspectRatio === 'auto' ? 'inline-block' : aspectClasses[aspectRatio]
        )}>
          <img
            src={getImageUrl(value)}
            alt="Preview"
            className={cn(
              aspectRatio === 'auto' ? 'h-[128px] w-auto' : 'w-full h-full object-cover'
            )}
          />
          <button
            type="button"
            onClick={handleRemove}
            className={cn(
              "absolute rounded-full bg-black/60 hover:bg-black/80 text-white transition-colors cursor-pointer z-20",
              aspectRatio === 'icon' ? "top-1 right-1 p-1" : "top-2 right-2 p-2"
            )}
          >
            <X className={aspectRatio === 'icon' ? "h-3 w-3" : "h-4 w-4"} />
          </button>
          <button
            type="button"
            onClick={triggerFileInput}
            className={cn(
              "absolute rounded-md bg-black/60 hover:bg-black/80 text-white font-medium transition-colors cursor-pointer z-20",
              aspectRatio === 'icon' ? "bottom-1 right-1 px-2 py-1 text-xs" : "bottom-2 right-2 px-3 py-1.5 text-sm"
            )}
          >
            Change
          </button>
        </div>
      ) : (
        <div
          onClick={triggerFileInput}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          className={cn(
            'relative block rounded-lg border-2 border-dashed transition-colors cursor-pointer',
            aspectClasses[aspectRatio],
            isDragging 
              ? 'border-primary bg-primary/5' 
              : 'border-muted-foreground/25 hover:border-muted-foreground/50',
            isUploading && 'pointer-events-none opacity-50'
          )}
        >
          <div className={cn(
            "absolute inset-0 flex flex-col items-center justify-center text-muted-foreground",
            aspectRatio === 'icon' ? "gap-0" : "gap-2"
          )}>
            {isUploading ? (
              <Loader2 className={aspectRatio === 'icon' ? "h-4 w-4 animate-spin" : "h-8 w-8 animate-spin"} />
            ) : (
              <>
                <div className={cn("rounded-full bg-muted", aspectRatio === 'icon' ? "p-1.5" : "p-3")}>
                  {isDragging ? (
                    <ImageIcon className={aspectRatio === 'icon' ? "h-3 w-3" : "h-6 w-6"} />
                  ) : (
                    <Upload className={aspectRatio === 'icon' ? "h-3 w-3" : "h-6 w-6"} />
                  )}
                </div>
                {aspectRatio !== 'icon' && (
                  <div className="text-center px-4">
                    <p className="text-sm font-medium">
                      {isDragging ? 'Drop image here' : 'Click or drag image'}
                    </p>
                    <p className="text-xs mt-1">PNG, JPG, GIF, WebP (max {maxSize}MB)</p>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {error && (
        <p className="text-sm text-destructive">{error}</p>
      )}
    </div>
  );
}
