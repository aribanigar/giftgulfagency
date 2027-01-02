// JSON.stringify leaves "<", ">" and "&" as-is, so a value containing
// "</script>" would end the tag early and run as HTML. Escaping them (and the
// JS line separators) as \u sequences keeps the JSON identical to parsers.
export function serializeForScript(data: object) {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

export function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeForScript(data) }}
    />
  );
}
