"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { authFetch } from "@/lib/api/auth";
import type { DocumentPreviewModalProps } from "@/types/components";
import type { OpportunityDocumentUrlResponse } from "@/types/issuer";

export function DocumentPreviewModal({
  open,
  onOpenChange,
  documentId,
  documentTitle,
  fileUrlOverride,
}: DocumentPreviewModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fileUrl, setFileUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    if (!open) {
      return () => {
        isMounted = false;
      };
    }

    if (fileUrlOverride) {
      setLoading(false);
      setError(null);
      setFileUrl(fileUrlOverride);
      setFileName(documentTitle ?? null);
      return () => {
        isMounted = false;
      };
    }

    if (!documentId) {
      setLoading(false);
      setError("Failed to load document preview.");
      return () => {
        isMounted = false;
      };
    }

    const loadDocument = async () => {
      try {
        setLoading(true);
        setError(null);

        const encodedDocumentId = encodeURIComponent(documentId);
        const response = await authFetch<OpportunityDocumentUrlResponse>(
          `/documents/${encodedDocumentId}/url`,
          undefined,
          undefined,
          "GET",
        );

        if (!isMounted) return;

        setFileUrl(response.url);
        setFileName(response.fileName);
      } catch {
        if (!isMounted) return;
        setError("Failed to load document preview.");
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadDocument();

    return () => {
      isMounted = false;
    };
  }, [documentId, documentTitle, fileUrlOverride, open]);

  useEffect(() => {
    if (!open) {
      setLoading(false);
      setError(null);
      setFileUrl(null);
      setFileName(null);
    }
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl">
        <DialogHeader>
          <DialogTitle>{fileName ?? documentTitle ?? "Document preview"}</DialogTitle>
          <DialogDescription>
            Secure preview for the selected opportunity document.
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-xl border border-border-subtle bg-black/20 min-h-[420px] flex items-center justify-center overflow-hidden">
          {loading && (
            <div className="flex items-center gap-2 text-sm text-white/80">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading document...
            </div>
          )}

          {!loading && error && <p className="text-sm text-error-base">{error}</p>}

          {!loading && !error && fileUrl && (() => {
            const previewName = (fileName ?? documentTitle ?? "").toLowerCase();
            const lowerUrl = fileUrl.toLowerCase();
            const isPdf = previewName.endsWith(".pdf") || lowerUrl.includes(".pdf");

            if (isPdf) {
              return (
                <iframe
                  src={fileUrl}
                  title={fileName ?? documentTitle ?? "Document preview"}
                  className="h-[70vh] w-full"
                />
              );
            }

            return (
              <div className="relative h-[70vh] w-full">
                <Image
                  src={fileUrl}
                  alt={fileName ?? documentTitle ?? "Document"}
                  fill
                  unoptimized
                  className="object-contain"
                />
              </div>
            );
          })()}
        </div>
      </DialogContent>
    </Dialog>
  );
}
