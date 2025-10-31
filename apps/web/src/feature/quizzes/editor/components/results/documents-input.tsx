import { Button } from '@aery/ui/components/button';
import { cn } from '@aery/ui/lib/utils';
import { FileText, Trash2, Upload } from 'lucide-react';
import { useCallback, useState } from 'react';
import { type FileRejection, useDropzone } from 'react-dropzone';

const MAX_DOCUMENTS = 10;

interface DocumentFile {
  id: string;
  file: File;
}

export function DocumentsInput() {
  const [documents, setDocuments] = useState<DocumentFile[]>([]);
  const [error, setError] = useState<string | null>(null);

  const handleDrop = useCallback(
    (files: File[]) => {
      setError(null);
      const remainingSlots = MAX_DOCUMENTS - documents.length;
      if (files.length > remainingSlots) {
        setError(
          `Maximum ${MAX_DOCUMENTS} documents allowed. Only ${remainingSlots} slot${remainingSlots === 1 ? '' : 's'} remaining.`
        );
        return;
      }

      const newDocuments: DocumentFile[] = files.map(file => ({
        id: crypto.randomUUID(),
        file,
      }));

      setDocuments(prev => [...prev, ...newDocuments]);
    },
    [documents.length]
  );

  const handleRemove = useCallback((id: string) => {
    setDocuments(prev => prev.filter(doc => doc.id !== id));
  }, []);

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
    disabled: documents.length >= MAX_DOCUMENTS,
  });

  // Show grid when documents exist
  if (documents.length > 0) {
    return (
      <div className="w-full space-y-3">
        <div
          {...getRootProps()}
          className={cn(
            'grid grid-cols-5 gap-3 rounded-lg p-2 transition-colors',
            isDragActive && 'bg-blue-50'
          )}
        >
          <input {...getInputProps()} />
          {documents.map(doc => (
            <DocumentCard
              key={doc.id}
              fileName={doc.file.name}
              onRemove={() => handleRemove(doc.id)}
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
              disabled={documents.length >= MAX_DOCUMENTS}
              onClick={e => {
                e.preventDefault();
                e.stopPropagation();
                open();
              }}
            >
              <Upload className="h-3.5 w-3.5" />
              Drop files here or click to add ({documents.length}/{MAX_DOCUMENTS})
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
          error && 'border-red-300 bg-red-50'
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
              {isDragActive ? 'Drop files here' : 'Drop files here or click to browse'}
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
