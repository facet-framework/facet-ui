import { useState, type FormEvent } from "react";
import { Button, ErrorSummary, Field, Stack, TextInput, Toast, ToastRegion } from "../primitives";

type Values = { name: string; email: string };
type Errors = Partial<Record<keyof Values, string>>;

const check = ({ name, email }: Values): Errors => ({
  ...(name.trim() ? {} : { name: "Name is empty. Enter a name." }),
  ...(/^\S+@\S+\.\S+$/.test(email) ? {} : { email: "Email is not valid. Use name@example.org." }),
});

/** Validation on submit, then on every change; the errors are listed at the top and at the field. */
export function FormPattern() {
  // example:start
  const [values, setValues] = useState<Values>({ name: "", email: "" });
  const [errors, setErrors] = useState<Errors>({});
  const [sent, setSent] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const change = (next: Values) => {
    setValues(next);
    // After a failed submit the errors follow the input; before it nothing is judged early.
    if (sent) setErrors(check(next));
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    setSent(true);
    const found = check(values);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    setSaving(true);
    window.setTimeout(() => {
      setSaving(false);
      setSaved(true);
    }, 600);
  };

  return (
    <form noValidate onSubmit={submit} aria-label="New contact">
      <Stack gap={4}>
        <ErrorSummary
          items={[
            ...(errors.name ? [{ id: "contact-name", message: errors.name }] : []),
            ...(errors.email ? [{ id: "contact-email", message: errors.email }] : []),
          ]}
        />
        <Field label="Name" id="contact-name" error={errors.name}>
          {(id, aria) => (
            <TextInput
              id={id}
              {...aria}
              autoComplete="name"
              value={values.name}
              onValueChange={(name) => change({ ...values, name })}
            />
          )}
        </Field>
        <Field
          label="Email"
          id="contact-email"
          hint="Used for the weekly summary."
          error={errors.email}
        >
          {(id, aria) => (
            <TextInput
              id={id}
              {...aria}
              type="email"
              autoComplete="email"
              value={values.email}
              onValueChange={(email) => change({ ...values, email })}
            />
          )}
        </Field>
        <div>
          <Button type="submit" variant="primary" loading={saving}>
            Save contact
          </Button>
        </div>
      </Stack>
      <ToastRegion inline>
        {saved ? (
          <Toast tone="ok" duration={4} onDismissed={() => setSaved(false)}>
            Contact saved
          </Toast>
        ) : null}
      </ToastRegion>
    </form>
  );
  // example:end
}
