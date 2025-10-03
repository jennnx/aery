import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router';

export default function SuccessPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();

  useEffect(() => {
    const timeout = setTimeout(() => {
      navigate('/settings/billing', { replace: true });
    }, 1200);
    return () => clearTimeout(timeout);
  }, [navigate, params]);

  return (
    <div className="p-6">
      <h1 className="text-xl font-semibold">Payment successful</h1>
      <p className="text-muted-foreground mt-2 text-sm">
        Your subscription is being activated. You will be redirected shortly.
      </p>
    </div>
  );
}
