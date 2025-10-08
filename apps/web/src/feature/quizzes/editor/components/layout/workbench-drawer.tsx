import { useLocalWorkbenchOpen } from '@/feature/quizzes/editor/hooks/use-local-workbench-open';
import { useEditorStore } from '@/feature/quizzes/editor/hooks/use-editor-store';
import { useEffect } from 'react';
import { Card, CardHeader, CardTitle } from '@aery/ui/components/card';
import { motion, AnimatePresence } from 'motion/react';

export function WorkbenchPanel() {
  const [localOpen, setLocalOpen] = useLocalWorkbenchOpen();
  const storeOpen = useEditorStore(s => s.isWorkbenchOpen);
  const setStoreOpen = useEditorStore(s => s.toggleWorkbench); // Toggle flips, but we'll set directly if needed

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
          className="relative z-10 ml-4 flex h-full flex-col border-0 bg-white/95 shadow-lg backdrop-blur"
          style={{ width: 440 }}
        >
          <Card className="flex-1 flex-col border-0 bg-transparent">
            <CardHeader className="flex flex-row items-center justify-between border-b p-4">
              <CardTitle className="text-base">AI Workbench</CardTitle>
              {/* + new chat and rewind buttons will go here */}
            </CardHeader>
            <div className="flex-1 p-4">
              {/* Chat content will go here */}
              <div className="text-muted-foreground">
                Chat interface placeholder
              </div>
            </div>
          </Card>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
