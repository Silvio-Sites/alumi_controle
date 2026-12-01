import {
  ArrowDownRight,
  ArrowUpRight,
  Banknote,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  Clock3,
  CreditCard,
  Download,
  FilePenLine,
  FileText,
  FolderArchive,
  Landmark,
  LockKeyhole,
  LogOut,
  Plus,
  ReceiptText,
  Search,
  Trash2,
  WalletCards,
  X,
} from "lucide-react";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";

type PaymentMethod = "pix" | "debit" | "credit" | "cash";
type SaleStatus = "pending" | "confirmed";

type SaleForm = {
  id?: number;
  saleDate: string;
  amount: string;
  customerName: string;
  notes: string;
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

function nextMonth(month: string) {
  const date = new Date(`${month}-01T12:00:00`);
  date.setMonth(date.getMonth() + 1);
  return date.toISOString().slice(0, 7);
}

function previousMonth(month: string) {
  const date = new Date(`${month}-01T12:00:00`);
  date.setMonth(date.getMonth() - 1);
  return date.toISOString().slice(0, 7);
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
    notes: "",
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
  const [showClosing, setShowClosing] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  const salesQuery = trpc.sales.list.useQuery({ month: selectedMonth });
  const closuresQuery = trpc.closures.list.useQuery();
  const utils = trpc.useUtils();
  const closeMonth = trpc.closures.close.useMutation({
    onSuccess: async () => {
      await utils.closures.list.invalidate();
      await utils.sales.list.invalidate();
      setShowClosing(false);
      const newMonth = nextMonth(selectedMonth);
      setSelectedMonth(newMonth);
      setForm({ ...emptyForm(), saleDate: `${newMonth}-01` });
      toast.success("Mês fechado. O próximo mês já está pronto para receber vendas.");
    },
    onError: error => toast.error(error.message || "Não foi possível fechar o mês."),
  });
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
  const closures = closuresQuery.data ?? [];
  const selectedClosure = closures.find(closure => closure.month === selectedMonth);

  useEffect(() => {
    if (!closuresQuery.data || selectedMonth !== localMonth()) return;
    const closedMonths = new Set(closuresQuery.data.map(closure => closure.month));
    let firstOpenMonth = localMonth();
    while (closedMonths.has(firstOpenMonth)) firstOpenMonth = nextMonth(firstOpenMonth);
    if (firstOpenMonth !== selectedMonth) {
      setSelectedMonth(firstOpenMonth);
      setForm({ ...emptyForm(), saleDate: `${firstOpenMonth}-01` });
    }
  }, [closuresQuery.data, selectedMonth]);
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

  const closingByDay = useMemo(() => {
    const grouped = new Map<string, { date: string; count: number; total: number; byMethod: Record<PaymentMethod, number> }>();
    sales.forEach(sale => {
      const current = grouped.get(sale.saleDate) ?? {
        date: sale.saleDate,
        count: 0,
        total: 0,
        byMethod: { pix: 0, debit: 0, credit: 0, cash: 0 },
      };
      current.count += 1;
      current.total += sale.amountCents;
      current.byMethod[sale.paymentMethod] += sale.amountCents;
      grouped.set(sale.saleDate, current);
    });
    return [...grouped.values()].sort((a, b) => a.date.localeCompare(b.date));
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
    if (selectedClosure) {
      toast.error("Este mês já foi fechado. Escolha um mês aberto para lançar uma venda.");
      return;
    }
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
      notes: form.notes.trim() || undefined,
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
      notes: sale.notes ?? "",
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
  const isMonthClosed = Boolean(selectedClosure);

  const logout = async () => {
    const response = await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
    if (!response.ok) toast.error("Não foi possível terminar a sessão.");
    else window.location.reload();
  };

  return (
    <main className="app-shell">
      <div className="paper-grain" aria-hidden="true" />
      <header className="topbar page-width">
        <div className="brand-lockup">
          <img className="brand-logo-image" src="/alumicalhas-logo.jpeg" alt="Logo Alumicalhas" />
          <div>
            <p className="brand-name">Alumicalhas</p>
            <p className="brand-caption">Controle de vendas</p>
          </div>
        </div>
        <div className="topbar-actions">
          <button className="history-button" type="button" onClick={() => setShowHistory(true)}><FolderArchive size={16} /> Histórico</button>
          <button className="closing-button" type="button" onClick={() => setShowClosing(true)}><CircleDollarSign size={16} /> Fechamento do mês</button>
          <div className="month-navigation" aria-label="Navegação entre meses">
            <button type="button" className="month-nav-button" onClick={() => setSelectedMonth(previousMonth(selectedMonth))} aria-label="Mês anterior" title="Mês anterior"><ChevronLeft size={15} /></button>
            <div className="month-picker compact-picker">
            <CalendarDays size={16} strokeWidth={1.8} />
            <input
              aria-label="Escolher mês"
              type="month"
              value={selectedMonth}
              onChange={event => setSelectedMonth(event.target.value)}
            />
            </div>
            <button type="button" className="month-nav-button" onClick={() => setSelectedMonth(nextMonth(selectedMonth))} aria-label="Mês seguinte" title="Mês seguinte"><ChevronRight size={15} /></button>
          </div>
          <div className="avatar">S</div>
          <button className="logout-button" type="button" onClick={logout} title="Terminar sessão"><LogOut size={15} /><span>Sair</span></button>
        </div>
      </header>

      <section className="hero page-width">
        <div className="hero-copy">
          <div className="kicker"><span className="kicker-dot" /> Visão geral · {monthLabel}</div>
          <h1>As suas vendas,<br /><em>em ordem.</em></h1>
          <p>Registe cada venda, confira os lançamentos e saiba exatamente como fechou o seu caixa.</p>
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
          eyebrow="Conferidas"
          value={formatCurrency(stats.confirmedAmount)}
          detail={`${stats.confirmedCount} ${stats.confirmedCount === 1 ? "venda conferida" : "vendas conferidas"}`}
          tone="cream"
          icon={<CheckCircle2 size={21} />}
        />
        <SummaryCard
          eyebrow="Por conferir"
          value={formatCurrency(stats.pendingAmount)}
          detail={`${stats.pendingCount} ${stats.pendingCount === 1 ? "venda por conferir" : "vendas por conferir"}`}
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
          {isMonthClosed && <div className="closed-banner"><LockKeyhole size={15} /><span><strong>Mês fechado</strong><small>Este período está arquivado e só pode ser consultado.</small></span></div>}

          <form onSubmit={submit} className="sale-form">
            <fieldset disabled={isMonthClosed} className="form-fieldset">
            <label className="field-label" htmlFor="saleDate">Data da venda</label>
            <div className="input-wrap"><CalendarDays size={17} /><input id="saleDate" type="date" value={form.saleDate} onChange={event => setForm(current => ({ ...current, saleDate: event.target.value }))} /></div>

            <label className="field-label" htmlFor="amount">Valor recebido</label>
            <div className="input-wrap amount-input"><span className="currency-prefix">R$</span><input id="amount" inputMode="decimal" placeholder="0,00" value={form.amount} onChange={event => setForm(current => ({ ...current, amount: formatAmountInput(event.target.value) }))} /><span className="amount-suffix">BRL</span></div>

            <label className="field-label" htmlFor="customerName">Nome do cliente</label>
            <div className="input-wrap"><ReceiptText size={17} /><input id="customerName" placeholder="Ex.: Márcio" value={form.customerName} onChange={event => setForm(current => ({ ...current, customerName: event.target.value }))} /></div>

            <label className="field-label" htmlFor="notes">Observação (opcional)</label>
            <div className="textarea-wrap"><FileText size={17} /><textarea id="notes" placeholder="Ex.: pedido entregue, número do pedido..." value={form.notes} onChange={event => setForm(current => ({ ...current, notes: event.target.value }))} rows={2} /></div>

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
              <span className="field-label">Conferência da venda</span>
              <div className="status-toggle" role="group" aria-label="Conferência da venda">
                <button type="button" className={form.status === "pending" ? "active pending" : ""} onClick={() => setForm(current => ({ ...current, status: "pending" }))}><span className="status-dot pending-dot" /> Por conferir</button>
                <button type="button" className={form.status === "confirmed" ? "active confirmed" : ""} onClick={() => setForm(current => ({ ...current, status: "confirmed" }))}><CheckCircle2 size={14} /> Conferida</button>
              </div>
            </div>

            <button className="primary-button" type="submit" disabled={isSaving}>
              <Plus size={18} /> {isSaving ? "A guardar..." : form.id ? "Guardar alterações" : "Registar venda"}
            </button>
            </fieldset>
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
            <label className="select-wrap"><span className="sr-only">Filtrar conferência</span><select value={statusFilter} onChange={event => setStatusFilter(event.target.value as "all" | SaleStatus)}><option value="all">Todas as vendas</option><option value="confirmed">Conferidas</option><option value="pending">Por conferir</option></select><ChevronDown size={15} /></label>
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
                    <div className="sale-person"><div className={`sale-avatar ${isConfirmed ? "confirmed-avatar" : ""}`}>{sale.customerName.slice(0, 1).toUpperCase()}</div><div><strong>{sale.customerName}</strong><span>{formatDate(sale.saleDate)}</span>{sale.notes && <span className="sale-note" title={sale.notes}><FileText size={11} /> {sale.notes}</span>}</div></div>
                    <div className="sale-method"><span className="method-icon" style={{ color: paymentColors[sale.paymentMethod], backgroundColor: `${paymentColors[sale.paymentMethod]}14` }}><MethodIcon size={15} /></span><span>{paymentLabels[sale.paymentMethod]}</span></div>
                    <div><button type="button" className={`status-pill ${isConfirmed ? "status-confirmed" : "status-pending"}`} onClick={() => setStatus.mutate({ id: sale.id, status: isConfirmed ? "pending" : "confirmed" })}>{isConfirmed ? <CheckCircle2 size={14} /> : <span className="status-dot" />}{isConfirmed ? "Conferida" : "Por conferir"}</button></div>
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

      {showClosing && (
        <div className="modal-backdrop" role="presentation" onMouseDown={event => event.target === event.currentTarget && setShowClosing(false)}>
          <section className="closing-modal" role="dialog" aria-modal="true" aria-labelledby="closing-title">
            <div className="closing-modal-header"><div className="closing-brand-line"><img className="closing-logo" src="/alumicalhas-logo.jpeg" alt="Logo Alumicalhas" /><div><span className="section-index">FECHAMENTO DO MÊS</span><h2 id="closing-title">Resumo de {monthLabel}</h2><p>{selectedClosure ? "Este mês está fechado e guardado no histórico." : "Confira tudo antes de arquivar este mês e começar o próximo."}</p></div></div><button className="icon-button" type="button" onClick={() => setShowClosing(false)} aria-label="Fechar fechamento"><X size={18} /></button></div>
            <div className="closing-total"><span>Total do mês</span><strong>{formatCurrency(stats.total)}</strong><small>{stats.count} {stats.count === 1 ? "venda lançada" : "vendas lançadas"}</small></div>
            <div className="closing-method-grid">{stats.byMethod.map(item => <div className="closing-method" key={item.method}><span><i style={{ backgroundColor: paymentColors[item.method] }} />{paymentLabels[item.method]}</span><strong>{formatCurrency(item.amount)}</strong></div>)}</div>
            <div className="closing-days-heading"><span>Dia</span><span>Formas de pagamento</span><span>Total do dia</span></div>
            <div className="closing-days">{closingByDay.length === 0 ? <div className="closing-empty">Ainda não há vendas neste mês.</div> : closingByDay.map(day => <div className="closing-day" key={day.date}><div className="closing-day-date"><strong>{new Intl.DateTimeFormat("pt-BR", { day: "2-digit" }).format(new Date(`${day.date}T12:00:00`))}</strong><span>{new Intl.DateTimeFormat("pt-BR", { weekday: "short" }).format(new Date(`${day.date}T12:00:00`))} · {day.count} {day.count === 1 ? "venda" : "vendas"}</span></div><div className="closing-day-methods">{(Object.keys(paymentLabels) as PaymentMethod[]).filter(method => day.byMethod[method] > 0).map(method => <span key={method}><i style={{ backgroundColor: paymentColors[method] }} />{paymentLabels[method]} {formatCurrency(day.byMethod[method])}</span>)}</div><strong className="closing-day-total">{formatCurrency(day.total)}</strong></div>)}</div>
            <div className="closing-modal-footer"><span><span className="footer-dot" /> {selectedClosure ? `Arquivado em ${new Date(selectedClosure.closedAt).toLocaleDateString("pt-BR")}` : "Ainda aberto para lançamentos"}</span><div className="closing-actions"><button className="secondary-button" type="button" onClick={() => window.print()}><Download size={16} /> Baixar PDF / imprimir</button>{selectedClosure ? <button className="primary-button" type="button" onClick={() => { const newMonth = nextMonth(selectedMonth); setSelectedMonth(newMonth); setForm({ ...emptyForm(), saleDate: `${newMonth}-01` }); setShowClosing(false); }}><Plus size={16} /> Iniciar novo mês</button> : <button className="primary-button" type="button" disabled={closeMonth.isPending} onClick={() => window.confirm(`Fechar ${monthLabel} e iniciar o próximo mês? Depois do fechamento, este período ficará apenas para consulta.`) && closeMonth.mutate({ month: selectedMonth })}><LockKeyhole size={16} /> {closeMonth.isPending ? "A fechar..." : "Fechar mês e iniciar novo"}</button>}</div></div>
          </section>
        </div>
      )}

      {showHistory && (
        <div className="modal-backdrop" role="presentation" onMouseDown={event => event.target === event.currentTarget && setShowHistory(false)}>
          <section className="closing-modal history-modal" role="dialog" aria-modal="true" aria-labelledby="history-title">
            <div className="closing-modal-header"><div><span className="section-index">BASE DE MESES</span><h2 id="history-title">Histórico da Alumicalhas</h2><p>Os fechamentos ficam guardados aqui para consulta e impressão.</p></div><button className="icon-button" type="button" onClick={() => setShowHistory(false)} aria-label="Fechar histórico"><X size={18} /></button></div>
            <div className="history-list">{closures.length === 0 ? <div className="closing-empty">Nenhum mês foi fechado ainda. O primeiro fechamento aparecerá aqui.</div> : closures.map(closure => <button type="button" className="history-item" key={closure.month} onClick={() => { setSelectedMonth(closure.month); setShowHistory(false); }}><span className="history-month"><FolderArchive size={17} /><strong>{monthTitle(closure.month)}</strong></span><span className="history-meta">{closure.saleCount} {closure.saleCount === 1 ? "venda" : "vendas"} · fechado em {new Date(closure.closedAt).toLocaleDateString("pt-BR")}</span><strong className="history-total">{formatCurrency(closure.totalCents)}</strong></button>)}</div>
            <div className="closing-modal-footer"><span><span className="footer-dot" /> Base persistente de meses anteriores</span><div className="history-footer-actions"><button className="secondary-button" type="button" onClick={() => { setSelectedMonth(localMonth()); setShowHistory(false); }}>Ir para o mês actual</button><button className="primary-button" type="button" onClick={() => setShowHistory(false)}>Fechar histórico</button></div></div>
          </section>
        </div>
      )}
    </main>
  );
}
