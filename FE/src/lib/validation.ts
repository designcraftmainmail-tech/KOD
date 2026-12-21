// Match the API's trimmed Zod email and password rules.
const emailPattern = /^(?:[A-Za-z0-9_'+-]+\.)*[A-Za-z0-9_'+-]*[A-Za-z0-9_+-]@(?:[A-Za-z0-9][A-Za-z0-9-]*\.)+[A-Za-z]{2,}$/;

export function emailError(value: string) {
  const email = value.trim();
  if (!email) return "Enter your email address.";
  if (email.length > 254 || !emailPattern.test(email)) return "Enter a valid email address.";
}

export function passwordRequirements(value: string) {
  return [
    { label: "At least 8 characters", met: Array.from(value.trim()).length >= 8 },
    { label: "One uppercase letter", met: /\p{Lu}/u.test(value) },
    { label: "One lowercase letter", met: /\p{Ll}/u.test(value) },
    { label: "One special character, such as ! or @", met: /[\p{P}\p{S}]/u.test(value) },
  ];
}

export function validatePassword(value: string, confirmation: string) {
  const requirements = passwordRequirements(value);
  const matches = !!confirmation && confirmation === value;
  const tooLong = new TextEncoder().encode(value).length > 72;
  return { requirements, matches, tooLong, valid: matches && !tooLong && requirements.every(rule => rule.met) };
}
