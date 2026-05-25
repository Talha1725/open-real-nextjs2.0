"use client";

import { useState } from "react";
import Image from "next/image";
import { Eye } from "lucide-react";
import docIcom from "@/public/doc-icon.svg";
import { DocumentPreviewModal } from "@/components/common/document-preview-modal";
import { IssuerOpportunityDocumentItem } from "@/types/issuer-opportunity-detail";

interface OpportunityDocumentsProps {
  documents: IssuerOpportunityDocumentItem[];
}

export function OpportunityDocuments({ documents }: OpportunityDocumentsProps) {
  const [selectedDocument, setSelectedDocument] = useState<
    IssuerOpportunityDocumentItem | undefined
  >(undefined);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handlePreview = (document: IssuerOpportunityDocumentItem) => {
    if (!document.id) return;
    setSelectedDocument(document);
    setIsModalOpen(true);
  };

  return (
    <>
      <section className="rounded-2xl border border-border-subtle bg-card p-5 mb-6">
        <h3 className="text-sm font-semibold text-white mb-4">Documents</h3>
        {documents.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {documents.map((document, index) => (
              <div
                key={document.id ?? `${document.title}-${index}`}
                className="rounded-xl border border-border-subtle bg-card/30 p-3 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-primary-green/10 flex items-center justify-center">
                    <Image src={docIcom} alt="Document Icon" width={18} height={18} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white truncate">
                      {document.title}
                    </p>
                    <p className="text-xs text-txt-muted">{document.type}</p>
                  </div>
                </div>
                <button
                  className="text-white/70 hover:text-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                  type="button"
                  disabled={!document.id}
                  onClick={() => handlePreview(document)}
                >
                  <Eye size={16} />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-white/70">No documents.</p>
        )}
      </section>

      <DocumentPreviewModal
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
        documentId={selectedDocument?.id}
        documentTitle={selectedDocument?.title}
      />
    </>
  );
}
