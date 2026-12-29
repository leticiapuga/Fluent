"use client";
import { T, useTranslate } from "@/components/language";
import { useRef, useState } from "react";
import { passwordRules } from "./domain";
export function Passwords() {
  const t = useTranslate();
  const [value, setValue] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [attempted, setAttempted] = useState(false);
  const repeat = useRef<HTMLInputElement>(null);
  const matches = !!value && confirmation === value;
  function checkMatch(password: string, repeated: string) {
    repeat.current?.setCustomValidity(
      password === repeated ? "" : t("As senhas não coincidem."),
    );
  }
  const valid = passwordRules.every((rule) => rule.test(value));
  return (
    <>
      <label>
        <T>Senha</T>
        <input
          required
          type="password"
          name="senha"
          aria-describedby="password-rules"
          aria-invalid={attempted && !valid}
          onInvalid={() => setAttempted(true)}
          onChange={(e) => {
            const input = e.currentTarget;
            setValue(input.value);
            checkMatch(input.value, confirmation);
            input.setCustomValidity(
              t(passwordRules.find((rule) => !rule.test(input.value))?.label ?? ""),
            );
          }}
          minLength={8}
          maxLength={72}
          autoComplete="new-password"
        />
      </label>
      <ul id="password-rules" className="text-sm">
        {passwordRules
          .filter((rule) => !rule.showOnErrorOnly || !rule.test(value))
          .map((rule) => {
            const met = rule.test(value);
            return (
              <li
                key={t(rule.label)}
                className={
                  met ? "text-primary" : attempted ? "text-red-700" : "text-muted"
                }
              >
                <span aria-hidden="true">{met ? "✓ " : attempted ? "✕ " : "○ "}</span>
                {rule.label}
              </li>
            );
          })}
      </ul>
      <span className="sr-only" role="status">
        {valid
          ? "Senha atende a todos os requisitos"
          : attempted || value
            ? "Falta cumprir: " +
              passwordRules
                .filter((rule) => !rule.test(value))
                .map((rule) => rule.label)
                .join(", ")
            : ""}
      </span>
      <label>
        <T>Confirmar senha</T>
        <input
          required
          type="password"
          name="confirmacao"
          ref={repeat}
          onInvalid={() => setAttempted(true)}
          aria-invalid={attempted && !matches}
          onChange={(e) => {
            setConfirmation(e.currentTarget.value);
            checkMatch(value, e.currentTarget.value);
          }}
          aria-describedby="match"
          minLength={8}
          maxLength={72}
          autoComplete="new-password"
        />
      </label>
      <small
        id="match"
        role="status"
        className={matches ? "text-primary" : attempted ? "text-red-700" : "text-muted"}
      >
        {confirmation || attempted
          ? matches
            ? "As senhas coincidem."
            : confirmation
              ? "As senhas ainda não coincidem."
              : "Confirme sua senha."
          : ""}
      </small>
    </>
  );
}
