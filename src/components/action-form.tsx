"use client";
import { startTransition, useActionState, useRef } from "react";
import { CircleCheck, TriangleAlert } from "lucide-react";
import type { FormState } from "@/app/actions";

/** Sends a form without clearing it, so people do not lose their work after a mistake. */
export function ActionForm({ action, button, className = "form", buttonClass = "btn", barClass, clearOnSave, children }: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  button: React.ReactNode;
  className?: string;
  buttonClass?: string;
  barClass?: string;
  clearOnSave?: boolean;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLFormElement>(null);
  const [state, run, pending] = useActionState(async (prev: FormState, form: FormData) => {
    const next = await action(prev, form);
    if (clearOnSave && next?.ok) ref.current?.reset();
    return next;
  }, null);
  const message = !pending && (state?.error || state?.ok) && (
    <p role={state.error ? "alert" : "status"} className={`msg ${state.error ? "bad" : "good"}`}>
      {state.error ? <TriangleAlert aria-hidden /> : <CircleCheck aria-hidden />}{state.error ?? state.ok}
    </p>
  );
  const submit = <button className={buttonClass} disabled={pending}>{pending ? "Please wait…" : button}</button>;
  return (
    <form ref={ref} method="post" className="stack" onSubmit={(e) => {
      e.preventDefault();
      const data = new FormData(e.currentTarget);
      startTransition(() => run(data));
    }}>
      <div className={className}>{children}{!barClass && submit}</div>
      {barClass ? <div className={barClass}>{submit}{message}</div> : message}
    </form>
  );
}
