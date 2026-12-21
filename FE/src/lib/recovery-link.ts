// Run before BrowserRouter reads the location. Keep the code out of router state.
function capture() {
  if (!/^\/reset-password\/?$/i.test(location.pathname)) return;
  const query = new URLSearchParams(location.search);
  const codes = query.getAll("code");
  const failed = query.has("error") || query.has("error_code") || location.hash.length > 0;
  history.replaceState(null, "", "/reset-password");
  if (!failed && codes.length === 1 &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(codes[0])) {
    return codes[0];
  }
}

let pending = capture();

export function hasRecoveryCode() {
  return !!pending;
}

export function takeRecoveryCode() {
  const code = pending;
  pending = undefined;
  return code;
}
