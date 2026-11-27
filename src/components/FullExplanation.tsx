/** Collapsed "explain it simply" section. Renders nothing when a question has no details. */
export function FullExplanation({ text }: { text?: string }) {
  if (!text) return null;
  return (
    <details className="full-exp">
      <summary>Full explanation</summary>
      <div className="full-exp-body">
        {text.split(/\n{2,}/).map((para, i) => (
          <p key={i}>{para}</p>
        ))}
      </div>
    </details>
  );
}
