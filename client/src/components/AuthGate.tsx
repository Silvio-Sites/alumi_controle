import { ArrowRight, KeyRound, ShieldCheck } from "lucide-react";
import { FormEvent, ReactNode, useEffect, useState } from "react";

type AuthGateProps = { children: ReactNode };

export default function AuthGate({ children }: AuthGateProps) {
  const [authenticated, setAuthenticated] = useState(false);
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const checkSession = async () => {
    const response = await fetch("/api/auth/status", { credentials: "include" });
    const data = await response.json() as { configured?: boolean; authenticated?: boolean };
    setConfigured(Boolean(data.configured));
    setAuthenticated(Boolean(data.authenticated));
    setLoading(false);
  };

  useEffect(() => {
    void checkSession().catch(() => {
      setConfigured(false);
      setLoading(false);
    });
  }, []);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setErrorMessage("");
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ password }),
      });
      const data = await response.json() as { error?: string };
      if (!response.ok) {
        setErrorMessage(data.error ?? "Não foi possível entrar.");
        return;
      }
      setAuthenticated(true);
    } catch {
      setErrorMessage("Não foi possível ligar ao servidor. Tente novamente.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <main className="auth-shell auth-loading-screen"><div className="auth-loading-mark" /><p>A preparar o seu acesso...</p></main>;
  }

  if (authenticated) return <>{children}</>;

  return (
    <main className="auth-shell">
      <section className="auth-card auth-password-card">
        <div className="auth-intro">
          <div className="auth-brand">
            <img src="/alumicalhas-logo.jpeg" alt="Logo Alumicalhas" />
            <div><strong>Alumicalhas</strong><span>Controle de vendas</span></div>
          </div>
          <span className="auth-kicker">Acesso privado</span>
          <h1>O seu caixa,<br /><em>sempre protegido.</em></h1>
          <p>Introduza a palavra-passe do painel para consultar e registar as vendas.</p>
          <div className="auth-benefits"><span><ShieldCheck size={14} /> Só entra quem conhece a palavra-passe</span></div>
        </div>
        <div className="auth-form-panel">
          <div className="auth-form-heading">
            <span className="section-index">ENTRAR</span>
            <h2>Acesso ao painel</h2>
            <p>A palavra-passe foi definida para proteger este espaço.</p>
          </div>
          {!configured && <p className="auth-message auth-error">A palavra-passe do painel ainda não está disponível no servidor.</p>}
          <form className="auth-form" onSubmit={submit}>
            <label className="auth-label" htmlFor="auth-password">Palavra-passe</label>
            <div className="auth-input-wrap"><KeyRound size={17} /><input id="auth-password" type="password" autoComplete="current-password" placeholder="Digite a sua palavra-passe" value={password} onChange={event => setPassword(event.target.value)} required /></div>
            {errorMessage && <p className="auth-message auth-error" role="alert">{errorMessage}</p>}
            <button className="auth-submit" type="submit" disabled={submitting || !configured}>{submitting ? "A entrar..." : "Entrar no painel"}<ArrowRight size={17} /></button>
          </form>
        </div>
      </section>
    </main>
  );
}
