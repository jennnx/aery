import type { Id } from '@aery/backend/_generated/dataModel';
import {
  createDefaultResultsDraft,
  type ResultsLink,
  type ResultsMode,
  type ResultsModel,
} from '@aery/types';
import type { SliceSet, SliceStoreBase } from '@/feature/quizzes/editor/hooks/quiz-draft-shared';
import { mutateDraft } from '@/feature/quizzes/editor/hooks/quiz-draft-shared';

export type ResultsSliceActions = {
  setResultsMode: (mode: ResultsMode) => void;
  setResultsModel: (model: ResultsModel) => void;
  setOutputInstructions: (value: string) => void;
  setCustomInstructions: (value: string) => void;
  addLink: (link: ResultsLink) => void;
  updateLink: (id: string, field: 'description' | 'url', value: string) => void;
  removeLink: (id: string) => void;
  addImage: (storageId: Id<'_storage'>, description: string) => void;
  updateImage: (storageId: Id<'_storage'>, description: string) => void;
  removeImage: (storageId: Id<'_storage'>) => void;
  addDocument: (storageId: Id<'_storage'>, name: string) => void;
  removeDocument: (storageId: Id<'_storage'>) => void;
};

const getResultsBase = (
  results: ReturnType<typeof createDefaultResultsDraft> | undefined
): ReturnType<typeof createDefaultResultsDraft> => {
  const defaults = createDefaultResultsDraft();
  if (!results) return defaults;

  // Merge, but ensure required fields from defaults are preserved
  return {
    mode: results.mode ?? defaults.mode,
    model: results.model ?? defaults.model,
    outputInstructions: results.outputInstructions ?? defaults.outputInstructions,
    customInstructions: results.customInstructions ?? defaults.customInstructions,
    links: results.links ?? defaults.links,
    images: results.images ?? defaults.images,
    documents: results.documents ?? defaults.documents,
  };
};

export const createResultsSlice = <TState extends SliceStoreBase>(
  set: SliceSet<TState>
): ResultsSliceActions => ({
  setResultsMode: mode => {
    mutateDraft(set, (_state, draft) => {
      const base = getResultsBase(draft.results);
      draft.results = {
        ...base,
        mode,
      };
    });
  },
  setResultsModel: model => {
    mutateDraft(set, (_state, draft) => {
      const base = getResultsBase(draft.results);
      draft.results = {
        ...base,
        model,
      };
    });
  },
  setOutputInstructions: value => {
    mutateDraft(set, (_state, draft) => {
      const base = getResultsBase(draft.results);
      draft.results = {
        ...base,
        outputInstructions: value,
      };
    });
  },
  setCustomInstructions: value => {
    mutateDraft(set, (_state, draft) => {
      const base = getResultsBase(draft.results);
      draft.results = {
        ...base,
        customInstructions: value,
      };
    });
  },
  addLink: link => {
    mutateDraft(set, (_state, draft) => {
      const base = getResultsBase(draft.results);
      draft.results = {
        ...base,
        links: [...base.links, link],
      };
    });
  },
  updateLink: (id, field, value) => {
    mutateDraft(set, (_state, draft) => {
      const base = getResultsBase(draft.results);
      draft.results = {
        ...base,
        links: base.links.map(link => (link.id === id ? { ...link, [field]: value } : link)),
      };
    });
  },
  removeLink: id => {
    mutateDraft(set, (_state, draft) => {
      const base = getResultsBase(draft.results);
      draft.results = {
        ...base,
        links: base.links.filter(link => link.id !== id),
      };
    });
  },
  addImage: (storageId, description) => {
    mutateDraft(set, (_state, draft) => {
      const base = getResultsBase(draft.results);
      draft.results = {
        ...base,
        images: [...base.images, { storageId, description }],
      };
    });
  },
  updateImage: (storageId, description) => {
    mutateDraft(set, (_state, draft) => {
      const base = getResultsBase(draft.results);
      draft.results = {
        ...base,
        images: base.images.map(img =>
          img.storageId === storageId ? { ...img, description } : img
        ),
      };
    });
  },
  removeImage: storageId => {
    mutateDraft(set, (_state, draft) => {
      const base = getResultsBase(draft.results);
      draft.results = {
        ...base,
        images: base.images.filter(img => img.storageId !== storageId),
      };
    });
  },
  addDocument: (storageId, name) => {
    mutateDraft(set, (_state, draft) => {
      const base = getResultsBase(draft.results);
      draft.results = {
        ...base,
        documents: [...base.documents, { storageId, name }],
      };
    });
  },
  removeDocument: storageId => {
    mutateDraft(set, (_state, draft) => {
      const base = getResultsBase(draft.results);
      draft.results = {
        ...base,
        documents: base.documents.filter(doc => doc.storageId !== storageId),
      };
    });
  },
});
