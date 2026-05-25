export interface SubmitIssuerKybPayload {
  organizationName: string;
  registrationNumber: string;
  countryOfIncorporation: string;
  representativeName: string;
  representativeEmail: string;
  documentKeys: string[];
}

export interface SubmitIssuerKybResponse {
  message?: string;
  [key: string]: unknown;
}
export interface GetIssuerKybStatusResponse {
  kybStatus?: "PENDING" | "APPROVED" | "REJECTED" | "NOT_STARTED";
  status?: "PENDING" | "APPROVED" | "REJECTED" | "NOT_STARTED";
  submittedAt?: string;
  reviewedAt?: string;
  updatedAt?: string;
  rejectionReason?: string;
  message?: string;
}

export type UploadedKybDocument = {
  fileKey: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
};
