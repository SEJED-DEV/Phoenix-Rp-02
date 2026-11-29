import { DocShell } from "@/components/DocShell";
import { MarkdownDocument } from "@/components/MarkdownDocument";
import { readRepositoryMarkdown } from "@/lib/docs/read-markdown";

export default async function ChangelogPage() {
  const content = await readRepositoryMarkdown("CHANGELOG.md");

  return (
    <DocShell
      eyebrow="Repository document"
      title="Changelog"
      description="Notable project changes, rendered from the repository root."
    >
      <MarkdownDocument content={content} />
    </DocShell>
  );
}
