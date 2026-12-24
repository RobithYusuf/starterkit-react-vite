import { useId, useRef, useState, type ComponentProps, type DragEvent } from 'react';
import type { HttpError } from '@refinedev/core';
import { Image as ImageIcon, Loader2, Upload, X } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { env } from '@/config/env';
import { api } from '@/lib/http';
import { resolveImageUrl } from '@/lib/safe-url';
import { cn } from '@/lib/utils';

type ImageUploadProps = Pick<
  ComponentProps<'input'>,
  'id' | 'aria-label' | 'aria-invalid' | 'aria-describedby' | 'aria-required'
> & {
  value?: string;
  onChange: (url: string) => void;
  /** Saving before the upload is done would leave the image out, so disable it. */
  onUploadingChange?: (isUploading: boolean) => void;
  /** Sent to the backend as a hint where to store the file. */
  folder?: string;
  className?: string;
  aspectRatio?: 'square' | 'video' | 'banner' | 'logo' | 'icon' | 'auto';
  /** In MB. */
  maxSize?: number;
};

const ASPECT_CLASSES = {
  square: 'aspect-square w-32',
  video: 'aspect-video',
  banner: 'aspect-[3/1]',
  logo: 'aspect-[4/1]',
  icon: 'aspect-square w-20',
  auto: 'min-h-[128px] min-w-[128px]',
};

const ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/gif', 'image/webp'];

/** The default of 15 seconds is too short for a large image on a slow connection. */
const UPLOAD_TIMEOUT = 120_000;

const MAX_DIMENSION = 512;
const MIN_DIMENSION = 128;
/** Demo images share the 5 MB of localStorage with everything else. */
const MAX_DATA_URL_LENGTH = 300_000;

/** Reads the type from the content, because the name and `file.type` are easy to fake. */
async function detectImageType(file: File): Promise<string | null> {
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const header = String.fromCharCode(...bytes);
  if (header.startsWith('\x89PNG\r\n\x1a\n')) return 'image/png';
  if (header.startsWith('\xff\xd8\xff')) return 'image/jpeg';
  if (header.startsWith('GIF87a') || header.startsWith('GIF89a')) return 'image/gif';
  if (header.startsWith('RIFF') && header.slice(8, 12) === 'WEBP') return 'image/webp';
  return null;
}

/** Without a backend the image itself has to be stored, so make it small. */
async function toDataUrl(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error('This image is damaged and cannot be read.');
  });
  try {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) throw new Error('This browser cannot process images.');

    for (let limit = MAX_DIMENSION; ; limit /= 2) {
      const scale = Math.min(1, limit / Math.max(bitmap.width, bitmap.height));
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      // Browsers that cannot encode WebP return a PNG, which can be much larger.
      const url = canvas.toDataURL('image/webp', 0.85);
      if (url.length <= MAX_DATA_URL_LENGTH || limit <= MIN_DIMENSION) return url;
    }
  } finally {
    bitmap.close();
  }
}

async function uploadToBackend(file: File, folder: string | undefined): Promise<string> {
  const formData = new FormData();
  formData.append('file', file);
  if (folder) formData.append('folder', folder);
  const { data } = await api.post<{ data?: { url?: string } }>('/upload', formData, {
    timeout: UPLOAD_TIMEOUT,
  });
  if (!data.data?.url) throw new Error('The server did not return an image URL.');
  return data.data.url;
}

