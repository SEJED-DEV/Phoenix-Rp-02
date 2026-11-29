import { DocShell } from "@/components/DocShell";
import { MarkdownDocument } from "@/components/MarkdownDocument";
import { readRepositoryMarkdown } from "@/lib/docs/read-markdown";

export default async function ReadmePage() {
  const content = await readRepositoryMarkdown("README.md");

  return (
    <DocShell
      eyebrow="Repository document"
      title="README"
      description="The public project overview, rendered from the repository root."
    >
      <MarkdownDocument content={content} />
    </DocShell>
  );
}
