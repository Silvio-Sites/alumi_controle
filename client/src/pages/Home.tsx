import {
  ArrowDownRight,
  ArrowUpRight,
  Banknote,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleDollarSign,
  Clock3,
  CreditCard,
  FilePenLine,
  Landmark,
  Plus,
  ReceiptText,
  Search,
  Trash2,
  WalletCards,
  X,
} from "lucide-react";
import { FormEvent, useMemo, useState } from "react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";

type PaymentMethod = "pix" | "debit" | "credit" | "cash";
type SaleStatus = "pending" | "confirmed";

type SaleForm = {
  id?: number;
  saleDate: string;
  amount: string;
  customerName: string;
  paymentMethod: PaymentMethod;
  status: SaleStatus;
};

const paymentLabels: Record<PaymentMethod, string> = {
  pix: "Pix",
  debit: "Débito",
  credit: "Crédito",
  cash: "Dinheiro",
};

const paymentIcons: Record<PaymentMethod, typeof Banknote> = {
  pix: Landmark,
  debit: CreditCard,
  credit: WalletCards,
  cash: Banknote,
};

const paymentColors: Record<PaymentMethod, string> = {
  pix: "#1f5c4a",
  debit: "#d88368",
  credit: "#6b72ae",
  cash: "#c39a3d",
};

function localDate() {
  const now = new Date();
  const offsetDate = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return offsetDate.toISOString().slice(0, 10);
}

function localMonth() {
  return localDate().slice(0, 7);
}

function formatCurrency(cents: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
  }).format(cents / 100);
}

function formatDate(date: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  })
    .format(new Date(`${date}T12:00:00`))
    .replace(" de ", " ");
}

function monthTitle(month: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    month: "long",
    year: "numeric",
  }).format(new Date(`${month}-01T12:00:00`));
}

function parseAmountToCents(value: string) {
  const source = value.replace(/[^\d,.]/g, "");
  if (!source) return 0;
  const normalized = source.includes(",")
    ? source.replace(/\./g, "").replace(",", ".")
    : source.includes(".") && /\.\d{1,2}$/.test(source)
      ? source
      : source.replace(/\./g, "");
  const amount = Number(normalized);
  return Number.isFinite(amount) ? Math.round(amount * 100) : 0;
}

function formatAmountInput(value: string) {
  return value.replace(/[^\d,.]/g, "");
}

function emptyForm(): SaleForm {
  return {
    saleDate: localDate(),
    amount: "",
    customerName: "",
    paymentMethod: "pix",
    status: "pending",
  };
}

function SummaryCard({
  eyebrow,
  value,
  detail,
  tone,
  icon,
}: {
  eyebrow: string;
  value: string;
  detail: string;
  tone: "green" | "cream" | "coral" | "ink";
  icon: React.ReactNode;
}) {
  return (
    <div className={`summary-card summary-card-${tone}`}>
      <div className="summary-card-top">
        <span className="eyebrow">{eyebrow}</span>
        <span className="summary-icon">{icon}</span>
      </div>
      <strong>{value}</strong>
      <span className="summary-detail">{detail}</span>
    </div>
  );
}

