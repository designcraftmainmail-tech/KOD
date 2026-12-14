import InputField from "./InputField";

export default function UsernameField() {
  return (
    <InputField
      label="Email / Username"
      name="username"
      autoComplete="username"
      autoCapitalize="none"
      spellCheck={false}
      placeholder="admin@gmail.com"
      required
      pattern=".*\S.*"
    />
  );
}
