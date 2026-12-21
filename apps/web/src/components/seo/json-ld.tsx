export interface JsonLdProps {
  data: Record<string, unknown>;
}

/**
 * Safely embeds a Schema.org JSON-LD script block, escaping `<` characters
 * to prevent script-tag breakout in serialized payloads.
 */
export function JsonLd({ data }: JsonLdProps) {
  const json = JSON.stringify(data).replace(/</g, '\\u003c');

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: json }}
    />
  );
}
