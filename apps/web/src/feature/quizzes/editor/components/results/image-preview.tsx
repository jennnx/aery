import type { Id } from '@aery/backend/_generated/dataModel';
import { useStorageUrl } from '@/hooks/use-storage-url';

export function ImagePreview({ storageId }: { storageId: Id<'_storage'> }) {
  const url = useStorageUrl(storageId);

  return (
    <div className="h-16 w-16 overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
      {url ? (
        <img src={url} alt="" className="h-full w-full object-contain" />
      ) : (
        <div className="flex h-full w-full items-center justify-center">
          <span className="text-[10px] text-slate-400">Loading</span>
        </div>
      )}
    </div>
  );
}
