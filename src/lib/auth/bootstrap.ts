import { createHash } from "node:crypto";

export function normalizeBootstrapCode(value: string): string {
  return value.trim();
}

export function hashBootstrapCode(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}
