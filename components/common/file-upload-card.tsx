"use client";

import { useRef, useState } from "react";
import { Upload, FileText, Image as ImageIcon, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { FileUploadCardProps } from "@/types/upload";

export function FileUploadCard({
  title = "Upload documents",
  helperText = "Drag & Drop your file or",
  browseText = "Browse files",
  note,
  className,
  contentClassName,
  iconClassName,
  accept,
  multiple = true,
  onFilesSelected,
  selectedFileName,
}: FileUploadCardProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;

    const parsedFiles = Array.from(files);
    setSelectedFiles(parsedFiles);

    if (onFilesSelected) {
      onFilesSelected(files);
    }
  };

  const handleBrowse = () => {
    inputRef.current?.click();
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    handleFiles(event.dataTransfer.files);
  };

  const handleRemove = (index: number) => {
    const updated = selectedFiles.filter((_, i) => i !== index);
    setSelectedFiles(updated);

    if (onFilesSelected) {
      const dt = new DataTransfer();
      updated.forEach((file) => dt.items.add(file));
      onFilesSelected(dt.files);
    }
  };

  const hasLocalFiles = selectedFiles.length > 0;
  const displayNames =
    hasLocalFiles && multiple
      ? selectedFiles.map((file) => file.name)
      : hasLocalFiles
        ? [selectedFiles[0].name]
        : selectedFileName
          ? [selectedFileName]
          : [];

  return (
    <div
      className={cn(
        "rounded-[10px] border border-border-input bg-input-bg px-6 py-10 flex flex-col items-center justify-center gap-4 text-center",
        className,
      )}
      onDragOver={(event) => {
        event.preventDefault();
        event.stopPropagation();
      }}
      onDrop={handleDrop}
    >
      <input
        ref={inputRef}
        type="file"
        className="hidden"
        accept={accept}
        multiple={multiple}
        onChange={(event) => handleFiles(event.target.files)}
      />

      <Upload className={cn("w-6 h-6 text-white/40", iconClassName)} />

      <div className={cn("space-y-3 w-full", contentClassName)}>
        <div className="space-y-1">
          <p className="text-sm font-semibold text-white">{title}</p>
          <p className="text-xs text-txt-muted font-medium">
            {helperText}{" "}
            <button
              type="button"
              onClick={handleBrowse}
              className="text-white font-semibold cursor-pointer"
            >
              {browseText}
            </button>
          </p>
          {note ? (
            <p className="text-[11px] text-white/60 font-medium">{note}</p>
          ) : null}
        </div>

        {displayNames.length > 0 && (
          <div className="flex flex-col gap-2 w-full max-w-sm mx-auto mt-2">
            {displayNames.map((name, index) => (
              <div
                key={`${name}-${index}`}
                className="flex items-center gap-2 p-2 rounded-lg bg-white/5 border border-white/10 group animate-in fade-in zoom-in-95"
              >
                <div className="w-6 h-6 rounded flex items-center justify-center bg-white/5 text-white/40">
                  {hasLocalFiles && selectedFiles[index]?.type?.startsWith("image/") ? (
                    <ImageIcon className="w-3.5 h-3.5" />
                  ) : (
                    <FileText className="w-3.5 h-3.5" />
                  )}
                </div>
                <div className="flex-1 min-w-0 text-left">
                  <p className="text-[11px] font-medium text-white truncate">{name}</p>
                </div>
                {hasLocalFiles && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRemove(index);
                    }}
                    className="w-5 h-5 rounded hover:bg-white/10 flex items-center justify-center text-white/40 hover:text-white transition-opacity"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
