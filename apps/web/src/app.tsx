import Spinner from "./pages/spinner";
import AuthenticatedRoutes from "./routes/authenticated-routes";
import { useAuthState } from "./hooks/use-auth-state";
import "./index.css";
import { useAuth } from "@workos-inc/authkit-react";
import { useEffect, useState } from "react";
import { Toaster } from "@aery/ui/components/sonner";
import { TooltipProvider } from "@aery/ui/components/tooltip";

function DebugAuthPanel({ authState }: { authState: Record<string, unknown> }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="fixed top-2 right-2 z-50">
      <button
        className="bg-gray-800 text-white px-3 py-1 rounded shadow hover:bg-gray-700 text-xs"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="debug-auth-panel"
      >
        {open ? "Hide" : "Show"} AuthState
      </button>
      {open && (
        <div
          id="debug-auth-panel"
          className="mt-2 bg-white border border-gray-300 rounded shadow-lg p-2 max-w-xs max-h-96 overflow-auto text-xs"
        >
          <pre className="whitespace-pre-wrap break-all">
            {JSON.stringify(authState, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}

function App() {
  const { isLoading, isAuthenticated, ...rest } = useAuthState();
  const { signIn, isLoading: workosLoading, user: workosUser } = useAuth();

  // Only trigger WorkOS sign-in if WorkOS itself reports unauthenticated
  useEffect(() => {
    if (!workosLoading && !workosUser) {
      signIn();
    }
  }, [workosLoading, workosUser, signIn]);

  // Non-authenticated routes (loading/intermediary states)
  if (isLoading || !isAuthenticated) {
    return <Spinner />;
  }

  // Authenticated routes
  return (
    <TooltipProvider>
      <DebugAuthPanel authState={{ isLoading, isAuthenticated, ...rest }} />
      <Toaster richColors position="top-center" />
      <AuthenticatedRoutes />
    </TooltipProvider>
  );
}

export default App;
