import { useAuth } from '@workos-inc/authkit-react';
import { Outlet } from 'react-router';

/**
 * Admin-only gate - renders child routes for authenticated users.
 * The actual admin authorization is handled by backend queries/actions
 * which check against the ADMIN_EMAILS env var.
 *
 * This gate just ensures the user is logged in before showing the admin UI.
 */
export default function AdminGate() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="text-muted-foreground">Loading...</div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="text-center">
          <h1 className="text-4xl font-bold">403</h1>
          <p className="mt-2 text-muted-foreground">Access denied</p>
        </div>
      </div>
    );
  }

  return <Outlet />;
}
