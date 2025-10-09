import { AnimatePresence, motion } from 'motion/react';
import { useEffect } from 'react';
import { useEditorStore } from '@/feature/quizzes/editor/hooks/use-editor-store';
import { useLocalWorkbenchOpen } from '@/feature/quizzes/editor/hooks/use-local-workbench-open';
import { ContextChooser } from './context-chooser.tsx';
import { WorkbenchChat } from './workbench-chat.tsx';
import { WorkbenchHeader } from './workbench-header.tsx';

export function WorkbenchPanel() {
  const [localOpen, setLocalOpen] = useLocalWorkbenchOpen();
  const storeOpen = useEditorStore(s => s.isWorkbenchOpen);
  const setStoreOpen = useEditorStore(s => s.toggleWorkbench);

  // Sync localStorage to store on mount
  useEffect(() => {
    if (localOpen !== storeOpen) {
      // Toggle store to match local if mismatch
      setStoreOpen();
    }
  }, [localOpen, storeOpen, setStoreOpen]);

  // Sync store changes back to localStorage
  useEffect(() => {
    setLocalOpen(storeOpen);
  }, [storeOpen, setLocalOpen]);

  const isOpen = storeOpen; // Use store for rendering to keep consistent with toggle

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, x: '100%' }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: '100%' }}
          transition={{ duration: 0.2, ease: 'easeInOut' }}
          className="border-border relative z-10 ml-4 flex h-full flex-col rounded-xl border bg-white/95 shadow-lg backdrop-blur"
          style={{ width: 440 }}
        >
          <div className="flex flex-1 flex-col">
            <WorkbenchHeader />
            <ContextChooser />
            <WorkbenchChat />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
