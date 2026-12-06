import { useState } from "react";
import { IconButton } from "../../src/facet";

/** A code sample on the sunken ground of the mode, with a button that copies it. */
export function CodeBlock({ code, label = "Copy code" }: { code: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="facet-code sb-unstyled">
      <pre className="facet-code__pre">
        <code>{code}</code>
      </pre>
      <IconButton
        className="facet-code__copy"
        icon={copied ? "check" : "copy"}
        label={copied ? "Copied" : label}
        size="small"
        onClick={() => {
          void navigator.clipboard?.writeText(code).then(() => setCopied(true));
        }}
      />
    </div>
  );
}
