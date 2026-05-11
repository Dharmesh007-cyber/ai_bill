"use client";

import { useMemo, useState } from "react";
import { FileImage, FileSpreadsheet, FileText, Upload, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

type FileUpload05Props = {
  busy?: boolean;
  activeProfileName?: string;
  activeRelation?: string;
  onUpload?: (file: File) => void;
};

function formatBytes(size: number) {
  if (!size) return "0 Bytes";
  const units = ["Bytes", "KB", "MB", "GB"];
  const index = Math.min(Math.floor(Math.log(size) / Math.log(1024)), units.length - 1);
  return `${(size / 1024 ** index).toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
}

export default function FileUpload05({
  busy = false,
  activeProfileName,
  activeRelation,
  onUpload,
}: FileUpload05Props) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const fileIcon = useMemo(() => {
    const type = selectedFile?.type || "";
    if (type.startsWith("image/")) return <FileImage className="size-5 text-foreground" aria-hidden={true} />;
    if (type.includes("sheet") || type.includes("excel") || type.includes("csv"))
      return <FileSpreadsheet className="size-5 text-foreground" aria-hidden={true} />;
    return <FileText className="size-5 text-foreground" aria-hidden={true} />;
  }, [selectedFile]);

  return (
    <div className="w-full">
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (selectedFile && !busy) onUpload?.(selectedFile);
        }}
      >
        <div>
          <h3 className="text-lg font-semibold text-foreground">File Upload</h3>
          <p className="mt-1 text-xs text-muted-foreground">
            Active profile: {activeProfileName || "No profile selected"}
            {activeRelation ? ` (${activeRelation})` : ""}
          </p>
        </div>

        <div className="flex justify-center rounded-md border border-dashed border-input px-6 py-10">
          <div className="sm:flex sm:items-center sm:gap-x-3">
            <Upload className="mx-auto h-8 w-8 text-muted-foreground sm:mx-0 sm:h-6 sm:w-6" aria-hidden={true} />
            <div className="mt-4 flex text-sm leading-6 text-foreground sm:mt-0">
              <Label
                htmlFor="medical-bill-upload"
                className="relative cursor-pointer rounded-sm pl-1 font-medium text-primary hover:underline hover:underline-offset-4"
              >
                <span>Drag and drop or choose a bill to upload</span>
                <input
                  id="medical-bill-upload"
                  name="medical-bill-upload"
                  type="file"
                  accept="application/pdf,image/png,image/jpeg,image/jpg"
                  className="sr-only"
                  onChange={(event) => setSelectedFile(event.target.files?.[0] || null)}
                />
              </Label>
            </div>
          </div>
        </div>

        <p className="flex items-center justify-between text-xs leading-5 text-muted-foreground">
          <span>Recommended max. size: 10 MB</span>
          <span>Accepted file types: PDF, PNG, JPG, JPEG</span>
        </p>

        {selectedFile ? (
          <div className="relative rounded-lg bg-muted p-3">
            <div className="absolute right-1 top-1">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="rounded-sm p-2 text-muted-foreground hover:text-foreground"
                aria-label="Remove"
                onClick={() => setSelectedFile(null)}
              >
                <X className="size-4 shrink-0" aria-hidden={true} />
              </Button>
            </div>
            <div className="flex items-center space-x-2.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm bg-background shadow-sm ring-1 ring-inset ring-input">
                {fileIcon}
              </span>
              <div className="w-full">
                <p className="text-xs font-medium text-foreground">{selectedFile.name}</p>
                <p className="mt-0.5 flex justify-between text-xs text-muted-foreground">
                  <span>{formatBytes(selectedFile.size)}</span>
                  <span>Ready to upload</span>
                </p>
              </div>
            </div>
          </div>
        ) : null}

        <div className="flex items-center justify-end space-x-3">
          <Button type="button" variant="outline" className="rounded-sm" onClick={() => setSelectedFile(null)}>
            Cancel
          </Button>
          <Button type="submit" variant="default" className="rounded-sm" disabled={!selectedFile || busy}>
            {busy ? "Uploading..." : "Upload"}
          </Button>
        </div>
      </form>
    </div>
  );
}