export default function Home() {
  const [selectedMonth, setSelectedMonth] = useState(localMonth);
  const [form, setForm] = useState<SaleForm>(emptyForm);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | SaleStatus>("all");
  const [methodFilter, setMethodFilter] = useState<"all" | PaymentMethod>("all");

  const salesQuery = trpc.sales.list.useQuery({ month: selectedMonth });
  const utils = trpc.useUtils();
  const createSale = trpc.sales.create.useMutation({
    onSuccess: async () => {
      await utils.sales.list.invalidate();
      setForm(emptyForm());
      toast.success("Venda registada e guardada.");
    },
    onError: error => toast.error(error.message || "Não foi possível registar a venda."),
  });
  const updateSale = trpc.sales.update.useMutation({
    onSuccess: async () => {
      await utils.sales.list.invalidate();
      setForm(emptyForm());
      toast.success("Venda atualizada.");
    },
    onError: error => toast.error(error.message || "Não foi possível atualizar a venda."),
  });
  const setStatus = trpc.sales.setStatus.useMutation({
    onSuccess: async (_, variables) => {
      await utils.sales.list.invalidate();
      toast.success(variables.status === "confirmed" ? "Pagamento confirmado." : "Venda reaberta.");
    },
    onError: error => toast.error(error.message || "Não foi possível alterar o estado."),
  });
  const removeSale = trpc.sales.remove.useMutation({
    onSuccess: async () => {
      await utils.sales.list.invalidate();
      toast.success("Venda eliminada.");
    },
    onError: error => toast.error(error.message || "Não foi possível eliminar a venda."),
  });

  const sales = salesQuery.data ?? [];
  const monthLabel = monthTitle(selectedMonth);

  const stats = useMemo(() => {
    const total = sales.reduce((sum, sale) => sum + sale.amountCents, 0);
    const confirmed = sales.filter(sale => sale.status === "confirmed");
    const pending = sales.filter(sale => sale.status === "pending");
    const byMethod = (Object.keys(paymentLabels) as PaymentMethod[]).map(method => ({
      method,
      amount: sales.filter(sale => sale.paymentMethod === method).reduce((sum, sale) => sum + sale.amountCents, 0),
    }));
    return {
      total,
      count: sales.length,
      confirmedAmount: confirmed.reduce((sum, sale) => sum + sale.amountCents, 0),
      confirmedCount: confirmed.length,
      pendingAmount: pending.reduce((sum, sale) => sum + sale.amountCents, 0),
      pendingCount: pending.length,
      byMethod,
    };
  }, [sales]);

  const filteredSales = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    return sales.filter(sale => {
      const matchesSearch = !term || sale.customerName.toLocaleLowerCase().includes(term);
      const matchesStatus = statusFilter === "all" || sale.status === statusFilter;
      const matchesMethod = methodFilter === "all" || sale.paymentMethod === methodFilter;
      return matchesSearch && matchesStatus && matchesMethod;
    });
  }, [sales, search, statusFilter, methodFilter]);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const amountCents = parseAmountToCents(form.amount);
    if (!form.customerName.trim()) {
      toast.error("Informe o nome do cliente.");
      return;
    }
    if (!form.saleDate) {
      toast.error("Informe a data da venda.");
      return;
    }
    if (!amountCents) {
      toast.error("Informe um valor maior que zero.");
      return;
    }
    const payload = {
      saleDate: form.saleDate,
      amountCents,
      customerName: form.customerName.trim(),
      paymentMethod: form.paymentMethod,
      status: form.status,
    } as const;
    if (form.id) {
      updateSale.mutate({ ...payload, id: form.id });
    } else {
      createSale.mutate(payload);
    }
  };

  const startEdit = (sale: (typeof sales)[number]) => {
    setForm({
      id: sale.id,
      saleDate: sale.saleDate,
      amount: (sale.amountCents / 100).toFixed(2).replace(".", ","),
      customerName: sale.customerName,
      paymentMethod: sale.paymentMethod,
      status: sale.status,
    });
    document.getElementById("nova-venda")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("all");
    setMethodFilter("all");
  };

  const isSaving = createSale.isPending || updateSale.isPending;
  const hasFilters = Boolean(search || statusFilter !== "all" || methodFilter !== "all");

  return (
    <main className="app-shell">
      <div className="paper-grain" aria-hidden="true" />
      <header className="topbar page-width">
        <div className="brand-lockup">
          <div className="brand-mark">VM</div>
          <div>
            <p className="brand-name">Vendas do mês</p>
            <p className="brand-caption">Caderno de caixa digital</p>
          </div>
        </div>
        <div className="topbar-actions">
          <div className="month-picker compact-picker">
            <CalendarDays size={16} strokeWidth={1.8} />
            <input
              aria-label="Escolher mês"
              type="month"
              value={selectedMonth}
              onChange={event => setSelectedMonth(event.target.value)}
            />
          </div>
          <div className="avatar">S</div>
        </div>
      </header>

      <section className="hero page-width">
        <div className="hero-copy">
          <div className="kicker"><span className="kicker-dot" /> Visão geral · {monthLabel}</div>
          <h1>O seu mês,<br /><em>em ordem.</em></h1>
          <p>Registe cada venda, confirme os pagamentos e saiba exatamente como está o seu caixa.</p>
        </div>
        <div className="hero-note">
          <span className="note-line" />
          <p>“Tudo o que é registado<br />fica mais fácil de acompanhar.”</p>
        </div>
      </section>

      <section className="page-width summary-grid" aria-label="Resumo do mês">
        <SummaryCard
          eyebrow="Total vendido"
          value={formatCurrency(stats.total)}
          detail={`${stats.count} ${stats.count === 1 ? "venda registada" : "vendas registadas"}`}
          tone="green"
          icon={<CircleDollarSign size={21} />}
        />
        <SummaryCard
          eyebrow="Confirmadas"
          value={formatCurrency(stats.confirmedAmount)}
          detail={`${stats.confirmedCount} ${stats.confirmedCount === 1 ? "pagamento confirmado" : "pagamentos confirmados"}`}
          tone="cream"
          icon={<CheckCircle2 size={21} />}
        />
        <SummaryCard
          eyebrow="A confirmar"
          value={formatCurrency(stats.pendingAmount)}
          detail={`${stats.pendingCount} ${stats.pendingCount === 1 ? "venda pendente" : "vendas pendentes"}`}
          tone="coral"
          icon={<Clock3 size={21} />}
        />
        <SummaryCard
          eyebrow="Ticket médio"
          value={stats.count ? formatCurrency(Math.round(stats.total / stats.count)) : formatCurrency(0)}
          detail="por venda neste mês"
          tone="ink"
          icon={<ArrowUpRight size={21} />}
        />
      </section>

      <section className="page-width workspace">
        <aside className="entry-panel" id="nova-venda">
          <div className="section-heading">
            <div>
              <span className="section-index">01 / REGISTO</span>
              <h2>{form.id ? "Editar venda" : "Nova venda"}</h2>
            </div>
            {form.id && (
              <button className="icon-button" type="button" onClick={() => setForm(emptyForm())} aria-label="Cancelar edição">
                <X size={18} />
              </button>
            )}
          </div>
          <p className="section-intro">Preencha os detalhes abaixo. Leva menos de um minuto.</p>

          <form onSubmit={submit} className="sale-form">
            <label className="field-label" htmlFor="saleDate">Data da venda</label>
            <div className="input-wrap"><CalendarDays size={17} /><input id="saleDate" type="date" value={form.saleDate} onChange={event => setForm(current => ({ ...current, saleDate: event.target.value }))} /></div>

            <label className="field-label" htmlFor="amount">Valor recebido</label>
            <div className="input-wrap amount-input"><span className="currency-prefix">R$</span><input id="amount" inputMode="decimal" placeholder="0,00" value={form.amount} onChange={event => setForm(current => ({ ...current, amount: formatAmountInput(event.target.value) }))} /><span className="amount-suffix">BRL</span></div>

            <label className="field-label" htmlFor="customerName">Nome do cliente</label>
            <div className="input-wrap"><ReceiptText size={17} /><input id="customerName" placeholder="Ex.: Márcio" value={form.customerName} onChange={event => setForm(current => ({ ...current, customerName: event.target.value }))} /></div>

            <span className="field-label">Como foi pago?</span>
            <div className="payment-options">
              {(Object.keys(paymentLabels) as PaymentMethod[]).map(method => {
                const Icon = paymentIcons[method];
                const active = form.paymentMethod === method;
                return (
                  <button key={method} type="button" className={`payment-option ${active ? "active" : ""}`} onClick={() => setForm(current => ({ ...current, paymentMethod: method }))}>
                    <Icon size={16} />
                    <span>{paymentLabels[method]}</span>
                    {active && <Check size={14} className="payment-check" />}
                  </button>
                );
              })}
            </div>

            <div className="status-field">
              <span className="field-label">Estado do pagamento</span>
              <div className="status-toggle" role="group" aria-label="Estado do pagamento">
                <button type="button" className={form.status === "pending" ? "active pending" : ""} onClick={() => setForm(current => ({ ...current, status: "pending" }))}><span className="status-dot pending-dot" /> Pendente</button>
                <button type="button" className={form.status === "confirmed" ? "active confirmed" : ""} onClick={() => setForm(current => ({ ...current, status: "confirmed" }))}><CheckCircle2 size={14} /> Confirmado</button>
              </div>
            </div>

            <button className="primary-button" type="submit" disabled={isSaving}>
              <Plus size={18} /> {isSaving ? "A guardar..." : form.id ? "Guardar alterações" : "Registar venda"}
            </button>
          </form>
        </aside>

        <section className="ledger-panel" aria-label="Lista de vendas">
          <div className="section-heading ledger-heading">
            <div>
              <span className="section-index">02 / MOVIMENTOS</span>
              <h2>Vendas de {monthLabel}</h2>
            </div>
            <span className="record-count">{filteredSales.length} de {sales.length}</span>
          </div>

          <div className="filters-bar">
            <div className="search-wrap"><Search size={17} /><input aria-label="Pesquisar por cliente" placeholder="Pesquisar cliente..." value={search} onChange={event => setSearch(event.target.value)} /></div>
            <label className="select-wrap"><span className="sr-only">Filtrar estado</span><select value={statusFilter} onChange={event => setStatusFilter(event.target.value as "all" | SaleStatus)}><option value="all">Todos os estados</option><option value="confirmed">Confirmadas</option><option value="pending">Pendentes</option></select><ChevronDown size={15} /></label>
            <label className="select-wrap"><span className="sr-only">Filtrar método</span><select value={methodFilter} onChange={event => setMethodFilter(event.target.value as "all" | PaymentMethod)}><option value="all">Todos os métodos</option>{(Object.keys(paymentLabels) as PaymentMethod[]).map(method => <option key={method} value={method}>{paymentLabels[method]}</option>)}</select><ChevronDown size={15} /></label>
            {hasFilters && <button type="button" className="clear-filters" onClick={clearFilters}>Limpar <X size={13} /></button>}
          </div>

          <div className="method-strip">
            {stats.byMethod.map(item => {
              const width = stats.total ? Math.max(5, (item.amount / stats.total) * 100) : 5;
              return <div className="method-stat" key={item.method}><div className="method-stat-head"><span><i style={{ backgroundColor: paymentColors[item.method] }} />{paymentLabels[item.method]}</span><strong>{formatCurrency(item.amount)}</strong></div><div className="method-bar"><span style={{ width: `${width}%`, backgroundColor: paymentColors[item.method] }} /></div></div>;
            })}
          </div>

          <div className="ledger-table-head"><span>Cliente / data</span><span>Método</span><span>Estado</span><span>Valor</span><span aria-hidden="true" /></div>
          <div className="sales-list">
            {salesQuery.isLoading ? (
              <div className="empty-state loading-state"><div className="loading-mark" /><p>A carregar as suas vendas...</p></div>
            ) : salesQuery.isError ? (
              <div className="empty-state"><div className="empty-icon"><ArrowDownRight size={20} /></div><h3>Não foi possível carregar</h3><p>Verifique a ligação e tente novamente.</p><button type="button" className="secondary-button" onClick={() => salesQuery.refetch()}>Tentar novamente</button></div>
            ) : filteredSales.length === 0 ? (
              <div className="empty-state"><div className="empty-icon"><ReceiptText size={20} /></div><h3>{hasFilters ? "Nenhum resultado" : "Ainda não há vendas"}</h3><p>{hasFilters ? "Altere os filtros para ver outros registos." : "A primeira venda do mês pode ser registada no formulário ao lado."}</p>{hasFilters && <button type="button" className="secondary-button" onClick={clearFilters}>Ver todas as vendas</button>}</div>
            ) : (
              filteredSales.map(sale => {
                const MethodIcon = paymentIcons[sale.paymentMethod];
                const isConfirmed = sale.status === "confirmed";
                return (
                  <article className={`sale-row ${isConfirmed ? "is-confirmed" : ""}`} key={sale.id}>
                    <div className="sale-person"><div className={`sale-avatar ${isConfirmed ? "confirmed-avatar" : ""}`}>{sale.customerName.slice(0, 1).toUpperCase()}</div><div><strong>{sale.customerName}</strong><span>{formatDate(sale.saleDate)}</span></div></div>
                    <div className="sale-method"><span className="method-icon" style={{ color: paymentColors[sale.paymentMethod], backgroundColor: `${paymentColors[sale.paymentMethod]}14` }}><MethodIcon size={15} /></span><span>{paymentLabels[sale.paymentMethod]}</span></div>
                    <div><button type="button" className={`status-pill ${isConfirmed ? "status-confirmed" : "status-pending"}`} onClick={() => setStatus.mutate({ id: sale.id, status: isConfirmed ? "pending" : "confirmed" })}>{isConfirmed ? <CheckCircle2 size={14} /> : <span className="status-dot" />}{isConfirmed ? "Confirmado" : "Pendente"}</button></div>
                    <strong className="sale-amount">{formatCurrency(sale.amountCents)}</strong>
                    <div className="row-actions"><button type="button" aria-label={`Editar venda de ${sale.customerName}`} onClick={() => startEdit(sale)}><FilePenLine size={16} /></button><button type="button" aria-label={`Eliminar venda de ${sale.customerName}`} onClick={() => window.confirm(`Eliminar a venda de ${sale.customerName}?`) && removeSale.mutate({ id: sale.id })}><Trash2 size={16} /></button></div>
                  </article>
                );
              })
            )}
          </div>

          <div className="ledger-footer"><span><span className="footer-dot" /> Dados guardados automaticamente</span><span>Última atualização: agora</span></div>
        </section>
      </section>

      <footer className="page-width app-footer"><span>Vendas do mês</span><span>Um registo claro para cada venda.</span></footer>
    </main>
  );
}
