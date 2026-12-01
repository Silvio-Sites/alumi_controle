import type { Session } from "@supabase/supabase-js";
import { ArrowRight, Check, KeyRound, Mail, ShieldCheck } from "lucide-react";
import { FormEvent, ReactNode, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type AuthMode = "login" | "signup";

type AuthGateProps = {
  children: ReactNode;
};

export default function AuthGate({ children }: AuthGateProps) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    let active = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (active) {
        setSession(data.session);
        setLoading(false);
      }
    });

    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setLoading(false);
    });

    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setErrorMessage("");
    setNotice("");
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!supabase) return;

    setSubmitting(true);
    setErrorMessage("");
    setNotice("");

    const result =
      mode === "login"
        ? await supabase.auth.signInWithPassword({ email: email.trim(), password })
        : await supabase.auth.signUp({ email: email.trim(), password });

    setSubmitting(false);

    if (result.error) {
      setErrorMessage(result.error.message);
      return;
    }

    if (mode === "signup" && !result.data.session) {
      setNotice("Conta criada. Verifique o seu email para confirmar o acesso antes de entrar.");
    }
  };

  if (loading) {
    return (
      <main className="auth-shell auth-loading-screen">
        <div className="auth-loading-mark" />
        <p>A preparar o seu acesso...</p>
      </main>
    );
  }

  if (!supabase) {
    return (
      <main className="auth-shell">
        <section className="auth-card auth-config-error">
          <KeyRound size={24} />
          <h1>Autenticação ainda não configurada</h1>
          <p>Adicione as credenciais do projeto Supabase para abrir o painel.</p>
        </section>
      </main>
    );
  }

  if (session) return <>{children}</>;

  return (
    <main className="auth-shell">
      <section className="auth-card">
        <div className="auth-intro">
          <div className="auth-brand">
            <img src="/alumicalhas-logo.jpeg" alt="Logo Alumicalhas" />
            <div>
              <strong>Alumicalhas</strong>
              <span>Controle de vendas</span>
            </div>
          </div>
          <span className="auth-kicker">Acesso privado · Supabase Auth</span>
          <h1>O seu caixa,<br /><em>sempre protegido.</em></h1>
          <p>Entre para registar vendas, acompanhar pagamentos e guardar o fecho de cada mês com segurança.</p>
          <div className="auth-benefits">
            <span><Check size={14} /> Dados acessíveis apenas à sua conta</span>
            <span><ShieldCheck size={14} /> Sessão segura com email e palavra-passe</span>
          </div>
        </div>

        <div className="auth-form-panel">
          <div className="auth-form-heading">
            <span className="section-index">{mode === "login" ? "ENTRAR" : "PRIMEIRO ACESSO"}</span>
            <h2>{mode === "login" ? "Bem-vindo de volta" : "Criar conta"}</h2>
            <p>{mode === "login" ? "Use os seus dados para abrir o painel." : "Crie o acesso que vai usar para gerir as vendas."}</p>
          </div>

          <form className="auth-form" onSubmit={submit}>
            <label className="auth-label" htmlFor="auth-email">Email</label>
            <div className="auth-input-wrap">
              <Mail size={17} />
              <input id="auth-email" type="email" autoComplete="email" placeholder="nome@empresa.com" value={email} onChange={event => setEmail(event.target.value)} required />
            </div>

            <label className="auth-label" htmlFor="auth-password">Palavra-passe</label>
            <div className="auth-input-wrap">
              <KeyRound size={17} />
              <input id="auth-password" type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} placeholder="Mínimo de 6 caracteres" minLength={6} value={password} onChange={event => setPassword(event.target.value)} required />
            </div>

            {errorMessage && <p className="auth-message auth-error" role="alert">{errorMessage}</p>}
            {notice && <p className="auth-message auth-notice" role="status">{notice}</p>}

            <button className="auth-submit" type="submit" disabled={submitting}>
              {submitting ? "A validar..." : mode === "login" ? "Entrar no painel" : "Criar acesso"}
              <ArrowRight size={17} />
            </button>
          </form>

          <p className="auth-switch">
            {mode === "login" ? "Ainda não tem uma conta?" : "Já tem uma conta?"}{" "}
            <button type="button" onClick={() => switchMode(mode === "login" ? "signup" : "login")}>
              {mode === "login" ? "Criar acesso" : "Entrar"}
            </button>
          </p>
        </div>
      </section>
    </main>
  );
}
