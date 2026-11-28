"use client";
import { useState, type FormEvent } from "react";

export function FormIngreso() {
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);
  const enviar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setEnviando(true);
    setError("");
    try {
      const r = await fetch("/api/sesion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: f.get("email"), clave: f.get("clave") }),
      });
      const j = (await r.json()) as { ok: boolean; error?: string };
      if (!j.ok) throw new Error(j.error);
      window.location.href = "/";
    } catch (err) {
      setError((err as Error).message || "No se pudo ingresar. Probá de nuevo.");
      setEnviando(false);
    }
  };
  return (
    <form onSubmit={enviar} className="grid gap-4">
      <label className="grid gap-1.5">
        <span className="etiqueta">Email</span>
        <input name="email" type="email" autoComplete="email" required autoFocus className="control" />
      </label>
      <label className="grid gap-1.5">
        <span className="etiqueta">Contraseña</span>
        <input name="clave" type="password" autoComplete="current-password" required className="control" />
      </label>
      {error && (
        <p role="alert" className="text-[13px] text-alerta">
          {error}
        </p>
      )}
      <button type="submit" disabled={enviando} className="boton boton-primario mt-2">
        {enviando ? "Ingresando..." : "Ingresar"}
      </button>
    </form>
  );
}
