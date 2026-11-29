import { readFile } from "node:fs/promises";

const documentUrls: Record<string, URL> = {
  "README.md": new URL("../../../README.md", import.meta.url),
  "CONTRIBUTING.md": new URL("../../../CONTRIBUTING.md", import.meta.url),
  "CHANGELOG.md": new URL("../../../CHANGELOG.md", import.meta.url),
};

export async function readRepositoryMarkdown(fileName: string): Promise<string> {
  const documentUrl = documentUrls[fileName];

  if (!documentUrl) {
    throw new Error(`Unknown documentation file: ${fileName}`);
  }

  try {
    return await readFile(/* turbopackIgnore: true */ documentUrl, "utf8");
  } catch {
    return `# ${fileName}\n\nThis document is not available in the current deployment.`;
  }
}
