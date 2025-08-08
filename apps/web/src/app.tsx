import Spinner from "./pages/spinner";
import AuthenticatedRoutes from "./routes/authenticated-routes";
import { useAuthState } from "./hooks/use-auth-state";
import "./index.css";
import { useAuth } from "@workos-inc/authkit-react";
import { useEffect } from "react";
import { Toaster } from "@workspace/ui/components/sonner";

function App() {
  const { isLoading, isAuthenticated } = useAuthState();
  const { signIn } = useAuth();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      signIn();
    }
  }, [isLoading, isAuthenticated, signIn]);

  // Non-authenticated routes (loading/intermediary states)
  if (isLoading || !isAuthenticated) {
    return <Spinner />;
  }

  // Authenticated routes
  return (
    <>
      <Toaster richColors position="top-center" />
      <AuthenticatedRoutes />
    </>
  );
}

export default App;
