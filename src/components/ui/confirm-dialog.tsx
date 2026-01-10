import * as React from "react"
import { AlertTriangle, Trash2, Info } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

type ConfirmType = "danger" | "warning" | "info"

interface ConfirmDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  type?: ConfirmType
  confirmText?: string
  cancelText?: string
  onConfirm: () => void | Promise<void>
  isLoading?: boolean
}

const typeConfig: Record<ConfirmType, { icon: React.ReactNode; buttonVariant: "destructive" | "default" }> = {
  danger: {
    icon: <Trash2 className="h-6 w-6 text-red-500" />,
    buttonVariant: "destructive",
  },
  warning: {
    icon: <AlertTriangle className="h-6 w-6 text-yellow-500" />,
    buttonVariant: "default",
  },
  info: {
    icon: <Info className="h-6 w-6 text-blue-500" />,
    buttonVariant: "default",
  },
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  type = "danger",
  confirmText = "Confirm",
  cancelText = "Cancel",
  onConfirm,
  isLoading = false,
}: ConfirmDialogProps) {
  const config = typeConfig[type]
  const [loading, setLoading] = React.useState(false)

  const handleConfirm = async () => {
    setLoading(true)
    try {
      await onConfirm()
      onOpenChange(false)
    } finally {
      setLoading(false)
    }
  }

  const isProcessing = isLoading || loading

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader>
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
              {config.icon}
            </div>
            <div className="flex-1">
              <DialogTitle>{title}</DialogTitle>
              {description && (
                <DialogDescription className="mt-1">{description}</DialogDescription>
              )}
            </div>
          </div>
        </DialogHeader>
        <DialogFooter className="mt-4 gap-2 sm:gap-0">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isProcessing}
          >
            {cancelText}
          </Button>
          <Button
            variant={config.buttonVariant}
            onClick={handleConfirm}
            disabled={isProcessing}
          >
            {isProcessing ? "Processing..." : confirmText}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// Hook for easier usage
interface UseConfirmOptions {
  title: string
  description?: string
  type?: ConfirmType
  confirmText?: string
  cancelText?: string
}

interface UseConfirmReturn {
  confirm: (options?: Partial<UseConfirmOptions>) => Promise<boolean>
  ConfirmDialog: React.FC
}

export function useConfirm(defaultOptions: UseConfirmOptions): UseConfirmReturn {
  const [open, setOpen] = React.useState(false)
  const [options, setOptions] = React.useState(defaultOptions)
  const resolveRef = React.useRef<(value: boolean) => void>()

  const confirm = React.useCallback((overrideOptions?: Partial<UseConfirmOptions>) => {
    setOptions({ ...defaultOptions, ...overrideOptions })
    setOpen(true)
    return new Promise<boolean>((resolve) => {
      resolveRef.current = resolve
    })
  }, [defaultOptions])

  const handleConfirm = React.useCallback(() => {
    resolveRef.current?.(true)
  }, [])

  const handleOpenChange = React.useCallback((open: boolean) => {
    setOpen(open)
    if (!open) {
      resolveRef.current?.(false)
    }
  }, [])

  const ConfirmDialogComponent = React.useCallback(() => (
    <ConfirmDialog
      open={open}
      onOpenChange={handleOpenChange}
      title={options.title}
      description={options.description}
      type={options.type}
      confirmText={options.confirmText}
      cancelText={options.cancelText}
      onConfirm={handleConfirm}
    />
  ), [open, options, handleOpenChange, handleConfirm])

  return { confirm, ConfirmDialog: ConfirmDialogComponent }
}
