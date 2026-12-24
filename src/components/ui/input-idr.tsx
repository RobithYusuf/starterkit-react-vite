import {
  useLayoutEffect,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type ComponentProps,
  type FocusEvent,
} from 'react';
import { Input } from '@/components/ui/input';
import { cn, formatIDR, parseIDR } from '@/lib/utils';

interface InputIDRProps extends Omit<ComponentProps<'input'>, 'onChange' | 'value' | 'type'> {
  value: string | number;
  /** Emits whole rupiah. An empty field emits `0`. */
  onChange: (value: number) => void;
  showPrefix?: boolean;
}

/** More digits than this no longer fit in a JavaScript number. */
const MAX_DIGITS = 15;

const onlyDigits = (text: string) => text.replace(/\D/g, '');

/** Returns `null` when there is nothing to show. */
function toAmount(value: string | number): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? Math.round(value) : null;
  const text = value.trim();
  if (!text) return null;
  // APIs send decimals as "10000.00", where the dot is not a thousands separator.
  return Math.round(/^-?\d+(\.\d{1,2})?$/.test(text) ? Number(text) : parseIDR(text));
}

/** The caret goes in front of the last `digitsAfter` digits. */
function getCaretPosition(text: string, digitsAfter: number): number {
  let position = text.length;
  for (let remaining = digitsAfter; remaining > 0 && position > 0; ) {
    position -= 1;
    if (/\d/.test(text[position])) remaining -= 1;
  }
  return position;
}

function InputIDR({
  className,
  value,
  onChange,
  showPrefix = true,
  onBlur,
  onPaste,
  ...props
}: InputIDRProps) {
  // `onChange` reports an emptied field as 0. Keep it empty until the user leaves it.
  const [isCleared, setIsCleared] = useState(false);
  const [caret, setCaret] = useState<{ input: HTMLInputElement; digitsAfter: number } | null>(null);

  const amount = toAmount(value);
  const displayValue = amount === null || (isCleared && amount === 0) ? '' : formatIDR(amount);

  // Formatting moves the separators, and React would leave the caret at the end.
  useLayoutEffect(() => {
    if (!caret) return;
    const position = getCaretPosition(caret.input.value, caret.digitsAfter);
    caret.input.setSelectionRange(position, position);
  }, [caret]);

  const commit = (input: HTMLInputElement, before: string, after: string) => {
    const digits = (before + after).slice(0, MAX_DIGITS);
    setIsCleared(digits === '');
    setCaret({ input, digitsAfter: after.length });
    onChange(Number(digits));
  };

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const position = input.selectionStart ?? input.value.length;
    let before = onlyDigits(input.value.slice(0, position));
    const after = onlyDigits(input.value.slice(position));

    // Backspace on a separator would do nothing, so remove the digit in front of it.
    const { inputType } = event.nativeEvent as InputEvent;
    if (inputType === 'deleteContentBackward' && before + after === onlyDigits(displayValue)) {
      before = before.slice(0, -1);
    }
    commit(input, before, after);
  };

  const handlePaste = (event: ClipboardEvent<HTMLInputElement>) => {
    onPaste?.(event);
    const input = event.currentTarget;
    if (event.defaultPrevented || input.readOnly) return;
    event.preventDefault();
    // "10.000,50" is ten thousand, not a million: drop the cents first.
    const pasted = onlyDigits(
      event.clipboardData
        .getData('text')
        .trim()
        .replace(/[.,]\d{1,2}$/, ''),
    );
    if (!pasted) return;
    const start = input.selectionStart ?? input.value.length;
    const end = input.selectionEnd ?? start;
    commit(input, onlyDigits(input.value.slice(0, start)) + pasted, onlyDigits(input.value.slice(end)));
  };

  const handleBlur = (event: FocusEvent<HTMLInputElement>) => {
    setIsCleared(false);
    onBlur?.(event);
  };

  return (
    <div className="relative">
      {showPrefix && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground"
        >
          Rp
        </span>
      )}
      <Input
        inputMode="numeric"
        autoComplete="off"
        {...props}
        type="text"
        className={cn(showPrefix && 'pl-9', className)}
        value={displayValue}
        onChange={handleChange}
        onPaste={handlePaste}
        onBlur={handleBlur}
      />
    </div>
  );
}

export { InputIDR };
