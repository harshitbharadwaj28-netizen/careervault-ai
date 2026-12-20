export function sanitizePdfFilename(
  userName: string,
  companyName: string,
  roleTitle: string
): string {
  const clean = (s: string) =>
    s
      .trim()
      .replace(/[<>:"/\\|?*\x00-\x1f]/g, "")
      .replace(/\s+/g, "_")
      .replace(/_+/g, "_")
      .replace(/^_|_$/g, "")
      .slice(0, 40);

  const namePart = clean(userName) || "Candidate";
  const compPart = clean(companyName) || "Company";
  const rolePart = clean(roleTitle) || "Role";
  return `${namePart}_Resume_${compPart}_${rolePart}.pdf`;
}
