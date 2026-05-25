import { FileUploadCard } from "@/components/common/file-upload-card";
import { OpportunityDocumentUploadFieldProps } from "@/types/opportunity-form";
import { DOCUMENT_FORMAT_HINT } from "@/lib/constants/issuer";

export function OpportunityDocumentUploadField({
  label,
  required,
  optionalLabel,
  onFilesSelected,
  fileName,
  error,
}: OpportunityDocumentUploadFieldProps) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center sm:min-h-[46px]">
        <label className="text-sm font-semibold text-white">
          {label}
          {optionalLabel ? (
            <span className="text-txt-muted font-medium italic"> ({optionalLabel})</span>
          ) : null}
          {required ? <span className="text-error-base">*</span> : null}
        </label>
      </div>
      <FileUploadCard
        className="min-h-[168px] px-4 py-8"
        multiple={false}
        accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
        note={DOCUMENT_FORMAT_HINT}
        onFilesSelected={onFilesSelected}
        selectedFileName={fileName}
      />
      {error && (
        <p className="text-xs text-error-base mt-1">
          {error}
        </p>
      )}
    </div>
  );
}
