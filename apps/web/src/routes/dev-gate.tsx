import { Outlet } from 'react-router';

/**
 * DEV-only gate - renders child routes in development, blocks in production.
 * Used for /test/* routes that should only exist in development.
 */
export default function DevGate() {
  // In production, return a 404-style message
  if (import.meta.env.PROD) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="text-center">
          <h1 className="text-4xl font-bold">404</h1>
          <p className="mt-2 text-muted-foreground">Page not found</p>
        </div>
      </div>
    );
  }

  // In development, render child routes
  return <Outlet />;
}
