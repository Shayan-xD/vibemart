// Turns an axios error into a message a shopper can act on.
export function apiError(error, fallback) {
  if (!error.response) {
    return "Can't reach the server. Check your connection and try again.";
  }
  const { status, data } = error.response;
  return (status < 500 && data?.message) || fallback;
}
