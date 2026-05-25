import { StatusTone } from "@/types/status-pill";

export interface IssuerOpportunityTimelineItem {
  label: string;
  date: string;
  time: string;
  tone: Extract<StatusTone, "success" | "warning" | "info">;
}

export interface IssuerOpportunityInfoItem {
  label: string;
  value: string;
}

export interface IssuerOpportunityDocumentItem {
  id?: string;
  title: string;
  type: string;
}

export interface IssuerOpportunityFaqItem {
  question: string;
  answer: string;
}

export interface IssuerOpportunityDetail {
  id: string;
  title: string;
  subtitle: string;
  status?: string;
  statusLabel: string;
  submittedBy: string;
  submittedDate: string;
  targetReturns: string;
  gallery: {
    cover: string;
    thumbnails: string[];
  };
  timeline: IssuerOpportunityTimelineItem[];
  summary: string;
  investmentThesis: string;
  investorInfo: IssuerOpportunityInfoItem[];
  risks: IssuerOpportunityInfoItem[];
  fees: IssuerOpportunityInfoItem[];
  faq?: IssuerOpportunityFaqItem[];
  minimumAmount?: string | number;
  maximumAmount?: string | number;
  currency?: string;
  rejectionReason?: string | null;
  adminFeedback?: string | null;
  documents: IssuerOpportunityDocumentItem[];
}

export interface IssuerOpportunityDetailPageProps {
  params: { id: string };
}
