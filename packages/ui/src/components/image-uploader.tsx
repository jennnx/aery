import * as React from 'react';
import {
  useDropzone,
  type Accept,
  type DropzoneInputProps,
  type DropzoneRootProps,
  type FileRejection,
} from 'react-dropzone';
import { cn } from '../lib/utils';
import { Loader2, X } from 'lucide-react';

type ErrorFormatter = (rejections: FileRejection[]) => string | null;

export interface ImageUploaderRenderProps {
  getRootProps: <T extends Record<string, unknown>>(
    props?: T
  ) => T & DropzoneRootProps;
  getInputProps: (props?: DropzoneInputProps) => DropzoneInputProps;
  isDragActive: boolean;
  openFileDialog: () => void;
  previewUrl: string | null;
  remoteUrl: string | null;
  displayUrl: string | null;
  uploading: boolean;
  disabled: boolean;
  remove?: () => void;
  error: string | null;
  setError: React.Dispatch<React.SetStateAction<string | null>>;
}

export interface ImageUploaderProps {
  id?: string;
  remoteUrl?: string | null;
  previewUrl?: string | null;
  disabled?: boolean;
  uploading?: boolean;
  accept?: Accept;
  maxSizeBytes?: number;
  multiple?: boolean;
  className?: string;
  aspectRatioClassName?: string;
  placeholder?: React.ReactNode;
  helpText?: React.ReactNode;
  dropLabel?: React.ReactNode;
  removeLabel?: React.ReactNode;
  errorFormatter?: ErrorFormatter;
  onSelect: (file: File) => Promise<void> | void;
  onRemove?: () => Promise<void> | void;
  onRejected?: (rejections: FileRejection[]) => void;
  children?: (renderProps: ImageUploaderRenderProps) => React.ReactNode;
}

const DEFAULT_PLACEHOLDER = (
  <div className="flex flex-col items-center gap-1 text-center">
    <span className="font-medium">Drop image</span>
    <span className="text-[11px] text-slate-500">or click to browse</span>
  </div>
);

const DEFAULT_HELP_TEXT = (
  <p className="text-[11px] text-slate-500">JPG, PNG, or WebP · up to 10 MB</p>
);

const DEFAULT_REMOVE_LABEL = 'Remove';

const DEFAULT_ERROR_FORMATTER: ErrorFormatter = rejections => {
  if (rejections.length === 0) return null;
  const first = rejections[0];
  if (!first) return null;
  const { errors } = first;
  if (!errors || errors.length === 0) return 'File was not accepted.';
  const codes = errors.map(({ code }) => code);
  if (codes.includes('file-too-large')) {
    return 'Image is too large.';
  }
  if (codes.includes('file-invalid-type')) {
    return 'Unsupported file type.';
  }
  return 'File was not accepted.';
};

export function ImageUploader({
  id,
  remoteUrl = null,
  previewUrl = null,
  disabled = false,
  uploading = false,
  accept,
  maxSizeBytes,
  multiple = false,
  className,
  aspectRatioClassName = 'aspect-[4/3]',
  placeholder = DEFAULT_PLACEHOLDER,
  helpText = DEFAULT_HELP_TEXT,
  dropLabel,
  removeLabel = DEFAULT_REMOVE_LABEL,
  errorFormatter = DEFAULT_ERROR_FORMATTER,
  onSelect,
  onRemove,
  onRejected,
  children,
}: ImageUploaderProps) {
  const [error, setError] = React.useState<string | null>(null);

  const handleDrop = React.useCallback(
    async (files: File[]) => {
      const file = files[0];
      if (!file) return;
      setError(null);
      await onSelect(file);
    },
    [onSelect]
  );

  const handleRejected = React.useCallback(
    (rejections: FileRejection[]) => {
      if (rejections.length === 0) return;
      if (onRejected) {
        onRejected(rejections);
      }
      const formatted = errorFormatter(rejections);
      if (formatted) {
        setError(formatted);
      }
    },
    [errorFormatter, onRejected]
  );

  const {
    getRootProps,
    getInputProps,
    isDragActive,
    open: openFileDialog,
  } = useDropzone({
    onDrop: handleDrop,
    onDropRejected: handleRejected,
    disabled: disabled || uploading,
    accept,
    maxSize: maxSizeBytes,
    multiple,
  });

  const displayUrl = previewUrl ?? remoteUrl ?? null;
  const showRemove = Boolean(onRemove) && Boolean(displayUrl);
  const showBottomRemove =
    showRemove && removeLabel !== null && removeLabel !== false;

  const renderProps: ImageUploaderRenderProps = React.useMemo(
    () => ({
      getRootProps: props => getRootProps(props),
      getInputProps: props => getInputProps({ ...props, id }),
      isDragActive,
      openFileDialog,
      previewUrl,
      remoteUrl,
      displayUrl,
      uploading,
      disabled: disabled || uploading,
      remove: onRemove
        ? () => {
            void onRemove();
          }
        : undefined,
      error,
      setError,
    }),
    [
      getRootProps,
      getInputProps,
      id,
      isDragActive,
      openFileDialog,
      previewUrl,
      remoteUrl,
      displayUrl,
      uploading,
      disabled,
      onRemove,
      error,
    ]
  );

  if (typeof children === 'function') {
    return <>{children(renderProps)}</>;
  }

  return (
    <div className={cn('space-y-2', className)}>
      <div
        {...getRootProps({
          className: cn(
            'group relative flex cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-dashed text-xs transition',
            aspectRatioClassName,
            isDragActive
              ? 'border-primary bg-primary/5 text-primary'
              : 'border-slate-300 bg-slate-50/60 text-slate-500 hover:border-slate-400 hover:bg-slate-100',
            (disabled || uploading) && 'cursor-not-allowed opacity-60'
          ),
        })}
      >
        <input {...getInputProps({ id })} />
        {displayUrl ? (
          <img src={displayUrl} alt="" className="h-full w-full object-cover" />
        ) : dropLabel ? (
          <div className="flex flex-col items-center gap-1 text-center">
            {dropLabel}
          </div>
        ) : (
          placeholder
        )}
        {showRemove ? (
          <button
            type="button"
            onClick={event => {
              event.stopPropagation();
              void onRemove?.();
            }}
            className={cn(
              'absolute top-2 right-2 hidden rounded-full bg-black/30 p-1 text-white shadow-sm transition group-hover:flex',
              'cursor-pointer hover:bg-black/70'
            )}
            aria-label={
              typeof removeLabel === 'string' ? removeLabel : 'Remove image'
            }
          >
            <X className="h-4 w-4" />
          </button>
        ) : null}
        {uploading ? (
          <div className="absolute inset-0 flex items-center justify-center bg-black/40">
            <Loader2 className="h-6 w-6 animate-spin text-white" />
          </div>
        ) : null}
      </div>
      {error ? (
        <p className="text-[11px] text-rose-600">{error}</p>
      ) : helpText ? (
        typeof helpText === 'string' ? (
          <p className="text-[11px] text-slate-500">{helpText}</p>
        ) : (
          helpText
        )
      ) : null}
      {showBottomRemove ? (
        <button
          type="button"
          className="text-[11px] text-slate-600 transition hover:text-slate-900"
          onClick={() => {
            void onRemove?.();
          }}
        >
          {removeLabel}
        </button>
      ) : null}
    </div>
  );
}
