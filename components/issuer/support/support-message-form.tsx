import { FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface SupportMessageFormProps {
  firstName?: string;
  lastName?: string;
  email?: string;
  onFirstNameChange: (value: string) => void;
  onLastNameChange: (value: string) => void;
  onEmailChange: (value: string) => void;
  subject: string;
  message: string;
  sending?: boolean;
  error?: string | null;
  onSubjectChange: (value: string) => void;
  onMessageChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

export function SupportMessageForm({
  firstName = "",
  lastName = "",
  email = "",
  onFirstNameChange,
  onLastNameChange,
  onEmailChange,
  subject,
  message,
  sending = false,
  error,
  onSubjectChange,
  onMessageChange,
  onSubmit,
}: SupportMessageFormProps) {
  return (
    <div className="rounded-2xl border border-border-subtle bg-card p-5">
      <h2 className="text-2xl font-semibold text-white mb-5">Send a Message</h2>

      <form className="space-y-4" onSubmit={onSubmit}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="First Name"
            value={firstName}
            onChange={(e) => onFirstNameChange(e.target.value)}
            placeholder="First name"
            autoComplete="given-name"
          />
          <Input
            label="Last Name"
            value={lastName}
            onChange={(e) => onLastNameChange(e.target.value)}
            placeholder="Last name"
            autoComplete="family-name"
          />
        </div>

        <Input
          label="Email"
          type="email"
          value={email}
          onChange={(e) => onEmailChange(e.target.value)}
          placeholder="you@company.com"
          autoComplete="email"
        />

        {error ? <p className="text-sm text-error-base">{error}</p> : null}

        <Input
          label="Subject"
          value={subject}
          onChange={(event) => onSubjectChange(event.target.value)}
          placeholder="Type your subject"
        />

        <div className="flex flex-col gap-1.5 w-full">
          <label className="text-sm font-semibold text-white">Message</label>
          <textarea
            rows={4}
            placeholder="Type your message"
            className="w-full rounded-[10px] border-[1.5px] border-border-input bg-input-bg hover:border-border-input-hover focus:border-border-focus focus:outline-none focus:ring-2 focus:ring-border-focus/20 text-sm text-white placeholder:text-txt-placeholder px-4 py-3 resize-none"
            value={message}
            onChange={(event) => onMessageChange(event.target.value)}
          />
        </div>

        <Button type="submit" variant="primary" className="rounded-xl px-6" disabled={sending}>
          {sending ? "Sending..." : "Send Message"}
        </Button>
      </form>
    </div>
  );
}
