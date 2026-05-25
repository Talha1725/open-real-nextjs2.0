export interface FileUploadCardProps {
  title?: string;
  helperText?: string;
  browseText?: string;
  note?: string;
  className?: string;
  contentClassName?: string;
  iconClassName?: string;
  accept?: string;
  multiple?: boolean;
  /**
   * Callback with the raw FileList from the input/drop event.
   * This keeps the API consistent with consumers that expect a FileList.
   */
  onFilesSelected?: (files: FileList) => void;
  /**
   * Optional externally-controlled single file name to display.
   * Useful when the parent manages uploaded files.
   */
  selectedFileName?: string;
}
