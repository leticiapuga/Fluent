import { expect, it } from "vitest";
import { cn } from "./utils";
it("preserva classes condicionais e resolve conflitos de espaçamento", () => {
  expect(cn("p-2", { "rounded-xl": true, hidden: false }, "p-4")).toBe("rounded-xl p-4");
});
