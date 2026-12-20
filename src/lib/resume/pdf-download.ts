import React from "react";
import { BuilderPayload } from "@/components/builder/types";
import { sanitizePdfFilename } from "@/lib/resume/filename";

export async function downloadResumePdf(
  payload: BuilderPayload,
  companyName: string,
  roleTitle: string
): Promise<string> {
  // Dynamic import prevents SSR issues and keeps initial bundle fast
  const [{ pdf }, { ResumePdfDocument }] = await Promise.all([
    import("@react-pdf/renderer"),
    import("@/components/builder/ResumePdfDocument"),
  ]);

  const docElement = React.createElement(ResumePdfDocument, { payload });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const blob = await pdf(docElement as any).toBlob();

  const filename = sanitizePdfFilename(
    payload.profile.name,
    companyName,
    roleTitle
  );

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 5_000);

  return filename;
}
