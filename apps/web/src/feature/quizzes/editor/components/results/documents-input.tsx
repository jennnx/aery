import { api } from '@aery/backend/_generated/api';
import type { Id } from '@aery/backend/_generated/dataModel';
import { Button } from '@aery/ui/components/button';
import { toast } from '@aery/ui/components/sonner';
import { cn } from '@aery/ui/lib/utils';
import { useAction, useMutation } from 'convex/react';
import { FileText, Trash2, Upload } from 'lucide-react';
import { useCallback, useState } from 'react';
import { type FileRejection, useDropzone } from 'react-dropzone';
import { z } from 'zod';
import { useQuizDraftStore } from '@/feature/quizzes/editor/hooks/use-quiz-draft-store';

const MAX_DOCUMENTS = 10;

export function DocumentsInput() {
  const documents = useQuizDraftStore(s => s.draft?.results?.documents ?? []);
  const quizId = useQuizDraftStore(s => s.quizId);
  const addDocumentAction = useQuizDraftStore(s => s.addDocument);
  const removeDocumentAction = useQuizDraftStore(s => s.removeDocument);
  const generateUploadUrl = useMutation(api.uploads.generateUploadUrl);
  const deleteFile = useMutation(api.uploads.deleteFile);
  const ingestDocument = useAction(api.rag_uploads.ingestUploadedDocument);

  const [uploadingCount, setUploadingCount] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const handleDrop = useCallback(
    async (files: File[]) => {
      setError(null);
      if (!quizId) {
        toast.error('Missing quiz context. Please reload and try again.');
        return;
      }
      const remainingSlots = MAX_DOCUMENTS - documents.length;
      if (files.length > remainingSlots) {
        setError(
          `Maximum ${MAX_DOCUMENTS} documents allowed. Only ${remainingSlots} slot${remainingSlots === 1 ? '' : 's'} remaining.`
        );
        return;
      }

      // Upload each file
      for (const file of files) {
        setUploadingCount(prev => prev + 1);
        try {
          // Upload to storage
          const url = await generateUploadUrl({});
          const res = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': file.type || 'application/octet-stream' },
            body: file,
          });

          if (!res.ok) {
            throw new Error(`Upload failed (${res.status})`);
          }

          const json = await res.json();
          const parsed = z.object({ storageId: z.string() }).safeParse(json);

          if (!parsed.success) {
            throw new Error('Upload succeeded but response format is invalid');
          }

          const storageId = parsed.data.storageId as Id<'_storage'>;

          // Add to store
          addDocumentAction(storageId, file.name);

          // Kick off RAG ingestion synchronously; on failure we clean up immediately
          try {
            await ingestDocument({
              quizId,
              storageId,
              fileName: file.name,
              mimeType: file.type || undefined,
            });
            toast.success(`${file.name} uploaded and indexed`);
          } catch (ingestErr) {
            console.error('Ingest error:', ingestErr);
            // Best-effort: delete storage and remove from draft
            try {
              await deleteFile({ storageId });
            } catch {}
            removeDocumentAction(storageId);
            toast.error(`Failed to process ${file.name}. It was removed.`);
          }
        } catch (error) {
          console.error('Upload error:', error);
          toast.error(`Failed to upload ${file.name}. Please try again.`);
        } finally {
          setUploadingCount(prev => prev - 1);
        }
      }
    },
    [
      documents.length,
      generateUploadUrl,
      addDocumentAction,
      ingestDocument,
      deleteFile,
      removeDocumentAction,
      quizId,
    ]
  );

  const handleRemove = useCallback(
    async (storageId: Id<'_storage'>) => {
      try {
        // Delete file from storage first
        await deleteFile({ storageId });
        // Then remove from store
        removeDocumentAction(storageId);
      } catch (error) {
        console.error('Failed to delete file:', error);
        toast.error('Failed to delete file. Please try again.');
      }
    },
    [deleteFile, removeDocumentAction]
  );

  const handleRejected = useCallback((rejections: FileRejection[]) => {
    if (rejections.length === 0) return;
    const first = rejections[0];
    if (!first) return;
    const { errors } = first;
    if (!errors || errors.length === 0) {
      setError('File was not accepted.');
      return;
    }
    const codes = errors.map(({ code }) => code);
    if (codes.includes('file-too-large')) {
      setError('File is too large.');
    } else if (codes.includes('file-invalid-type')) {
      setError('Unsupported file type.');
    } else {
      setError('File was not accepted.');
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    onDrop: handleDrop,
    onDropRejected: handleRejected,
    accept: {
      'application/pdf': ['.pdf'],
      'application/msword': ['.doc'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'text/plain': ['.txt'],
      'text/markdown': ['.md'],
    },
    maxSize: 10 * 1024 * 1024, // 10 MB
    multiple: true,
    disabled: documents.length >= MAX_DOCUMENTS || uploadingCount > 0,
  });

  // Show grid when documents exist
  if (documents.length > 0) {
    return (
      <div className="w-full space-y-3">
        <div
          {...getRootProps()}
          className={cn(
            'grid grid-cols-5 gap-3 rounded-lg p-2 transition-colors',
            isDragActive && 'bg-blue-50',
            (documents.length >= MAX_DOCUMENTS || uploadingCount > 0) &&
              'opacity-50 cursor-not-allowed'
          )}
        >
          <input {...getInputProps()} />
          {documents.map(doc => (
            <DocumentCard
              key={doc.storageId}
              fileName={doc.name}
              onRemove={() => handleRemove(doc.storageId)}
              isDragActive={isDragActive}
            />
          ))}
        </div>
        {documents.length < MAX_DOCUMENTS && (
          <div className="w-full">
            <Button
              variant="outline"
              size="sm"
              type="button"
              className="w-full gap-1.5"
              disabled={documents.length >= MAX_DOCUMENTS || uploadingCount > 0}
              onClick={e => {
                e.preventDefault();
                e.stopPropagation();
                open();
              }}
            >
              <Upload className="h-3.5 w-3.5" />
              {uploadingCount > 0
                ? `Uploading... (${uploadingCount})`
                : `Drop files here or click to add (${documents.length}/${MAX_DOCUMENTS})`}
            </Button>
          </div>
        )}
        {error && (
          <p className="text-sm text-red-600" role="alert">
            {error}
          </p>
        )}
      </div>
    );
  }

  // Show dropzone when no documents
  return (
    <div className="w-full">
      <div
        {...getRootProps()}
        className={cn(
          'flex cursor-pointer flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed p-8 transition-colors',
          isDragActive
            ? 'border-blue-500 bg-blue-50'
            : 'border-slate-300 bg-slate-50 hover:border-slate-400 hover:bg-slate-100',
          error && 'border-red-300 bg-red-50',
          uploadingCount > 0 && 'opacity-50 cursor-not-allowed'
        )}
      >
        <input {...getInputProps()} />
        <div className="flex flex-col items-center gap-2">
          {isDragActive ? (
            <Upload className="h-8 w-8 text-blue-500" />
          ) : (
            <FileText className="h-8 w-8 text-slate-400" />
          )}
          <div className="text-center">
            <p className="text-sm font-medium text-slate-900">
              {uploadingCount > 0
                ? `Uploading... (${uploadingCount})`
                : isDragActive
                  ? 'Drop files here'
                  : 'Drop files here or click to browse'}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              PDF, DOC, DOCX, TXT, or MD · up to 10 MB each · max {MAX_DOCUMENTS} files
            </p>
          </div>
        </div>
      </div>
      {error && (
        <p className="mt-2 text-sm text-red-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

function DocumentCard({
  fileName,
  onRemove,
  isDragActive,
}: {
  fileName: string;
  onRemove: () => void;
  isDragActive: boolean;
}) {
  return (
    <div
      className={cn(
        'group relative flex aspect-square flex-col items-center justify-center gap-2 rounded-lg border bg-white p-3 shadow-sm transition-all',
        isDragActive
          ? 'border-blue-400 bg-blue-50/50'
          : 'border-slate-200 hover:border-slate-300 hover:shadow-md'
      )}
    >
      <FileText className="h-8 w-8 text-slate-400" />
      <p
        className="line-clamp-2 w-full overflow-hidden text-center text-xs font-medium text-slate-900"
        title={fileName}
      >
        {fileName}
      </p>
      <button
        type="button"
        onClick={e => {
          e.stopPropagation();
          onRemove();
        }}
        className="absolute top-1.5 right-1.5 hidden rounded-full bg-black/60 p-1 text-white shadow-sm transition hover:bg-black/80 group-hover:flex"
        aria-label={`Remove ${fileName}`}
      >
        <Trash2 className="h-3 w-3" />
      </button>
    </div>
  );
}
