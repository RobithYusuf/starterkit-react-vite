import { createElement, useState, type ComponentProps } from 'react';
import { Command } from 'cmdk';
import { Check, ChevronsUpDown, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getIcon, ICONS } from '@/components/ui/icons';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

type IconPickerProps = Pick<
  ComponentProps<'button'>,
  'id' | 'disabled' | 'aria-label' | 'aria-invalid' | 'aria-describedby' | 'aria-required'
> & {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
};

export function IconPicker({
  value,
  onChange,
  placeholder = 'Choose an icon',
  id,
  // With an id, a `<label>` is expected to name the control.
  'aria-label': ariaLabel = id ? undefined : placeholder,
  ...props
}: IconPickerProps) {
  const [open, setOpen] = useState(false);
  const selectedIcon = getIcon(value);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          {...props}
          id={id}
          type="button"
          variant="outline"
          role="combobox"
          aria-label={ariaLabel}
          aria-expanded={open}
          className="w-full justify-between font-normal aria-invalid:border-destructive"
        >
          {selectedIcon ? (
            <span className="flex min-w-0 items-center gap-2">
              {createElement(selectedIcon)}
              <span className="truncate">{value}</span>
            </span>
          ) : (
            <span className="truncate text-muted-foreground">{placeholder}</span>
          )}
          <ChevronsUpDown className="opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-72 p-0" align="start">
        <Command label="Icons" defaultValue={value}>
          <div className="flex items-center gap-2 border-b px-3">
            <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
            <Command.Input
              placeholder="Search icons..."
              className="h-10 w-full bg-transparent text-base outline-none placeholder:text-muted-foreground md:text-sm"
            />
          </div>
          <Command.List className="max-h-64 overflow-y-auto p-1">
            <Command.Empty className="py-6 text-center text-sm text-muted-foreground">
              No icons found.
            </Command.Empty>
            {Object.entries(ICONS).map(([name, Icon]) => (
              <Command.Item
                key={name}
                value={name}
                onSelect={() => {
                  onChange(name);
                  setOpen(false);
                }}
                className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground"
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{name}</span>
                {name === value && (
                  <>
                    <Check className="ml-auto h-4 w-4 shrink-0" />
                    <span className="sr-only">(current)</span>
                  </>
                )}
              </Command.Item>
            ))}
          </Command.List>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
