import { DocShell } from "@/components/DocShell";
import { MarkdownDocument } from "@/components/MarkdownDocument";
import { readRepositoryMarkdown } from "@/lib/docs/read-markdown";

export default async function ContributingPage() {
  const content = await readRepositoryMarkdown("CONTRIBUTING.md");

  return (
    <DocShell
      eyebrow="Repository document"
      title="Contributing"
      description="How outside contributions are reviewed and merged, rendered from the repository root."
    >
      <MarkdownDocument content={content} />
    </DocShell>
  );
}
