export class ConfigurationError extends Error {
  readonly code = "INVALID_CONFIGURATION";
  constructor(fields: string[]) {
    super("Verifique as variáveis de ambiente " + fields.join(", "));
    this.name = "ConfigurationError";
  }
}
export function logError(operation: string, error: unknown) {
  console.error(
    JSON.stringify({
      level: "error",
      timestamp: new Date().toISOString(),
      operation,
      code: error instanceof ConfigurationError ? error.code : "UNEXPECTED_ERROR",
    }),
  );
}
