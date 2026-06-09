export function encodeMessageParam(message: string) {
  return Buffer.from(message, "utf8").toString("base64url");
}

export function decodeMessageParam(message?: string) {
  if (!message) return undefined;

  try {
    return Buffer.from(message, "base64url").toString("utf8");
  } catch {
    return message;
  }
}
