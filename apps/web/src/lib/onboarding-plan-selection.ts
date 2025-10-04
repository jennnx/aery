export type PlanTierId = 'launch' | 'pro' | 'scale';
export type PlanInterval = 'month' | 'year';

export type PlanSelection = {
  plan: PlanTierId;
  interval: PlanInterval;
};

const STORAGE_KEY = 'aery:pending-plan-selection';

const VALID_PLANS: ReadonlyArray<PlanTierId> = ['launch', 'pro', 'scale'];

function normalizePlan(value: string | null | undefined): PlanTierId | null {
  if (!value) return null;
  const lower = value.toLowerCase();
  return (VALID_PLANS as readonly string[]).includes(lower)
    ? (lower as PlanTierId)
    : null;
}

function normalizeInterval(
  value: string | null | undefined
): PlanInterval | null {
  if (!value) return null;
  const lower = value.toLowerCase();
  if (lower === 'month' || lower === 'monthly') {
    return 'month';
  }
  if (lower === 'year' || lower === 'yearly' || lower === 'annual') {
    return 'year';
  }
  return null;
}

function isPlanSelection(value: unknown): value is PlanSelection {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<PlanSelection>;
  return (
    normalizePlan(candidate.plan as string | null | undefined) !== null &&
    normalizeInterval(candidate.interval as string | null | undefined) !== null
  );
}

function withWindowStorage<T>(fn: (storage: Storage) => T): T | null {
  if (typeof window === 'undefined') return null;
  try {
    return fn(window.sessionStorage);
  } catch {
    return null;
  }
}

export function parsePlanSelectionFromSearch(
  search: string
): PlanSelection | null {
  if (!search) return null;

  let params: URLSearchParams;
  try {
    params = new URLSearchParams(search);
  } catch {
    return null;
  }

  const plan = normalizePlan(params.get('plan'));
  const interval = normalizeInterval(params.get('interval'));

  if (!plan || !interval) return null;
  return { plan, interval } satisfies PlanSelection;
}

export function parsePlanSelectionFromState(
  state: Record<string, unknown> | null | undefined
): PlanSelection | null {
  if (!state) return null;

  const directPlan = normalizePlan(
    state.onboardingPlan as string | null | undefined
  );
  const directInterval = normalizeInterval(
    state.onboardingInterval as string | null | undefined
  );

  if (directPlan && directInterval) {
    return {
      plan: directPlan,
      interval: directInterval,
    } satisfies PlanSelection;
  }

  const nested = state.onboarding as
    | { plan?: string | null; interval?: string | null }
    | undefined;
  if (!nested) return null;

  const nestedPlan = normalizePlan(nested.plan);
  const nestedInterval = normalizeInterval(nested.interval);
  if (!nestedPlan || !nestedInterval) return null;

  return { plan: nestedPlan, interval: nestedInterval } satisfies PlanSelection;
}

export function storePendingPlanSelection(selection: PlanSelection): void {
  withWindowStorage(storage => {
    storage.setItem(STORAGE_KEY, JSON.stringify(selection));
    return null;
  });
}

export function peekPendingPlanSelection(): PlanSelection | null {
  const raw = withWindowStorage(storage => storage.getItem(STORAGE_KEY));
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (isPlanSelection(parsed)) {
      const plan = normalizePlan((parsed as PlanSelection).plan);
      const interval = normalizeInterval((parsed as PlanSelection).interval);
      if (plan && interval) {
        return { plan, interval };
      }
    }
  } catch {
    // ignore malformed data
  }
  return null;
}

export function consumePendingPlanSelection(): PlanSelection | null {
  const selection = peekPendingPlanSelection();
  if (selection) {
    clearPendingPlanSelection();
  }
  return selection;
}

export function clearPendingPlanSelection(): void {
  withWindowStorage(storage => {
    storage.removeItem(STORAGE_KEY);
    return null;
  });
}
