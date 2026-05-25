import { OpportunityTextareaFieldProps } from "@/types/opportunity-form";

export function OpportunityTextareaField({
  label,
  required,
  placeholder = "Type here",
  rows = 4,
  error,
  ...textareaProps
}: OpportunityTextareaFieldProps) {
  return (
    <div className="flex flex-col gap-1.5 w-full">
      <label className="text-sm font-semibold text-white">
        {label}
        {required ? <span className="text-error-base">*</span> : null}
      </label>
      <textarea
        rows={rows}
        placeholder={placeholder}
        className="w-full rounded-[10px] border-[1.5px] border-border-input bg-input-bg hover:border-border-input-hover focus:border-border-focus focus:outline-none focus:ring-2 focus:ring-border-focus/20 text-sm text-white placeholder:text-txt-placeholder px-4 py-3 resize-none"
        {...textareaProps}
      />
      {error && (
        <p className="mt-1 text-xs text-error-base">
          {error}
        </p>
      )}
    </div>
  );
}
