import React from "react";
import { cn } from "../lib/format";

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(function Input(props, ref) {
  return (
    <input
      {...props}
      ref={ref}
      className={cn(
        "w-full min-w-0 rounded-xl border border-sage-200 bg-white px-3 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-sage-200 focus:border-sage-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:focus:ring-sage-700",
        props.className,
      )}
    />
  );
});

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(function Textarea(props, ref) {
  return (
    <textarea
      {...props}
      ref={ref}
      className={cn(
        "w-full min-w-0 rounded-xl border border-sage-200 bg-white px-3 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-sage-200 focus:border-sage-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:focus:ring-sage-700",
        props.className,
      )}
    />
  );
});
