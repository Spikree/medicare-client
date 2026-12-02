import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getLabResultFile } from "@/utils/labResultFiles";
import { Calendar, ExternalLink, Eye, FileText, Loader2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";

type LabResult = {
  _id: string;
  title: string;
  labResult: string;
  createdOn: string;
};

type Props = {
  results: LabResult[];
};

type DocumentPreview =
  | { kind: "pdf"; objectUrl: string }
  | { kind: "unavailable" };

/** Uniform gallery of uploaded lab reports, shared by both roles' views. */
export function LabResultGrid({ results }: Props) {
  const [selectedResult, setSelectedResult] = useState<LabResult | null>(null);
  const [documentPreview, setDocumentPreview] = useState<DocumentPreview | null>(null);
  const [failedImages, setFailedImages] = useState<Set<string>>(() => new Set());
  const previewTrigger = useRef<HTMLButtonElement>(null);
  const selectedFile = selectedResult ? getLabResultFile(selectedResult.labResult) : null;
  const fileUrl = selectedFile?.url;
  const fileKind = selectedFile?.kind;

  useEffect(() => {
    if (!fileUrl || fileKind !== "pdf") return;

    const controller = new AbortController();
    let objectUrl: string | undefined;

    async function loadPreview(url: string) {
      try {
        if (navigator.pdfViewerEnabled === false) {
          throw new Error("This browser does not support inline PDFs");
        }

        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok) throw new Error("Could not load the lab report");

        const file = await response.blob();
        const header = await file.slice(0, 1024).text();
        if (controller.signal.aborted) return;
        if (!header.includes("%PDF-")) throw new Error("Not a PDF");

        // Use a local PDF URL so the storage server's download header can't force a download.
        objectUrl = URL.createObjectURL(file.slice(0, file.size, "application/pdf"));
        setDocumentPreview({ kind: "pdf", objectUrl });
      } catch {
        if (!controller.signal.aborted) setDocumentPreview({ kind: "unavailable" });
      }
    }

    void loadPreview(fileUrl);
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [fileKind, fileUrl]);

  const markImageFailed = (url: string) => {
    setFailedImages((previous) => new Set(previous).add(url));
  };

  const openPreview = (result: LabResult, trigger: HTMLButtonElement) => {
    previewTrigger.current = trigger;
    setDocumentPreview(null);
    setSelectedResult(result);
  };

  return (
    <Dialog
      open={selectedResult !== null}
      onOpenChange={(open) => {
        if (!open) setSelectedResult(null);
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {results.map((result) => {
          const file = getLabResultFile(result.labResult);
          if (!file) return null;
          const showImage = file.kind === "image" && !failedImages.has(file.url);

          return (
            <Card key={result._id} className="overflow-hidden">
              <button
                type="button"
                aria-label={`Preview ${result.title}`}
                aria-haspopup="dialog"
                onClick={(event) => openPreview(result, event.currentTarget)}
                className="flex aspect-[4/3] w-full items-center justify-center overflow-hidden border-b border-border bg-muted hover:bg-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
              >
                {showImage ? (
                  <img
                    src={file.url}
                    alt={result.title}
                    loading="lazy"
                    onError={() => markImageFailed(file.url)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="flex flex-col items-center gap-2 text-muted-foreground">
                    <FileText className="h-8 w-8" />
                    <span className="text-xs font-medium uppercase">
                      {file.extension}
                    </span>
                  </span>
                )}
              </button>

              <div className="p-4">
                <h3 className="truncate text-sm font-medium capitalize">
                  {result.title}
                </h3>

                <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Calendar className="h-3 w-3 shrink-0" />
                  <span className="tabular">
                    {new Date(result.createdOn).toLocaleDateString(undefined, {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                </p>

                <Button
                  variant="outline"
                  size="sm"
                  className="mt-4 w-full"
                  aria-haspopup="dialog"
                  onClick={(event) => openPreview(result, event.currentTarget)}
                >
                  <Eye />
                  Preview
                </Button>
              </div>
            </Card>
          );
        })}
      </div>

      {selectedResult && (
        <DialogContent
          className="max-w-4xl"
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            previewTrigger.current?.focus();
          }}
        >
          <DialogHeader>
            <DialogTitle className="break-words">{selectedResult.title}</DialogTitle>
            <DialogDescription>Lab report preview</DialogDescription>
          </DialogHeader>

          {fileKind === "image" && fileUrl && !failedImages.has(fileUrl) ? (
            <img
              src={fileUrl}
              alt={selectedResult.title}
              onError={() => markImageFailed(fileUrl)}
              className="max-h-[65vh] w-full rounded-md bg-muted object-contain"
            />
          ) : documentPreview?.kind === "pdf" ? (
            <iframe
              src={documentPreview.objectUrl}
              title={selectedResult.title}
              className="h-[65vh] w-full rounded-md border border-border"
            />
          ) : fileKind === "pdf" && !documentPreview ? (
            <div
              role="status"
              className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground"
            >
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading preview…
            </div>
          ) : (
            <p className="rounded-md border border-border bg-muted/40 p-4 text-sm text-muted-foreground">
              {fileUrl
                ? "This file couldn’t be previewed here. Open the original to view or download it."
                : "The original file is unavailable."}
            </p>
          )}

          {fileUrl && (
            <DialogFooter>
              <Button asChild variant="outline">
                <a href={fileUrl} target="_blank" rel="noreferrer">
                  <ExternalLink />
                  Open original
                </a>
              </Button>
            </DialogFooter>
          )}
        </DialogContent>
      )}
    </Dialog>
  );
}

export default LabResultGrid;
