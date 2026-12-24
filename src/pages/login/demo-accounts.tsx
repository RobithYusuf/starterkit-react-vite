import { Button } from '@/components/ui/button';
import { DEMO_PASSWORD } from '@/providers/auth/demo';

const DEMO_ACCOUNTS = [
  { label: 'Super admin', email: 'admin@example.com' },
  { label: 'Admin', email: 'manager@example.com' },
  { label: 'Editor', email: 'editor@example.com' },
  { label: 'User', email: 'user@example.com' },
];

interface DemoAccountsProps {
  onSelect: (credentials: { email: string; password: string }) => void;
}

export function DemoAccounts({ onSelect }: DemoAccountsProps) {
  return (
    <section aria-labelledby="demo-accounts" className="mt-6 border-t pt-4">
      <h2 id="demo-accounts" className="text-sm font-medium">
        Demo accounts
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Choose a role to fill in the form. The password is always “{DEMO_PASSWORD}”.
      </p>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
        {DEMO_ACCOUNTS.map(({ label, email }) => (
          <li key={email}>
            <Button
              type="button"
              variant="outline"
              className="h-auto w-full flex-col items-start gap-0 px-3 py-2"
              onClick={() => onSelect({ email, password: DEMO_PASSWORD })}
            >
              <span>{label}</span>
              <span className="text-xs font-normal text-muted-foreground">{email}</span>
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
