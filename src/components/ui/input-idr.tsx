import * as React from 'react';
import { Input } from '@/components/ui/input';
import { formatIDR, parseIDR } from '@/lib/utils';
import { cn } from '@/lib/utils';

interface InputIDRProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> {
  value: string | number;
  onChange: (value: number) => void;
  showPrefix?: boolean;
}

const InputIDR = React.forwardRef<HTMLInputElement, InputIDRProps>(
  ({ className, value, onChange, showPrefix = true, ...props }, ref) => {
    const [displayValue, setDisplayValue] = React.useState('');

    React.useEffect(() => {
      const numValue = typeof value === 'string' ? parseIDR(value) : value;
      if (numValue === 0 || isNaN(numValue)) {
        setDisplayValue('');
      } else {
        setDisplayValue(formatIDR(numValue));
      }
    }, [value]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const input = e.target.value;
      // Remove all non-digits
      const digits = input.replace(/\D/g, '');
      
      if (!digits) {
        setDisplayValue('');
        onChange(0);
        return;
      }

      const numValue = parseInt(digits, 10);
      setDisplayValue(formatIDR(numValue));
      onChange(numValue);
    };

    return (
      <div className="relative">
        {showPrefix && (
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">
            Rp
          </span>
        )}
        <Input
          ref={ref}
          type="text"
          inputMode="numeric"
          className={cn(showPrefix && 'pl-9', className)}
          value={displayValue}
          onChange={handleChange}
          {...props}
        />
      </div>
    );
  }
);

InputIDR.displayName = 'InputIDR';

export { InputIDR };
