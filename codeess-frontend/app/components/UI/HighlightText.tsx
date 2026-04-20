interface HighlightTextProps {
  text: string;
  indices: number[];
  highlightColor?: string;
}

/**
 * Renders text with fuzzy-matched character positions highlighted.
 */
export default function HighlightText({
  text,
  indices,
  highlightColor = "var(--primary)",
}: HighlightTextProps) {
  if (!indices.length) return <>{text}</>;

  const set = new Set(indices);
  const parts: { char: string; highlighted: boolean }[] = text
    .split("")
    .map((char, i) => ({ char, highlighted: set.has(i) }));

  return (
    <>
      {parts.map(({ char, highlighted }, i) =>
        highlighted ? (
          <span key={i} style={{ color: highlightColor, fontWeight: 600 }}>
            {char}
          </span>
        ) : (
          <span key={i}>{char}</span>
        )
      )}
    </>
  );
}
