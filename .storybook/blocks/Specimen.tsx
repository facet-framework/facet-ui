import type { ReactNode } from "react";

/** A live example on the surface, with a caption below that reads on its own. */
export function Specimen({
  caption,
  flush,
  children,
}: {
  caption?: ReactNode;
  /** No padding: the example brings its own, e.g. a list in a flush surface. */
  flush?: boolean;
  children: ReactNode;
}) {
  return (
    <figure className="facet-specimen sb-unstyled">
      <div className={`facet-specimen__stage${flush ? " facet-specimen__stage--flush" : ""}`}>
        {children}
      </div>
      {caption ? (
        <figcaption className="facet-specimen__caption t-text t-text-meta">{caption}</figcaption>
      ) : null}
    </figure>
  );
}

/** A custom property or class name, set in the mono family. */
export const TokenName = ({ children }: { children: string }) => (
  <code className="facet-token">{children}</code>
);

/** A value from the token build, set in the mono family. */
export const TokenValue = ({ children }: { children: string }) => (
  <span className="facet-value">{children}</span>
);
