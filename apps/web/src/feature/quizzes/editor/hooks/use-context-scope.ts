import { create } from 'zustand';

export type ContextScope = 'current' | 'entire';

type ContextScopeState = {
  contextScope: ContextScope;
};

type ContextScopeActions = {
  setContextScope: (scope: ContextScope) => void;
};

export type ContextScopeStore = ContextScopeState & ContextScopeActions;

export const useContextScope = create<ContextScopeStore>(set => ({
  contextScope: 'current',
  setContextScope: scope => set({ contextScope: scope }),
}));
