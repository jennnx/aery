import { useState, useEffect } from "react";
import type { StepData } from "@/types/onboarding.types";

/**
 * A custom hook that manages the state of a single field within a larger
 * multi-step form. It synchronizes its local state with a parent component's
 * data store.
 *
 * @template K - The key of the step data, which must be a key of `StepData`.
 * @param {K} key - The key corresponding to the data field in `StepData`.
 * @param {StepData[K]} initialValue - The initial value for the state.
 * @param {(newData: Partial<StepData>) => void} updateData - A callback function
 *   to update the parent component's data store.
 * @returns {[StepData[K], React.Dispatch<React.SetStateAction<StepData[K]>>]}
 *   A stateful value and a function to update it, similar to `useState`.
 */
export function useStepState<K extends keyof StepData>(
  key: K,
  initialValue: StepData[K],
  updateData: (newData: Partial<StepData>) => void,
) {
  const [localValue, setLocalValue] = useState(initialValue);

  useEffect(() => {
    updateData({ [key]: localValue } as Partial<StepData>);
  }, [localValue, key, updateData]);

  return [localValue, setLocalValue] as const;
}
