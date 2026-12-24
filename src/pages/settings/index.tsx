import { Settings } from 'lucide-react';
import { useSearchParams } from 'react-router';
import { PageHeader } from '@/components/page-header';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AppearanceTab } from './appearance-tab';
import { EmailTab } from './email-tab';
import { GeneralTab } from './general-tab';
import { NotificationsTab } from './notifications-tab';
import { SettingsGroup } from './settings-group';

const TABS = [
  {
    value: 'general',
    label: 'General',
    content: (
      <SettingsGroup id="general">
        {(settings, canUpdate) => <GeneralTab settings={settings} canUpdate={canUpdate} />}
      </SettingsGroup>
    ),
  },
  {
    value: 'appearance',
    label: 'Appearance',
    content: (
      <SettingsGroup id="general">
        {(settings, canUpdate) => <AppearanceTab settings={settings} canUpdate={canUpdate} />}
      </SettingsGroup>
    ),
  },
  {
    value: 'email',
    label: 'Email',
    content: (
      <SettingsGroup id="mail">
        {(settings, canUpdate) => <EmailTab settings={settings} canUpdate={canUpdate} />}
      </SettingsGroup>
    ),
  },
  {
    value: 'notifications',
    label: 'Notifications',
    content: (
      <SettingsGroup id="notifications">
        {(settings, canUpdate) => <NotificationsTab settings={settings} canUpdate={canUpdate} />}
      </SettingsGroup>
    ),
  },
];

export default function SettingsPage() {
  const [params, setParams] = useSearchParams();
  const requested = params.get('tab');
  const current = TABS.some(({ value }) => value === requested) ? String(requested) : 'general';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Manage how this application looks and behaves."
        icon={Settings}
      />
      <Tabs value={current} onValueChange={(tab) => setParams({ tab }, { replace: true })}>
        <div className="overflow-x-auto">
          <TabsList>
            {TABS.map(({ value, label }) => (
              <TabsTrigger key={value} value={value}>
                {label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
        {TABS.map(({ value, content }) => (
          // Hidden instead of unmounted, so switching tabs keeps unsaved edits.
          <TabsContent key={value} value={value} forceMount hidden={value !== current}>
            {content}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
