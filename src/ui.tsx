import { useRef, useEffect, type ReactNode } from "react";
export function ErrorNote({ error }: { error?: Error | null }) {
  return error ? (
    <p className="notice" role="alert">
      {error.name === "ZodError"
        ? "The server returned unexpected data."
        : error.message}
    </p>
  ) : null;
}
export function Status({
  q,
}: {
  q: { isPending: boolean; error: Error | null; refetch: () => unknown };
}) {
  return q.isPending ? (
    <p role="status">Loading…</p>
  ) : q.error ? (
    <div>
      <ErrorNote error={q.error} />
      <button onClick={() => q.refetch()}>Try again</button>
    </div>
  ) : null;
}
export function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog aria-label={title} ref={ref} onCancel={close}>
      <button className="light float-right" onClick={close}>
        Close
      </button>
      <h2>{title}</h2>
      {children}
    </dialog>
  );
}
