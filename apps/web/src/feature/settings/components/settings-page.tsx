import { Tabs, TabsList, TabsTrigger } from '@aery/ui/components/tabs';
import { Outlet, useLocation, useNavigate } from 'react-router';
import { UniversalMainPadding } from '@/components/common/universal-main-padding';

export default function SettingsPage() {
  const location = useLocation();
  const navigate = useNavigate();

  const current = (() => {
    if (location.pathname.startsWith('/settings/integrations'))
      return 'integrations';
    if (location.pathname.startsWith('/settings/billing')) return 'billing';
    return 'profile';
  })();

  return (
    <UniversalMainPadding>
      <div>
        <h1 className="text-xl font-semibold">Settings</h1>
        <div className="mt-4">
          <Tabs
            value={current}
            onValueChange={val => navigate(`/settings/${val}`)}
          >
            <TabsList>
              <TabsTrigger value="profile">Profile</TabsTrigger>
              <TabsTrigger value="integrations">Integrations</TabsTrigger>
              <TabsTrigger value="billing">Billing</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        <div className="mt-6">
          <Outlet />
        </div>
      </div>
    </UniversalMainPadding>
  );
}
