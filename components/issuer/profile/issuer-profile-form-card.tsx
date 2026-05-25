import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { SelectOption } from "@/types/components";

interface IssuerProfileFormCardProps {
  title: string;
  fields: string[];
  showSaveButton?: boolean;
  values?: Record<string, string>;
  loading?: boolean;
  readOnly?: boolean;
  readOnlyFields?: string[];
  selectFieldOptions?: Record<string, SelectOption[]>;
  onFieldChange?: (field: string, value: string) => void;
  onSave?: () => void;
  saveLoading?: boolean;
}

export function IssuerProfileFormCard({
  title,
  fields,
  showSaveButton = false,
  values,
  loading = false,
  readOnly = true,
  readOnlyFields,
  selectFieldOptions,
  onFieldChange,
  onSave,
  saveLoading = false,
}: IssuerProfileFormCardProps) {
  return (
    <div className="rounded-2xl border border-border-subtle bg-card p-4 md:p-5 h-fit">
      <h2 className="font-semibold text-white mb-5">{title}</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {fields.map((field) => {
          const isReadOnly = readOnly || Boolean(readOnlyFields?.includes(field));
          const selectOptions = selectFieldOptions?.[field];

          if (selectOptions) {
            return (
              <Select
                key={field}
                label={field}
                required={!isReadOnly}
                placeholder={loading ? "Loading..." : "Select"}
                options={selectOptions}
                value={values?.[field] ?? ""}
                onChange={(value) => onFieldChange?.(field, value)}
                containerClassName={isReadOnly ? "opacity-70 pointer-events-none" : undefined}
              />
            );
          }

          return (
            <Input
              key={field}
              label={field}
              className="bg-white/20"
              value={values?.[field] ?? ""}
              readOnly={isReadOnly}
              disabled={isReadOnly}
              onChange={(event) => onFieldChange?.(field, event.target.value)}
              placeholder={loading ? "Loading..." : "—"}
            />
          );
        })}
      </div>

      {showSaveButton ? (
        <div className="mt-5">
          <Button
            variant="primary"
            className="rounded-xl px-6"
            onClick={onSave}
            loading={saveLoading}
          >
            Save Changes
          </Button>
        </div>
      ) : null}
    </div>
  );
}
