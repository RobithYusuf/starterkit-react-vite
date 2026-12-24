import * as AvatarPrimitive from '@radix-ui/react-avatar';
import { resolveImageUrl } from '@/lib/safe-url';
import { cn } from '@/lib/utils';

interface UserAvatarProps {
  name: string;
  src?: string | null;
  className?: string;
}

function getInitials(name: string): string {
  const words = name.trim().split(/\s+/);
  const letters = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  // Spreading keeps characters outside the basic plane in one piece.
  return letters.map((word) => [...word][0] ?? '').join('').toUpperCase();
}

/** Decorative: always show the name next to it or on the control that contains it. */
export function UserAvatar({ name, src, className }: UserAvatarProps) {
  return (
    <AvatarPrimitive.Root
      aria-hidden="true"
      className={cn(
        'inline-flex h-9 w-9 shrink-0 select-none items-center justify-center overflow-hidden rounded-full bg-primary text-sm font-medium text-primary-foreground',
        className,
      )}
    >
      <AvatarPrimitive.Image
        src={resolveImageUrl(src)}
        alt=""
        className="h-full w-full object-cover"
      />
      <AvatarPrimitive.Fallback>{getInitials(name)}</AvatarPrimitive.Fallback>
    </AvatarPrimitive.Root>
  );
}
