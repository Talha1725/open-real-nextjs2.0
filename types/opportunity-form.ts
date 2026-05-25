import type React from "react";

export interface OpportunityFormOption {
  value: string;
  label: string;
}

export interface OpportunityDocumentField {
  key: string;
  label: string;
  required?: boolean;
  optionalLabel?: string;
}

export interface OpportunityTextareaFieldProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  required?: boolean;
  error?: string;
}

export interface OpportunityDocumentUploadFieldProps {
  label: string;
  required?: boolean;
  optionalLabel?: string;
  onFilesSelected?: (files: FileList) => void;
  fileName?: string;
  error?: string;
}
