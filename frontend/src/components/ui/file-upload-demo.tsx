"use client";

import { useMemo, useState } from "react";
import {
  CloudUpload,
  Download,
  FileArchiveIcon,
  FileSpreadsheetIcon,
  FileTextIcon,
  HeadphonesIcon,
  ImageIcon,
  Trash2,
  TriangleAlert,
  Upload,
  VideoIcon,
} from "lucide-react";

import { useFileUpload, type FileMetadata, type FileWithPreview, formatBytes } from "@/components/ui/file-upload";
import { Alert, AlertContent, AlertDescription, AlertIcon, AlertTitle } from "@/components/ui/alert-1";
import { Badge } from "@/components/ui/badge-2";
import { Button } from "@/components/ui/button-1";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

type UploadListItem = FileWithPreview & { status: "ready" };

interface TableUploadProps {
  maxFiles?: number;
  maxSize?: number;
  accept?: string;
  multiple?: boolean;
  className?: string;
  onFilesChange?: (files: FileWithPreview[]) => void;
  onUploadFile?: (file: File) => void;
}

export default function TableUpload({
  maxFiles = 1,
  maxSize = 50 * 1024 * 1024,
  accept = "*",
  multiple = false,
  className,
  onFilesChange,
  onUploadFile,
}: TableUploadProps) {
  const [uploadFiles, setUploadFiles] = useState<UploadListItem[]>([]);

  const [{ isDragging, errors }, { removeFile, clearFiles, handleDragEnter, handleDragLeave, handleDragOver, handleDrop, openFileDialog, getInputProps }] =
    useFileUpload({
      maxFiles,
      maxSize,
      accept,
      multiple,
      initialFiles: [] as FileMetadata[],
      onFilesChange: (newFiles) => {
        setUploadFiles(newFiles.map((file) => ({ ...file, status: "ready" })));
        onFilesChange?.(newFiles);
      },
      onFilesAdded: (addedFiles) => {
        addedFiles.forEach((item) => {
          if (item.file instanceof File) onUploadFile?.(item.file);
        });
      },
    });

  const summaryText = useMemo(() => {
    return `${multiple ? "Up to" : "Single"} file • max size ${formatBytes(maxSize)}${multiple ? ` • max ${maxFiles} files` : ""}`;
  }, [maxFiles, maxSize, multiple]);

  const removeUploadFile = (fileId: string) => {
    setUploadFiles((prev) => prev.filter((file) => file.id !== fileId));
    removeFile(fileId);
  };

  const getFileIcon = (file: File | FileMetadata) => {
    const type = file.type;
    if (type.startsWith("image/")) return <ImageIcon className="size-4" />;
    if (type.startsWith("video/")) return <VideoIcon className="size-4" />;
    if (type.startsWith("audio/")) return <HeadphonesIcon className="size-4" />;
    if (type.includes("pdf")) return <FileTextIcon className="size-4" />;
    if (type.includes("word") || type.includes("doc")) return <FileTextIcon className="size-4" />;
    if (type.includes("excel") || type.includes("sheet")) return <FileSpreadsheetIcon className="size-4" />;
    if (type.includes("zip") || type.includes("rar")) return <FileArchiveIcon className="size-4" />;
    return <FileTextIcon className="size-4" />;
  };

  const getFileTypeLabel = (file: File | FileMetadata) => {
    const type = file.type;
    if (type.startsWith("image/")) return "Image";
    if (type.startsWith("video/")) return "Video";
    if (type.startsWith("audio/")) return "Audio";
    if (type.includes("pdf")) return "PDF";
    if (type.includes("word") || type.includes("doc")) return "Word";
    if (type.includes("excel") || type.includes("sheet")) return "Excel";
    if (type.includes("zip") || type.includes("rar")) return "Archive";
    if (type.includes("json")) return "JSON";
    return "File";
  };

  return (
    <div className={cn("w-full space-y-4", className)}>
      <div
        className={cn(
          "relative rounded-xl border border-dashed p-6 text-center transition-colors",
          isDragging ? "border-primary bg-primary/5" : "border-muted-foreground/25 hover:border-muted-foreground/50"
        )}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
      >
        <input {...getInputProps()} className="sr-only" />

        <div className="flex flex-col items-center gap-4">
          <div className={cn("flex h-12 w-12 items-center justify-center rounded-full bg-muted transition-colors", isDragging ? "bg-primary/10 text-primary" : "text-muted-foreground")}>
            <Upload className="h-5 w-5" />
          </div>

          <div className="space-y-2">
            <p className="text-sm font-medium">
              Drop a file here or{" "}
              <button type="button" onClick={openFileDialog} className="cursor-pointer text-primary underline-offset-4 hover:underline">
                browse
              </button>
            </p>
            <p className="text-xs text-muted-foreground">{summaryText}</p>
          </div>

          <Button onClick={openFileDialog} variant="outline" size="sm">
            <CloudUpload className="size-4" />
            Select file
          </Button>
        </div>
      </div>

      {uploadFiles.length > 0 ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium">Uploaded file{uploadFiles.length > 1 ? "s" : ""}</h3>
            <div className="flex gap-2">
              <Button onClick={openFileDialog} size="sm">
                <Upload className="size-4" />
                Upload file
              </Button>
              <Button onClick={openFileDialog} variant="outline" size="sm">
                <CloudUpload className="size-4" />
                Replace
              </Button>
              <Button onClick={clearFiles} variant="outline" size="sm">
                <Trash2 className="size-4" />
                Clear
              </Button>
            </div>
          </div>

          <div className="max-h-[280px] overflow-y-auto rounded-xl border">
            <Table>
              <TableHeader>
                <TableRow className="text-xs">
                  <TableHead className="h-9">Name</TableHead>
                  <TableHead className="h-9">Type</TableHead>
                  <TableHead className="h-9">Size</TableHead>
                  <TableHead className="h-9">Status</TableHead>
                  <TableHead className="h-9 w-[120px] text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {uploadFiles.map((fileItem) => (
                  <TableRow key={fileItem.id}>
                    <TableCell className="py-2 ps-2">
                      <div className="flex items-center gap-2">
                        <div className="flex size-8 items-center justify-center text-muted-foreground/80">{getFileIcon(fileItem.file)}</div>
                        <p className="truncate text-sm font-medium">{fileItem.file.name}</p>
                      </div>
                    </TableCell>
                    <TableCell className="py-2">
                      <Badge variant="secondary" appearance="light" className="text-xs">
                        {getFileTypeLabel(fileItem.file)}
                      </Badge>
                    </TableCell>
                    <TableCell className="py-2 text-sm text-muted-foreground">{formatBytes(fileItem.file.size)}</TableCell>
                    <TableCell className="py-2">
                      <Badge variant="success" appearance="light" className="text-xs">
                        Ready
                      </Badge>
                    </TableCell>
                    <TableCell className="py-2 pe-2">
                      <div className="flex items-center justify-end gap-1">
                        {fileItem.preview ? (
                          <a href={fileItem.preview} target="_blank" rel="noreferrer">
                            <Button variant="dim" size="icon" className="size-8">
                              <Download className="size-3.5" />
                            </Button>
                          </a>
                        ) : null}
                        <Button onClick={() => removeUploadFile(fileItem.id)} variant="dim" size="icon" className="size-8">
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      ) : null}

      {errors.length > 0 ? (
        <Alert variant="destructive" appearance="light" className="mt-5">
          <AlertIcon>
            <TriangleAlert className="size-4" />
          </AlertIcon>
          <AlertContent>
            <AlertTitle>File upload error(s)</AlertTitle>
            <AlertDescription>
              {errors.map((error, index) => (
                <p key={index}>{error}</p>
              ))}
            </AlertDescription>
          </AlertContent>
        </Alert>
      ) : null}
    </div>
  );
}
