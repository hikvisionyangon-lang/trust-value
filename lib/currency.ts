function parseAmount(value: string | number) {
  const amount = /\d[\d,]*(?:\.\d+)?/.exec(String(value))?.[0];
  if (!amount) return null;
  const parsed = Number(amount.replace(/,/g, ""));
  return Number.isFinite(parsed) ? Math.round(parsed) : null;
}

export function formatMMK(value: string | number) {
  const amount = parseAmount(value);
  if (amount === null) return "— MMK";
  return `${amount.toLocaleString("en-US")} MMK`;
}

export function mmkInputValue(value: string | number) {
  return String(parseAmount(value) ?? "");
}
