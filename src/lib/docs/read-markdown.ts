import { readFile } from "node:fs/promises";
import path from "node:path";

function repositoryPathFor(fileName: string): string | null {
  switch (fileName) {
    case "README.md":
      return "README.md";
    case "CONTRIBUTING.md":
      return "CONTRIBUTING.md";
    case "CHANGELOG.md":
      return "CHANGELOG.md";
    default:
      return null;
  }
}

export async function readRepositoryMarkdown(fileName: string): Promise<string> {
  const relativePath = repositoryPathFor(fileName);

  if (!relativePath) {
    throw new Error(`Unknown documentation file: ${fileName}`);
  }

  const filePath = path.join(/* turbopackIgnore: true */ process.cwd(), relativePath);

  try {
    return await readFile(filePath, "utf8");
  } catch {
    return `# ${fileName}\n\nThis document is not available in the current deployment.`;
  }
}