export function ImageUpload({
  value,
  onChange,
  onUploadingChange,
  folder,
  className,
  aspectRatio = 'square',
  maxSize = 5,
  id,
  'aria-describedby': describedBy,
  'aria-invalid': ariaInvalid,
  ...inputProps
}: ImageUploadProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  /** Removing the image makes a running upload obsolete. */
  const currentUpload = useRef(0);
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const formatsId = `${generatedId}-formats`;
  const errorId = `${generatedId}-error`;
  const previewUrl = resolveImageUrl(value);
  const isIcon = aspectRatio === 'icon';

  const updateUploading = (next: boolean) => {
    setIsUploading(next);
    onUploadingChange?.(next);
  };

  const handleUpload = async (file: File) => {
    if (isUploading) return;
    setError(null);
    if (file.size > maxSize * 1024 * 1024) {
      setError(`The image must be smaller than ${maxSize} MB.`);
      return;
    }

    updateUploading(true);
    currentUpload.current += 1;
    const upload = currentUpload.current;
    try {
      const type = await detectImageType(file);
      // SVG is refused on purpose: it can carry scripts.
      if (!type || type !== file.type) {
        setError('Choose a PNG, JPEG, GIF or WebP image.');
      } else {
        const url =
          env.dataProvider === 'rest' ? await uploadToBackend(file, folder) : await toDataUrl(file);
        if (upload !== currentUpload.current) return;
        onChange(url);
      }
    } catch (cause) {
      if (upload !== currentUpload.current) return;
      const { errors, message } = cause as Partial<HttpError>;
      const fieldError = errors?.file;
      setError(
        (Array.isArray(fieldError) ? fieldError[0] : typeof fieldError === 'string' && fieldError) ||
          message ||
          'The upload failed.',
      );
    }
    updateUploading(false);
  };

  const handleDrop = (event: DragEvent) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files[0];
    if (file) void handleUpload(file);
  };

  const handleDragLeave = (event: DragEvent<HTMLElement>) => {
    // Also fires when the pointer moves onto a child.
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setIsDragging(false);
  };

  const handleRemove = () => {
    currentUpload.current += 1;
    if (isUploading) updateUploading(false);
    setError(null);
    onChange('');
    // The button disappears, so move the focus to what replaces it.
    inputRef.current?.focus();
  };

  return (
    <div className={cn('space-y-2', className)}>
      <div
        onDrop={handleDrop}
        onDragOver={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={handleDragLeave}
        className={cn(
          'relative rounded-lg focus-within:has-[input:focus-visible]:ring-2 focus-within:has-[input:focus-visible]:ring-ring',
          aspectRatio === 'auto' ? 'inline-block' : ASPECT_CLASSES[aspectRatio],
        )}
      >
        {/* A real file input keeps the keyboard, labels and screen readers working. */}
        <input
          {...inputProps}
          ref={inputRef}
          id={inputId}
          type="file"
          accept={ACCEPTED_TYPES.join(',')}
          aria-invalid={error ? true : ariaInvalid}
          aria-describedby={cn(describedBy, formatsId, error && errorId)}
          onChange={(event) => {
            const file = event.target.files?.[0];
            // Lets the user pick the same file again.
            event.target.value = '';
            if (file) void handleUpload(file);
          }}
          className="sr-only"
        />

        {previewUrl ? (
          <div
            className={cn(
              'h-full overflow-hidden rounded-lg border bg-muted',
              isDragging && 'border-primary',
            )}
          >
            <img
              src={previewUrl}
              alt="Preview"
              className={aspectRatio === 'auto' ? 'h-32 w-auto' : 'h-full w-full object-cover'}
            />
            <button
              type="button"
              aria-label="Remove image"
              onClick={handleRemove}
              className={cn(
                buttonVariants({ variant: 'secondary' }),
                'absolute rounded-full p-0',
                isIcon ? 'right-1 top-1 h-6 w-6 [&_svg]:size-3' : 'right-2 top-2 h-8 w-8',
              )}
            >
              <X />
            </button>
            <label
              htmlFor={inputId}
              className={cn(
                buttonVariants({ variant: 'secondary', size: 'sm' }),
                'absolute',
                isIcon ? 'bottom-1 right-1 h-6 px-2' : 'bottom-2 right-2',
              )}
            >
              {isUploading && <Loader2 className="animate-spin" />}
              Change
              <span className="sr-only">image</span>
            </label>
          </div>
        ) : (
          <label
            htmlFor={inputId}
            className={cn(
              'flex h-full min-h-[inherit] min-w-[inherit] cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-2 text-center text-muted-foreground transition-colors',
              isDragging ? 'border-primary bg-primary/5' : 'border-input hover:border-muted-foreground',
              isUploading && 'cursor-progress',
            )}
          >
            <span className={cn('rounded-full bg-muted', isIcon ? 'p-1.5' : 'p-2')}>
              {isUploading ? (
                <Loader2 className={cn('animate-spin', isIcon ? 'h-3 w-3' : 'h-5 w-5')} />
              ) : isDragging ? (
                <ImageIcon className={isIcon ? 'h-3 w-3' : 'h-5 w-5'} />
              ) : (
                <Upload className={isIcon ? 'h-3 w-3' : 'h-5 w-5'} />
              )}
            </span>
            <span className={isIcon ? 'sr-only' : 'text-sm font-medium leading-tight'}>
              {isDragging ? 'Drop image here' : 'Click or drag image'}
            </span>
          </label>
        )}
      </div>

      <p id={formatsId} className="text-xs text-muted-foreground">
        PNG, JPEG, GIF or WebP, up to {maxSize} MB
      </p>
      <p role="status" className="sr-only">
        {isUploading && 'Uploading image...'}
      </p>
      {error && (
        <p id={errorId} role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
