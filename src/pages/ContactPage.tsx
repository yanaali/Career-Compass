import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Send,
  CheckCircle2,
  ArrowRight,
  MessageCircle,
  LoaderCircle,
} from "lucide-react";
import { Card } from "../ui/Card";
import { Button } from "../ui/Button";
import { Input, Textarea } from "../ui/Input";
import { CompyMascot } from "../ui/CompyMascot";
import { API_BASE_URL } from "../lib/config";

const Schema = z.object({
  name: z.string().trim().min(2, "Add at least 2 characters.").max(100),
  email: z.string().trim().email("Add a valid email address.").max(254),
  message: z
    .string()
    .trim()
    .min(10, "Tell us a little more (at least 10 characters).")
    .max(5000),
  website: z.string().max(200).optional(),
});
type Form = z.infer<typeof Schema>;
export function ContactPage() {
  const [sent, setSent] = useState(false),
    [error, setError] = useState("");
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<Form>({ resolver: zodResolver(Schema) });
  async function send(data: Form) {
    setError("");
    try {
      const response = await fetch(`${API_BASE_URL}/api/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        signal: AbortSignal.timeout(15000),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok)
        throw new Error(
          body.error ||
            "Your message couldn’t be sent. Please try again shortly.",
        );
      setSent(true);
      reset();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "We couldn’t send your message. Please try again.",
      );
    }
  }
  return (
    <div className="mx-auto grid max-w-5xl items-center gap-12 py-6 md:grid-cols-2">
      <div>
        <p className="eyebrow">GOOD THINGS START WITH A HELLO</p>
        <h1 className="mt-4 text-5xl font-bold tracking-[-0.04em]">
          A little note?
          <br />
          We’re all ears.
        </h1>
        <p className="muted mt-5 max-w-sm text-sm leading-7">
          An idea for a feature, a bug you spotted, or just something on your
          mind. Help make this little corner of the internet better.
        </p>
        <div className="mt-8 flex items-center gap-4 rounded-3xl bg-[#eee9f7] p-5 dark:bg-[#302b3f]">
          <CompyMascot size={95} mood="wave" />
          <div>
            <MessageCircle size={18} className="mb-2 text-[#776093]" />
            <p className="text-sm font-semibold">
              Built with a little curiosity.
            </p>
            <p className="muted mt-1 text-xs leading-5">
              And made better by people like you.
            </p>
          </div>
        </div>
      </div>
      <Card className="sm:!p-8">
        {sent ? (
          <div role="status" className="py-10 text-center">
            <CheckCircle2 size={42} className="mx-auto text-sage-600" />
            <h2 className="mt-5 text-2xl font-semibold">
              Your note is on its way.
            </h2>
            <p className="muted mt-3 text-sm">
              Thanks for making time to reach out.
            </p>
            <Button
              variant="secondary"
              className="mt-6"
              onClick={() => setSent(false)}
            >
              Send another note <ArrowRight size={15} />
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit(send)} className="space-y-5">
            <h2 className="mb-6 text-xl font-semibold">Say hello</h2>
            <label className="block">
              <span className="field-label">Your name</span>
              <Input
                autoComplete="name"
                placeholder="What should we call you?"
                aria-invalid={!!errors.name}
                {...register("name")}
              />
              {errors.name && (
                <span className="mt-1 block text-xs text-red-600">
                  {errors.name.message}
                </span>
              )}
            </label>
            <label className="block">
              <span className="field-label">Email</span>
              <Input
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                aria-invalid={!!errors.email}
                {...register("email")}
              />
              {errors.email && (
                <span className="mt-1 block text-xs text-red-600">
                  {errors.email.message}
                </span>
              )}
            </label>
            <label className="block">
              <span className="field-label">What’s on your mind?</span>
              <Textarea
                rows={6}
                maxLength={5000}
                placeholder="I had an idea…"
                aria-invalid={!!errors.message}
                {...register("message")}
              />
              {errors.message && (
                <span className="mt-1 block text-xs text-red-600">
                  {errors.message.message}
                </span>
              )}
            </label>
            <div className="hidden" aria-hidden="true">
              <label>
                Website
                <input
                  tabIndex={-1}
                  autoComplete="off"
                  {...register("website")}
                />
              </label>
            </div>
            {error && (
              <p
                role="alert"
                className="rounded-xl bg-red-50 p-3 text-xs text-red-700 dark:bg-red-950 dark:text-red-200"
              >
                {error}
              </p>
            )}
            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? (
                <LoaderCircle size={16} className="animate-spin" />
              ) : (
                <Send size={16} />
              )}{" "}
              {isSubmitting ? "Sending your note…" : "Send a little hello"}
            </Button>
            <p className="muted text-center text-[11px]">
              Your email is used only to reply to your message.
            </p>
          </form>
        )}
      </Card>
    </div>
  );
}
