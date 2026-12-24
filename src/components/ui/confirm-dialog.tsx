import { useRef, useState } from 'react';
import { Info, Trash2, TriangleAlert, type LucideIcon } from 'lucide-react';
import { Button, type ButtonProps } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

type ConfirmType = 'danger' | 'warning' | 'info';

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  type?: ConfirmType;
  confirmText?: string;
  cancelText?: string;
  /** The dialog closes when this resolves and stays open when it rejects. */
  onConfirm: () => unknown;
  isLoading?: boolean;
}

const TYPE_CONFIG: Record<
  ConfirmType,
  { icon: LucideIcon; iconClass: string; buttonVariant: ButtonProps['variant'] }
> = {
  danger: {
    icon: Trash2,
    iconClass: 'bg-destructive text-destructive-foreground',
    buttonVariant: 'destructive',
  },
  warning: {
    icon: TriangleAlert,
    iconClass: 'bg-warning text-warning-foreground',
    buttonVariant: 'default',
  },
  info: { icon: Info, iconClass: 'bg-primary text-primary-foreground', buttonVariant: 'default' },
};

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  type = 'danger',
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  onConfirm,
  isLoading = false,
}: ConfirmDialogProps) {
  const { icon: Icon, iconClass, buttonVariant } = TYPE_CONFIG[type];
  const [confirming, setConfirming] = useState(false);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const isProcessing = isLoading || confirming;

  const handleConfirm = async () => {
    if (isProcessing) return;
    setConfirming(true);
    try {
      await onConfirm();
      onOpenChange(false);
    } catch {
      // Refine already reported the error. Stay open, so the user can retry.
    }
    setConfirming(false);
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !isProcessing && onOpenChange(next)}>
      <DialogContent
        className="sm:max-w-[400px]"
        showCloseButton={!isProcessing}
        // Enter right after opening must never run a destructive action.
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          cancelRef.current?.focus();
        }}
        // Radix warns about a missing description unless this is explicit.
        {...(!description && { 'aria-describedby': undefined })}
      >
        <DialogHeader>
          <div className="flex items-center gap-4 text-left">
            <div
              className={cn(
                'flex h-12 w-12 shrink-0 items-center justify-center rounded-full',
                iconClass,
              )}
            >
              <Icon className="h-6 w-6" />
            </div>
            <div className="min-w-0 flex-1 wrap-anywhere pr-6">
              <DialogTitle className="leading-snug">{title}</DialogTitle>
              {description && <DialogDescription className="mt-1">{description}</DialogDescription>}
            </div>
          </div>
        </DialogHeader>
        <DialogFooter className="mt-4">
          <Button
            ref={cancelRef}
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isProcessing}
          >
            {cancelText}
          </Button>
          <Button
            type="button"
            variant={buttonVariant}
            onClick={handleConfirm}
            // `disabled` would drop the keyboard focus, which a retry still needs.
            aria-disabled={isProcessing}
            className="aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
          >
            {isProcessing ? 'Processing...' : confirmText}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
