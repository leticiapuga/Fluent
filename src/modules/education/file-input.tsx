"use client";
export function FileInput({ cover }: { cover: boolean }) {
  const max = cover ? 2 : 3;
  return (
    <input
      type="file"
      name="arquivo"
      required
      accept={cover ? ".jpg,.jpeg,.png,.webp" : ".pdf"}
      onChange={({ currentTarget: input }) => {
        const file = input.files?.[0];
        input.setCustomValidity(
          file && (!file.size || file.size > max * 1024 * 1024)
            ? "Selecione um arquivo não vazio de até " + max + " MB."
            : "",
        );
        input.reportValidity();
      }}
    />
  );
}
