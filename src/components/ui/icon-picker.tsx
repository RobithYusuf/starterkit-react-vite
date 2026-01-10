import { useState, useEffect, useMemo } from 'react';
import * as LucideIcons from 'lucide-react';
import { Check, ChevronsUpDown, Search } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';

// Popular icons untuk game/ecommerce
const POPULAR_ICONS = [
  'Gamepad2', 'Sword', 'Shield', 'Crown', 'Star', 'Gem', 'Coins', 'Wallet',
  'CreditCard', 'ShoppingCart', 'Package', 'Gift', 'Ticket', 'Tag', 'Percent',
  'Smartphone', 'Laptop', 'Monitor', 'Headphones', 'Wifi', 'Globe', 'Cloud',
  'Zap', 'Flame', 'Sparkles', 'Heart', 'ThumbsUp', 'Trophy', 'Medal', 'Award',
  'Users', 'User', 'UserCircle', 'Bot', 'Ghost', 'Skull', 'Cat', 'Dog',
  'Music', 'Video', 'Image', 'Camera', 'Film', 'Tv', 'Radio', 'Speaker',
  'Car', 'Plane', 'Ship', 'Rocket', 'Train', 'Bike', 'Bus',
  'Home', 'Building', 'Store', 'Warehouse', 'Factory', 'Landmark',
  'Map', 'MapPin', 'Navigation', 'Compass', 'Flag', 'Target',
  'Clock', 'Calendar', 'Timer', 'Hourglass', 'Watch', 'Alarm',
  'Mail', 'MessageSquare', 'Phone', 'Bell', 'Send', 'Inbox',
  'File', 'FileText', 'Folder', 'Archive', 'Clipboard', 'Book',
  'Settings', 'Sliders', 'Tool', 'Wrench', 'Hammer', 'Scissors',
  'Lock', 'Unlock', 'Key', 'Eye', 'EyeOff', 'Fingerprint',
  'Check', 'X', 'Plus', 'Minus', 'AlertCircle', 'Info', 'HelpCircle',
  'ChevronRight', 'ChevronDown', 'ArrowRight', 'ArrowUp', 'RefreshCw', 'RotateCw',
  'Download', 'Upload', 'Share', 'Link', 'ExternalLink', 'QrCode',
  'Sun', 'Moon', 'CloudRain', 'Snowflake', 'Wind', 'Umbrella',
  'Coffee', 'Pizza', 'Apple', 'Cake', 'IceCream', 'Cookie',
];

interface IconPickerProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export function IconPicker({ value, onChange, placeholder = 'Pilih atau ketik icon...' }: IconPickerProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');

  // Filter icons based on search
  const filteredIcons = useMemo(() => {
    if (!search) return POPULAR_ICONS;
    const lower = search.toLowerCase();
    return POPULAR_ICONS.filter(icon => icon.toLowerCase().includes(lower));
  }, [search]);

  // Get icon component dynamically
  const getIconComponent = (iconName: string) => {
    const IconComponent = (LucideIcons as Record<string, React.ComponentType<{ className?: string }>>)[iconName];
    return IconComponent || null;
  };

  const SelectedIcon = value ? getIconComponent(value) : null;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between font-normal"
        >
          <div className="flex items-center gap-2">
            {SelectedIcon ? (
              <>
                <SelectedIcon className="h-4 w-4" />
                <span>{value}</span>
              </>
            ) : (
              <span className="text-muted-foreground">{placeholder}</span>
            )}
          </div>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[320px] p-0" align="start">
        <div className="p-2 border-b">
          <div className="flex items-center gap-2">
            <Search className="h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Cari atau ketik nama icon..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-8 border-0 p-0 focus-visible:ring-0"
            />
          </div>
        </div>
        
        {/* Custom input option */}
        {search && !POPULAR_ICONS.includes(search) && (
          <div
            className="flex items-center gap-2 px-3 py-2 cursor-pointer hover:bg-accent border-b"
            onClick={() => {
              onChange(search);
              setOpen(false);
              setSearch('');
            }}
          >
            <div className="h-4 w-4 flex items-center justify-center text-muted-foreground">
              <Plus className="h-3 w-3" />
            </div>
            <span className="text-sm">Gunakan "{search}"</span>
          </div>
        )}

        {/* Icon grid */}
        <div className="max-h-[280px] overflow-y-auto p-2">
          <div className="grid grid-cols-6 gap-1">
            {filteredIcons.map((iconName) => {
              const IconComponent = getIconComponent(iconName);
              if (!IconComponent) return null;
              
              return (
                <button
                  key={iconName}
                  type="button"
                  className={cn(
                    'flex items-center justify-center p-2 rounded-md hover:bg-accent transition-colors',
                    value === iconName && 'bg-primary text-primary-foreground hover:bg-primary'
                  )}
                  onClick={() => {
                    onChange(iconName);
                    setOpen(false);
                    setSearch('');
                  }}
                  title={iconName}
                >
                  <IconComponent className="h-4 w-4" />
                </button>
              );
            })}
          </div>
          
          {filteredIcons.length === 0 && !search && (
            <p className="text-sm text-muted-foreground text-center py-4">
              Tidak ada icon
            </p>
          )}
        </div>

        {/* Footer with hint */}
        <div className="p-2 border-t bg-muted/50">
          <p className="text-xs text-muted-foreground text-center">
            Ketik nama icon dari <a href="https://lucide.dev/icons" target="_blank" rel="noopener noreferrer" className="underline">lucide.dev/icons</a>
          </p>
        </div>
      </PopoverContent>
    </Popover>
  );
}

// Import Plus for custom input
const { Plus } = LucideIcons;
