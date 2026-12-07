const _dl = (name, text, mime) => {
  const b = new Blob([text], { type: mime || "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(b);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 500);
};
const _Inp = ({ label, children, w }) => /* @__PURE__ */ React.createElement("div", { className: "field", style: { marginBottom: 0, minWidth: w || 0 } }, /* @__PURE__ */ React.createElement("label", { className: "field-label" }, label), children);
const _Range = ({ from, to, setFrom, setTo }) => /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(_Inp, { label: "From" }, /* @__PURE__ */ React.createElement("input", { type: "date", className: "field-input", value: from, onChange: (e) => setFrom(e.target.value) })), /* @__PURE__ */ React.createElement(_Inp, { label: "To" }, /* @__PURE__ */ React.createElement("input", { type: "date", className: "field-input", value: to, onChange: (e) => setTo(e.target.value) })));
const _validInv = (i) => i.status !== "Draft" && i.status !== "Cancelled";
const _sgn = (i) => i.docType === "CREDIT NOTE" ? -1 : 1;
const _bar = (pct, color) => /* @__PURE__ */ React.createElement("div", { style: { height: 8, borderRadius: 4, background: "var(--border)", overflow: "hidden", minWidth: 80 } }, /* @__PURE__ */ React.createElement("div", { style: { width: Math.max(0, Math.min(100, pct)) + "%", height: "100%", background: color || "var(--primary)" } }));
const BankingOverviewPage = ({ go }) => {
  const tb = getTrialBalance(today());
  const bal = (k) => (tb.find((r) => r.account === k) || { balance: 0 }).balance;
  const txns = S.get(SK.BANK, []) || [];
  const accts = getBankAccounts().map((a) => {
    const mine = txns.filter((t) => (t.acctId || "PRIMARY") === a.id);
    const un = mine.filter((t) => !t.matched);
    return { ...a, book: bal(bankLedgerKey(a.id)), unCount: un.length, unIn: un.filter((t) => t.type === "credit").reduce((s, t) => s + (parseFloat(t.amount) || 0), 0), unOut: un.filter((t) => t.type !== "credit").reduce((s, t) => s + (parseFloat(t.amount) || 0), 0), total: mine.length };
  });
  const cash = bal("CASH_IN_HAND");
  const bankTot = accts.reduce((s, a) => s + a.book, 0);
  const unTotal = accts.reduce((s, a) => s + a.unCount, 0);
  return /* @__PURE__ */ React.createElement(PageShell, null, /* @__PURE__ */ React.createElement(PrHead, { title: "Banking overview", sub: "All bank accounts and cash at a glance" }, /* @__PURE__ */ React.createElement("button", { className: "btn btn-primary", onClick: () => go("bankrecon") }, "Open Bank Reconciliation")), /* @__PURE__ */ React.createElement(KpiStrip, { items: [{ label: "Cash in hand", value: fmt(cash) }, { label: "Bank balance (books)", value: fmt(bankTot), color: "var(--primary2)" }, { label: "Uncategorised transactions", value: String(unTotal), color: unTotal ? "var(--red)" : "var(--green)" }] }), unTotal > 0 && /* @__PURE__ */ React.createElement(InfoNote, { tone: "warn" }, unTotal, " bank line", unTotal === 1 ? "" : "s", " are not matched to an invoice, bill or ledger yet. ", /* @__PURE__ */ React.createElement("span", { style: { color: "var(--primary2)", cursor: "pointer", fontWeight: 700 }, onClick: () => go("bankrecon") }, "Categorise now \u203A")), /* @__PURE__ */ React.createElement(Wrap, { min: 760 }, /* @__PURE__ */ React.createElement(HeadRow, null, /* @__PURE__ */ React.createElement("th", { style: th }, "Account"), /* @__PURE__ */ React.createElement("th", { style: th }, "Bank / A/c no."), /* @__PURE__ */ React.createElement("th", { style: thR }, "Uncategorised"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Unmatched in"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Unmatched out"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Balance in books")), /* @__PURE__ */ React.createElement("tbody", null, accts.map((a) => /* @__PURE__ */ React.createElement("tr", { key: a.id, style: { borderBottom: "1px solid var(--border)", cursor: "pointer" }, onClick: () => go("bankrecon") }, /* @__PURE__ */ React.createElement("td", { style: { ...td, fontWeight: 700, color: "var(--primary2)" } }, a.name), /* @__PURE__ */ React.createElement("td", { style: td }, [a.bankName, a.accountNo && "xxxx" + String(a.accountNo).slice(-4)].filter(Boolean).join(" \xB7 ") || "\u2014"), /* @__PURE__ */ React.createElement("td", { style: { ...tdR, color: a.unCount ? "var(--red)" : "var(--text3)", fontWeight: 700 } }, a.unCount || "\u2014"), /* @__PURE__ */ React.createElement("td", { style: tdR }, fmt(a.unIn)), /* @__PURE__ */ React.createElement("td", { style: tdR }, fmt(a.unOut)), /* @__PURE__ */ React.createElement("td", { style: { ...tdR, fontWeight: 700 } }, fmt(a.book)))))));
};
const VendorCreditsPage = ({ currentUser }) => {
  const [list, setList] = useState(() => S.get(XK.VCREDIT, []) || []);
  const [f, setF] = useState(null);
  const vendors = getVendorList().map((v) => v.name);
  const expAccts = getAllAccounts().filter((a) => a.type === "expense" || a.key === "INVENTORY");
  const blank = () => ({ id: Date.now().toString(), date: today(), vendor: "", billNo: "", account: "COGS", amount: "", gstRate: "18", reason: "" });
  const save = () => {
    const amt = parseFloat(f.amount) || 0;
    if (!f.vendor.trim() || amt <= 0) {
      toast.error("Vendor and amount are required");
      return;
    }
    if (isLockedDate(f.date, "accountant")) {
      toast.error("This date is locked (Transaction Locking)");
      return;
    }
    const gst = r2(amt * (parseFloat(f.gstRate) || 0) / 100);
    const total = r2(amt + gst);
    const { no, commit } = nextDocNo("VC");
    const lines = [{ account: "TRADE_PAYABLE", debit: total, credit: 0 }, { account: f.account, debit: 0, credit: amt }];
    if (gst > 0) lines.push({ account: "INPUT_GST", debit: 0, credit: gst });
    const jv = saveManualJournalEntry({ date: f.date, narration: `Vendor credit ${no} \u2014 ${f.vendor}${f.billNo ? " (bill " + f.billNo + ")" : ""}`, referenceNo: no, lines });
    if (!jv) return;
    commit();
    const rec = { ...f, no, amount: amt, gst, total, jvId: jv.id };
    const u = [...list, rec];
    setList(u);
    S.set(XK.VCREDIT, u);
    logAudit("VENDOR_CREDIT_CREATED", `${no} \u2014 ${f.vendor} \u2014 ${fmt(total)}`, currentUser);
    toast.success("Vendor credit " + no + " posted");
    setF(null);
  };
  const del = (c) => {
    if (!window.confirm("Delete " + c.no + "? Its journal entry is removed too.")) return;
    if (isLockedDate(c.date, "accountant")) {
      toast.error("This date is locked");
      return;
    }
    try {
      deleteManualJournalEntry(c.jvId);
    } catch (e) {
    }
    const u = list.filter((x) => x.id !== c.id);
    setList(u);
    S.set(XK.VCREDIT, u);
    logAudit("VENDOR_CREDIT_DELETED", c.no, currentUser);
  };
  return /* @__PURE__ */ React.createElement(PageShell, null, /* @__PURE__ */ React.createElement(PrHead, { title: "Vendor credits", sub: "Debit notes you receive from suppliers (returns, discounts) \u2014 reduces what you owe" }, /* @__PURE__ */ React.createElement("button", { className: "btn btn-primary", onClick: () => setF(blank()) }, "+ New vendor credit")), /* @__PURE__ */ React.createElement(KpiStrip, { items: [{ label: "Vendor credits", value: String(list.length) }, { label: "Total credit value", value: fmt(list.reduce((s, c) => s + c.total, 0)), color: "var(--green)" }] }), f && /* @__PURE__ */ React.createElement("div", { className: "card", style: { padding: 14, marginBottom: 14 } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 12, flexWrap: "wrap", alignItems: "flex-end" } }, /* @__PURE__ */ React.createElement(_Inp, { label: "Date" }, /* @__PURE__ */ React.createElement("input", { type: "date", className: "field-input", value: f.date, onChange: (e) => setF({ ...f, date: e.target.value }) })), /* @__PURE__ */ React.createElement(_Inp, { label: "Vendor", w: 220 }, /* @__PURE__ */ React.createElement("input", { className: "field-input", list: "vc-vendors", value: f.vendor, onChange: (e) => setF({ ...f, vendor: e.target.value }) }), /* @__PURE__ */ React.createElement("datalist", { id: "vc-vendors" }, vendors.map((v) => /* @__PURE__ */ React.createElement("option", { key: v, value: v })))), /* @__PURE__ */ React.createElement(_Inp, { label: "Against bill no." }, /* @__PURE__ */ React.createElement("input", { className: "field-input", value: f.billNo, onChange: (e) => setF({ ...f, billNo: e.target.value }) })), /* @__PURE__ */ React.createElement(_Inp, { label: "Credit to account", w: 230 }, /* @__PURE__ */ React.createElement("select", { className: "field-input", value: f.account, onChange: (e) => setF({ ...f, account: e.target.value }) }, expAccts.map((a) => /* @__PURE__ */ React.createElement("option", { key: a.key, value: a.key }, a.name)))), /* @__PURE__ */ React.createElement(_Inp, { label: "Amount (before GST)" }, /* @__PURE__ */ React.createElement("input", { type: "number", className: "field-input", value: f.amount, onChange: (e) => setF({ ...f, amount: e.target.value }) })), /* @__PURE__ */ React.createElement(_Inp, { label: "GST %" }, /* @__PURE__ */ React.createElement("select", { className: "field-input", value: f.gstRate, onChange: (e) => setF({ ...f, gstRate: e.target.value }) }, TAX_RATES.map((r) => /* @__PURE__ */ React.createElement("option", { key: r }, r)))), /* @__PURE__ */ React.createElement(_Inp, { label: "Reason", w: 220 }, /* @__PURE__ */ React.createElement("input", { className: "field-input", value: f.reason, onChange: (e) => setF({ ...f, reason: e.target.value }) })), /* @__PURE__ */ React.createElement("button", { className: "btn btn-primary", onClick: save }, "Save & post"), /* @__PURE__ */ React.createElement("button", { className: "btn btn-outline", onClick: () => setF(null) }, "Cancel"))), list.length === 0 ? /* @__PURE__ */ React.createElement(Empty, { text: "No vendor credits yet." }) : /* @__PURE__ */ React.createElement(Wrap, { min: 760 }, /* @__PURE__ */ React.createElement(HeadRow, null, /* @__PURE__ */ React.createElement("th", { style: th }, "Date"), /* @__PURE__ */ React.createElement("th", { style: th }, "Credit #"), /* @__PURE__ */ React.createElement("th", { style: th }, "Vendor"), /* @__PURE__ */ React.createElement("th", { style: th }, "Bill #"), /* @__PURE__ */ React.createElement("th", { style: th }, "Reason"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Amount"), /* @__PURE__ */ React.createElement("th", { style: thR }, "GST"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Total"), /* @__PURE__ */ React.createElement("th", { style: th })), /* @__PURE__ */ React.createElement("tbody", null, [...list].reverse().map((c) => /* @__PURE__ */ React.createElement("tr", { key: c.id, style: { borderBottom: "1px solid var(--border)" } }, /* @__PURE__ */ React.createElement("td", { style: td }, fmtDate(c.date)), /* @__PURE__ */ React.createElement("td", { style: { ...td, color: "var(--primary2)", fontWeight: 600 } }, c.no), /* @__PURE__ */ React.createElement("td", { style: td }, c.vendor), /* @__PURE__ */ React.createElement("td", { style: td }, c.billNo || "\u2014"), /* @__PURE__ */ React.createElement("td", { style: td }, c.reason || "\u2014"), /* @__PURE__ */ React.createElement("td", { style: tdR }, fmt(c.amount)), /* @__PURE__ */ React.createElement("td", { style: tdR }, fmt(c.gst)), /* @__PURE__ */ React.createElement("td", { style: { ...tdR, fontWeight: 700 } }, fmt(c.total)), /* @__PURE__ */ React.createElement("td", { style: td }, /* @__PURE__ */ React.createElement("button", { className: "btn btn-sm btn-outline", onClick: () => del(c) }, "Delete")))))));
};
const _addMonths = (iso, n) => {
  const d = /* @__PURE__ */ new Date(iso + "T00:00:00");
  const day = d.getDate();
  d.setMonth(d.getMonth() + n);
  if (d.getDate() !== day) d.setDate(0);
  return _iso(d);
};
const _freqMonths = { monthly: 1, quarterly: 3, halfyearly: 6, yearly: 12 };
const runRecurringBills = (user) => {
  const tpls = S.get(XK.RECBILL, []) || [];
  if (!tpls.length) return 0;
  let made = 0;
  const bills = [...S.get(SK.EXP, []) || []];
  const upd = tpls.map((t) => {
    if (!t.active) return t;
    let next = t.next;
    let guard = 0;
    while (next && next <= today() && (!t.end || next <= t.end) && guard++ < 24) {
      if (isLockedDate(next, "expenses")) {
        next = _addMonths(next, _freqMonths[t.freq] || 1);
        continue;
      }
      const e = calcPurchase({
        ...blankExp(user),
        id: Date.now().toString() + Math.random().toString(36).slice(2, 5),
        date: next,
        billDate: next,
        vendor: t.vendor,
        vendorGSTIN: t.gstin || "",
        billNo: `${t.billPrefix || "REC"}-${next.slice(0, 7)}`,
        category: t.category || "",
        expenseAccountKey: t.account || "",
        gstType: t.gstType || "INTRA",
        creditDays: parseInt(t.creditDays) || 0,
        notes: "Auto-created from recurring bill",
        items: [{ ...blankPItem(), desc: t.desc || t.category || "Recurring charge", qty: 1, rate: t.amount, taxRate: t.gstRate, toStock: false }]
      });
      bills.push(e);
      made++;
      next = _addMonths(next, _freqMonths[t.freq] || 1);
    }
    return { ...t, next };
  });
  if (made) {
    S.set(SK.EXP, bills);
    S.set(XK.RECBILL, upd);
  }
  return made;
};
const RecurringBillsPage = ({ currentUser }) => {
  const [list, setList] = useState(() => S.get(XK.RECBILL, []) || []);
  const [f, setF] = useState(null);
  const blank = () => ({ id: Date.now().toString(), vendor: "", gstin: "", category: "", desc: "", account: "", amount: "", gstRate: "18", gstType: "INTRA", creditDays: "0", freq: "monthly", next: today(), end: "", active: true, billPrefix: "REC" });
  const persist = (u) => {
    setList(u);
    S.set(XK.RECBILL, u);
  };
  const save = () => {
    if (!f.vendor.trim() || !(parseFloat(f.amount) > 0)) {
      toast.error("Vendor and amount are required");
      return;
    }
    const acct = f.account || guessExpenseAccount(f.category);
    const rec = { ...f, account: acct };
    persist(list.some((x) => x.id === f.id) ? list.map((x) => x.id === f.id ? rec : x) : [...list, rec]);
    setF(null);
    toast.success("Recurring bill saved");
  };
  const runNow = () => {
    const n = runRecurringBills(currentUser);
    setList(S.get(XK.RECBILL, []) || []);
    n ? toast.success(n + " bill" + (n === 1 ? "" : "s") + " created") : toast.info("Nothing is due");
  };
  return /* @__PURE__ */ React.createElement(PageShell, null, /* @__PURE__ */ React.createElement(PrHead, { title: "Recurring bills", sub: "Rent, subscriptions and other fixed charges. A normal purchase bill is created automatically on each due date." }, /* @__PURE__ */ React.createElement("button", { className: "btn btn-outline", onClick: runNow }, "Create due bills now"), /* @__PURE__ */ React.createElement("button", { className: "btn btn-primary", onClick: () => setF(blank()) }, "+ New recurring bill")), f && /* @__PURE__ */ React.createElement("div", { className: "card", style: { padding: 14, marginBottom: 14 } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 12, flexWrap: "wrap", alignItems: "flex-end" } }, /* @__PURE__ */ React.createElement(_Inp, { label: "Vendor", w: 200 }, /* @__PURE__ */ React.createElement("input", { className: "field-input", value: f.vendor, onChange: (e) => setF({ ...f, vendor: e.target.value }) })), /* @__PURE__ */ React.createElement(_Inp, { label: "Vendor GSTIN" }, /* @__PURE__ */ React.createElement("input", { className: "field-input", value: f.gstin, onChange: (e) => setF({ ...f, gstin: e.target.value.toUpperCase() }) })), /* @__PURE__ */ React.createElement(_Inp, { label: "Category (e.g. Rent)" }, /* @__PURE__ */ React.createElement("input", { className: "field-input", value: f.category, onChange: (e) => setF({ ...f, category: e.target.value }) })), /* @__PURE__ */ React.createElement(_Inp, { label: "Description", w: 200 }, /* @__PURE__ */ React.createElement("input", { className: "field-input", value: f.desc, onChange: (e) => setF({ ...f, desc: e.target.value }) })), /* @__PURE__ */ React.createElement(_Inp, { label: "Amount (before GST)" }, /* @__PURE__ */ React.createElement("input", { type: "number", className: "field-input", value: f.amount, onChange: (e) => setF({ ...f, amount: e.target.value }) })), /* @__PURE__ */ React.createElement(_Inp, { label: "GST %" }, /* @__PURE__ */ React.createElement("select", { className: "field-input", value: f.gstRate, onChange: (e) => setF({ ...f, gstRate: e.target.value }) }, TAX_RATES.map((r) => /* @__PURE__ */ React.createElement("option", { key: r }, r)))), /* @__PURE__ */ React.createElement(_Inp, { label: "Supply" }, /* @__PURE__ */ React.createElement("select", { className: "field-input", value: f.gstType, onChange: (e) => setF({ ...f, gstType: e.target.value }) }, /* @__PURE__ */ React.createElement("option", { value: "INTRA" }, "Same state"), /* @__PURE__ */ React.createElement("option", { value: "INTER" }, "Other state"))), /* @__PURE__ */ React.createElement(_Inp, { label: "Repeat" }, /* @__PURE__ */ React.createElement("select", { className: "field-input", value: f.freq, onChange: (e) => setF({ ...f, freq: e.target.value }) }, /* @__PURE__ */ React.createElement("option", { value: "monthly" }, "Monthly"), /* @__PURE__ */ React.createElement("option", { value: "quarterly" }, "Quarterly"), /* @__PURE__ */ React.createElement("option", { value: "halfyearly" }, "Half-yearly"), /* @__PURE__ */ React.createElement("option", { value: "yearly" }, "Yearly"))), /* @__PURE__ */ React.createElement(_Inp, { label: "Next bill date" }, /* @__PURE__ */ React.createElement("input", { type: "date", className: "field-input", value: f.next, onChange: (e) => setF({ ...f, next: e.target.value }) })), /* @__PURE__ */ React.createElement(_Inp, { label: "Ends on (optional)" }, /* @__PURE__ */ React.createElement("input", { type: "date", className: "field-input", value: f.end, onChange: (e) => setF({ ...f, end: e.target.value }) })), /* @__PURE__ */ React.createElement("button", { className: "btn btn-primary", onClick: save }, "Save"), /* @__PURE__ */ React.createElement("button", { className: "btn btn-outline", onClick: () => setF(null) }, "Cancel"))), list.length === 0 ? /* @__PURE__ */ React.createElement(Empty, { text: "No recurring bills yet." }) : /* @__PURE__ */ React.createElement(Wrap, { min: 760 }, /* @__PURE__ */ React.createElement(HeadRow, null, /* @__PURE__ */ React.createElement("th", { style: th }, "Vendor"), /* @__PURE__ */ React.createElement("th", { style: th }, "Category"), /* @__PURE__ */ React.createElement("th", { style: th }, "Repeats"), /* @__PURE__ */ React.createElement("th", { style: th }, "Next bill"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Amount"), /* @__PURE__ */ React.createElement("th", { style: th }, "Status"), /* @__PURE__ */ React.createElement("th", { style: th })), /* @__PURE__ */ React.createElement("tbody", null, list.map((t) => /* @__PURE__ */ React.createElement("tr", { key: t.id, style: { borderBottom: "1px solid var(--border)" } }, /* @__PURE__ */ React.createElement("td", { style: { ...td, fontWeight: 600 } }, t.vendor), /* @__PURE__ */ React.createElement("td", { style: td }, t.category || "\u2014"), /* @__PURE__ */ React.createElement("td", { style: td }, t.freq), /* @__PURE__ */ React.createElement("td", { style: td }, fmtDate(t.next)), /* @__PURE__ */ React.createElement("td", { style: tdR }, fmt(parseFloat(t.amount) || 0), " + ", t.gstRate, "%"), /* @__PURE__ */ React.createElement("td", { style: td }, /* @__PURE__ */ React.createElement("span", { style: { color: t.active ? "var(--green)" : "var(--text3)", fontWeight: 700 } }, t.active ? "Active" : "Paused")), /* @__PURE__ */ React.createElement("td", { style: td }, /* @__PURE__ */ React.createElement("button", { className: "btn btn-sm btn-outline", onClick: () => persist(list.map((x) => x.id === t.id ? { ...x, active: !x.active } : x)) }, t.active ? "Pause" : "Resume"), " ", /* @__PURE__ */ React.createElement("button", { className: "btn btn-sm btn-outline", onClick: () => setF(t) }, "Edit"), " ", /* @__PURE__ */ React.createElement("button", { className: "btn btn-sm btn-outline", onClick: () => {
    if (window.confirm("Delete this recurring bill? Bills already created stay.")) persist(list.filter((x) => x.id !== t.id));
  } }, "Delete")))))));
};
const TransactionLockPage = ({ currentUser }) => {
  const canEdit = (currentUser == null ? void 0 : currentUser.role) === "admin" || (currentUser == null ? void 0 : currentUser.role) === "superadmin";
  const [l, setL] = useState(() => getTxnLock());
  const [msg, setMsg] = useState("");
  const save = (next) => {
    if (!canEdit) {
      toast.error("Only an admin can change locks");
      return;
    }
    S.set(XK.LOCK, next);
    setL(next);
    logAudit("TXN_LOCK_CHANGED", `All: ${next.all || "none"} \xB7 Sales: ${next.mods.sales || "-"} \xB7 Purchases: ${next.mods.expenses || "-"} \xB7 Journals: ${next.mods.accountant || "-"}`, currentUser);
    toast.success("Lock settings saved");
  };
  const mods = [["sales", "Sales (invoices, credit notes)"], ["expenses", "Purchases (bills, expenses)"], ["accountant", "Accountant (manual journals)"]];
  return /* @__PURE__ */ React.createElement(PageShell, null, /* @__PURE__ */ React.createElement(PrHead, { title: "Transaction locking", sub: "Stops anyone from adding, editing or deleting transactions dated on or before the lock date" }), !canEdit && /* @__PURE__ */ React.createElement(InfoNote, { tone: "warn" }, "Only admins can change locks. You can see the current settings."), /* @__PURE__ */ React.createElement("div", { className: "card", style: { padding: 16, marginBottom: 14 } }, /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 800, marginBottom: 8 } }, l.all ? /* @__PURE__ */ React.createElement(React.Fragment, null, "\u{1F512} All transactions on or before ", /* @__PURE__ */ React.createElement("span", { style: { color: "var(--red)" } }, fmtDate(l.all)), " are locked") : "\u{1F513} No global lock"), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 12, flexWrap: "wrap", alignItems: "flex-end" } }, /* @__PURE__ */ React.createElement(_Inp, { label: "Lock all transactions up to" }, /* @__PURE__ */ React.createElement("input", { type: "date", className: "field-input", disabled: !canEdit, value: l.all, onChange: (e) => setL({ ...l, all: e.target.value }) })), /* @__PURE__ */ React.createElement(_Inp, { label: "Reason", w: 320 }, /* @__PURE__ */ React.createElement("input", { className: "field-input", disabled: !canEdit, placeholder: "e.g. Financials finalised for FY 2025-26", value: l.reason, onChange: (e) => setL({ ...l, reason: e.target.value }) })), canEdit && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("button", { className: "btn btn-primary", onClick: () => save(l) }, "Save lock"), /* @__PURE__ */ React.createElement("button", { className: "btn btn-outline", onClick: () => save({ ...l, all: "", reason: "" }) }, "Unlock all")))), /* @__PURE__ */ React.createElement("div", { className: "card", style: { padding: 16 } }, /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 800, marginBottom: 8 } }, "Lock individual modules"), /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gap: 10 } }, mods.map(([k, n]) => /* @__PURE__ */ React.createElement("div", { key: k, style: { display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("div", { style: { width: 260 } }, n), /* @__PURE__ */ React.createElement("input", { type: "date", className: "field-input", style: { width: 170 }, disabled: !canEdit, value: l.mods[k], onChange: (e) => setL({ ...l, mods: { ...l.mods, [k]: e.target.value } }) }), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11.5, color: "var(--text3)" } }, l.mods[k] ? "locked up to " + fmtDate(l.mods[k]) : "not locked")))), canEdit && /* @__PURE__ */ React.createElement("button", { className: "btn btn-primary", style: { marginTop: 12 }, onClick: () => save(l) }, "Save module locks")), /* @__PURE__ */ React.createElement(InfoNote, null, "The existing month-wise Freeze in Admin Panel keeps working; a transaction is blocked if either the freeze or a lock covers its date. Super Admins can still override a month freeze, but not a date lock \u2014 unlock it here first."));
};
const groupSum = (rows) => {
  const m = {};
  rows.forEach((r) => {
    const g = r.scheduleGroup || r.name;
    m[g] = (m[g] || 0) + r.amount;
  });
  return Object.entries(m).map(([k, v]) => ({ label: k, amount: r2(v) })).sort((a, b) => b.amount - a.amount);
};
const MoreReportsPage = ({ go }) => {
  const [tab, setTab] = useState("hpl");
  const [from, setFrom] = useState(fyStartOf(getFY()));
  const [to, setTo] = useState(today());
  const pl = useMemo(() => getPLAccrual(from, to), [from, to, tab]);
  const invs = useMemo(() => (S.get(SK.INV, []) || []).filter((i) => _validInv(i) && (i.date || "") >= from && (i.date || "") <= to), [from, to, tab]);
  const bills = useMemo(() => (S.get(SK.EXP, []) || []).filter((e) => (e.billDate || e.date || "") >= from && (e.billDate || e.date || "") <= to), [from, to, tab]);
  const Two = ({ lt, l, rt, r, lTot, rTot }) => {
    const n = Math.max(l.length, r.length);
    return /* @__PURE__ */ React.createElement(Wrap, { min: 720 }, /* @__PURE__ */ React.createElement(HeadRow, null, /* @__PURE__ */ React.createElement("th", { style: th }, lt), /* @__PURE__ */ React.createElement("th", { style: thR }, "Amount"), /* @__PURE__ */ React.createElement("th", { style: th }, rt), /* @__PURE__ */ React.createElement("th", { style: thR }, "Amount")), /* @__PURE__ */ React.createElement("tbody", null, Array.from({ length: n }).map((_, i) => {
      var _a, _b;
      return /* @__PURE__ */ React.createElement("tr", { key: i, style: { borderBottom: "1px solid var(--border)" } }, /* @__PURE__ */ React.createElement("td", { style: td }, ((_a = l[i]) == null ? void 0 : _a.label) || ""), /* @__PURE__ */ React.createElement("td", { style: tdR }, l[i] ? fmt(l[i].amount) : ""), /* @__PURE__ */ React.createElement("td", { style: { ...td, borderLeft: "1px solid var(--border)" } }, ((_b = r[i]) == null ? void 0 : _b.label) || ""), /* @__PURE__ */ React.createElement("td", { style: tdR }, r[i] ? fmt(r[i].amount) : ""));
    }), /* @__PURE__ */ React.createElement("tr", { style: { background: "var(--card2)", fontWeight: 800 } }, /* @__PURE__ */ React.createElement("td", { style: td }, "Total"), /* @__PURE__ */ React.createElement("td", { style: tdR }, fmt(lTot)), /* @__PURE__ */ React.createElement("td", { style: { ...td, borderLeft: "1px solid var(--border)" } }, "Total"), /* @__PURE__ */ React.createElement("td", { style: tdR }, fmt(rTot)))));
  };
  let body = null, exp = null;
  if (tab === "hpl") {
    const exps = groupSum(pl.rows.filter((r) => r.type === "expense")), incs = groupSum(pl.rows.filter((r) => r.type === "income"));
    const loss = pl.net < 0;
    const L = [...exps, ...!loss ? [{ label: "Net profit", amount: pl.net }] : []], R = [...incs, ...loss ? [{ label: "Net loss", amount: -pl.net }] : []];
    const tot = Math.max(pl.income, pl.expense);
    body = /* @__PURE__ */ React.createElement(Two, { lt: "Expenses", l: L, rt: "Income", r: R, lTot: tot, rTot: tot });
    exp = [["Particulars", "Amount"], ...L.map((x) => [x.label, fmtN(x.amount)]), ...R.map((x) => ["Income: " + x.label, fmtN(x.amount)])];
  }
  if (tab === "hbs") {
    const b = getBalanceSheet(to);
    const L = [...groupSum(b.equity.map((x) => ({ ...x, name: x.name }))), ...groupSum(b.liabilities)], R = groupSum(b.assets);
    body = /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(Two, { lt: "Liabilities & equity", l: L, rt: "Assets", r: R, lTot: r2(b.totalEquity + b.totalLiab), rTot: b.totalAssets }), !b.tallies && /* @__PURE__ */ React.createElement(InfoNote, { tone: "warn" }, "Balance sheet does not tally \u2014 check unposted or one-sided entries."));
    exp = [["Particulars", "Amount"], ...L.map((x) => ["L&E: " + x.label, fmtN(x.amount)]), ...R.map((x) => ["Asset: " + x.label, fmtN(x.amount)])];
  }
  if (tab === "eq") {
    const o = getBalanceSheet(addDaysISO(from, -1)), c = getBalanceSheet(to);
    const other = r2(c.totalEquity - o.totalEquity - pl.net);
    const rows = [["Opening equity", o.totalEquity], ["Add: profit / (loss) for the period", pl.net], ["Capital introduced / (withdrawn) & other movements", other], ["Closing equity", c.totalEquity]];
    body = /* @__PURE__ */ React.createElement(Wrap, { min: 520 }, /* @__PURE__ */ React.createElement("tbody", null, rows.map((r, i) => /* @__PURE__ */ React.createElement("tr", { key: i, style: { borderBottom: "1px solid var(--border)", background: i === 0 || i === 3 ? "var(--card2)" : "", fontWeight: i === 0 || i === 3 ? 800 : 400 } }, /* @__PURE__ */ React.createElement("td", { style: td }, r[0]), /* @__PURE__ */ React.createElement("td", { style: tdR }, fmt(r[1]))))));
    exp = rows.map((r) => [r[0], fmtN(r[1])]);
  }
  if (tab === "scust") {
    const m = {};
    invs.forEach((i) => {
      var _a;
      const n = ((_a = i.billTo) == null ? void 0 : _a.name) || "Unknown";
      const x = m[n] = m[n] || { n, c: 0, t: 0, g: 0, tot: 0, p: 0 };
      const s = _sgn(i);
      x.c++;
      x.t += s * invTaxable(i);
      x.g += s * Math.abs(invGstAmt(i));
      x.tot += s * Math.abs(getGrand(i));
      x.p += i.docType === "CREDIT NOTE" ? 0 : invPaid(i);
    });
    const rows = Object.values(m).sort((a, b) => b.tot - a.tot);
    const T = rows.reduce((s, x) => s + x.tot, 0);
    body = /* @__PURE__ */ React.createElement(Wrap, { min: 760 }, /* @__PURE__ */ React.createElement(HeadRow, null, /* @__PURE__ */ React.createElement("th", { style: th }, "Customer"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Invoices"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Taxable"), /* @__PURE__ */ React.createElement("th", { style: thR }, "GST"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Total sales"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Received"), /* @__PURE__ */ React.createElement("th", { style: th }, "Share")), /* @__PURE__ */ React.createElement("tbody", null, rows.map((x) => /* @__PURE__ */ React.createElement("tr", { key: x.n, style: { borderBottom: "1px solid var(--border)" } }, /* @__PURE__ */ React.createElement("td", { style: td }, x.n), /* @__PURE__ */ React.createElement("td", { style: tdR }, x.c), /* @__PURE__ */ React.createElement("td", { style: tdR }, fmt(x.t)), /* @__PURE__ */ React.createElement("td", { style: tdR }, fmt(x.g)), /* @__PURE__ */ React.createElement("td", { style: { ...tdR, fontWeight: 700 } }, fmt(x.tot)), /* @__PURE__ */ React.createElement("td", { style: tdR }, fmt(x.p)), /* @__PURE__ */ React.createElement("td", { style: td }, _bar(T ? x.tot / T * 100 : 0)))), /* @__PURE__ */ React.createElement("tr", { style: { background: "var(--card2)", fontWeight: 800 } }, /* @__PURE__ */ React.createElement("td", { style: td }, "Total"), /* @__PURE__ */ React.createElement("td", { style: tdR }, rows.reduce((s, x) => s + x.c, 0)), /* @__PURE__ */ React.createElement("td", { style: tdR }, fmt(rows.reduce((s, x) => s + x.t, 0))), /* @__PURE__ */ React.createElement("td", { style: tdR }, fmt(rows.reduce((s, x) => s + x.g, 0))), /* @__PURE__ */ React.createElement("td", { style: tdR }, fmt(T)), /* @__PURE__ */ React.createElement("td", { style: tdR }, fmt(rows.reduce((s, x) => s + x.p, 0))), /* @__PURE__ */ React.createElement("td", null))));
    exp = [["Customer", "Invoices", "Taxable", "GST", "Total", "Received"], ...rows.map((x) => [x.n, x.c, fmtN(x.t), fmtN(x.g), fmtN(x.tot), fmtN(x.p)])];
  }
  if (tab === "sitem") {
    const m = {};
    invs.filter((i) => i.docType !== "CREDIT NOTE").forEach((i) => (i.items || []).forEach((it) => {
      const n = (it.desc || "").trim() || "(no description)";
      const q = parseFloat(it.qty) || 0, tx = parseFloat(it.taxable) || (parseFloat(it.rate) || 0) * q;
      const x = m[n] = m[n] || { n, q: 0, t: 0, c: 0 };
      x.q += q;
      x.t += tx;
      x.c++;
    }));
    const rows = Object.values(m).sort((a, b) => b.t - a.t);
    const T = rows.reduce((s, x) => s + x.t, 0);
    body = /* @__PURE__ */ React.createElement(Wrap, { min: 620 }, /* @__PURE__ */ React.createElement(HeadRow, null, /* @__PURE__ */ React.createElement("th", { style: th }, "Item"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Qty sold"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Lines"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Sales (taxable)"), /* @__PURE__ */ React.createElement("th", { style: th }, "Share")), /* @__PURE__ */ React.createElement("tbody", null, rows.map((x) => /* @__PURE__ */ React.createElement("tr", { key: x.n, style: { borderBottom: "1px solid var(--border)" } }, /* @__PURE__ */ React.createElement("td", { style: td }, x.n), /* @__PURE__ */ React.createElement("td", { style: tdR }, x.q), /* @__PURE__ */ React.createElement("td", { style: tdR }, x.c), /* @__PURE__ */ React.createElement("td", { style: { ...tdR, fontWeight: 700 } }, fmt(x.t)), /* @__PURE__ */ React.createElement("td", { style: td }, _bar(T ? x.t / T * 100 : 0, "var(--green)"))))));
    exp = [["Item", "Qty", "Lines", "Sales (taxable)"], ...rows.map((x) => [x.n, x.q, x.c, fmtN(x.t)])];
  }
  if (tab === "pvend") {
    const m = {};
    bills.forEach((e) => {
      const n = (e.vendor || "Unknown").trim();
      const x = m[n] = m[n] || { n, c: 0, t: 0, g: 0, tot: 0, d: 0 };
      x.c++;
      x.t += parseFloat(e.taxable) || 0;
      x.g += parseFloat(e.gstAmt) || 0;
      x.tot += expTotal(e);
      x.d += expDue(e);
    });
    const rows = Object.values(m).sort((a, b) => b.tot - a.tot);
    const T = rows.reduce((s, x) => s + x.tot, 0);
    body = /* @__PURE__ */ React.createElement(Wrap, { min: 720 }, /* @__PURE__ */ React.createElement(HeadRow, null, /* @__PURE__ */ React.createElement("th", { style: th }, "Vendor"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Bills"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Taxable"), /* @__PURE__ */ React.createElement("th", { style: thR }, "GST (ITC)"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Total"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Outstanding"), /* @__PURE__ */ React.createElement("th", { style: th }, "Share")), /* @__PURE__ */ React.createElement("tbody", null, rows.map((x) => /* @__PURE__ */ React.createElement("tr", { key: x.n, style: { borderBottom: "1px solid var(--border)" } }, /* @__PURE__ */ React.createElement("td", { style: td }, x.n), /* @__PURE__ */ React.createElement("td", { style: tdR }, x.c), /* @__PURE__ */ React.createElement("td", { style: tdR }, fmt(x.t)), /* @__PURE__ */ React.createElement("td", { style: tdR }, fmt(x.g)), /* @__PURE__ */ React.createElement("td", { style: { ...tdR, fontWeight: 700 } }, fmt(x.tot)), /* @__PURE__ */ React.createElement("td", { style: tdR }, fmt(x.d)), /* @__PURE__ */ React.createElement("td", { style: td }, _bar(T ? x.tot / T * 100 : 0, "var(--red)"))))));
    exp = [["Vendor", "Bills", "Taxable", "GST", "Total", "Outstanding"], ...rows.map((x) => [x.n, x.c, fmtN(x.t), fmtN(x.g), fmtN(x.tot), fmtN(x.d)])];
  }
  if (tab === "topexp") {
    const rows = pl.rows.filter((r) => r.type === "expense").sort((a, b) => b.amount - a.amount);
    const T = rows.reduce((s, x) => s + x.amount, 0);
    body = /* @__PURE__ */ React.createElement(Wrap, { min: 560 }, /* @__PURE__ */ React.createElement(HeadRow, null, /* @__PURE__ */ React.createElement("th", { style: th }, "Expense account"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Amount"), /* @__PURE__ */ React.createElement("th", { style: thR }, "%"), /* @__PURE__ */ React.createElement("th", { style: th })), /* @__PURE__ */ React.createElement("tbody", null, rows.map((x) => /* @__PURE__ */ React.createElement("tr", { key: x.account, style: { borderBottom: "1px solid var(--border)" } }, /* @__PURE__ */ React.createElement("td", { style: td }, x.name), /* @__PURE__ */ React.createElement("td", { style: { ...tdR, fontWeight: 700 } }, fmt(x.amount)), /* @__PURE__ */ React.createElement("td", { style: tdR }, T ? (x.amount / T * 100).toFixed(1) : 0, "%"), /* @__PURE__ */ React.createElement("td", { style: td }, _bar(T ? x.amount / T * 100 : 0, "var(--gold)"))))));
    exp = [["Account", "Amount"], ...rows.map((x) => [x.name, fmtN(x.amount)])];
  }
  if (tab === "forecast") {
    const fc = buildCashForecast(13);
    body = /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(KpiStrip, { items: [{ label: "Cash & bank today", value: fmt(fc.start), color: "var(--primary2)" }, { label: "Expected in (13 wks)", value: fmt(fc.rows.reduce((s, r) => s + r.inflow, 0)), color: "var(--green)" }, { label: "Expected out (13 wks)", value: fmt(fc.rows.reduce((s, r) => s + r.outflow, 0)), color: "var(--red)" }, { label: "Lowest projected balance", value: fmt(Math.min(...fc.rows.map((r) => r.close))), color: "var(--gold)" }] }), /* @__PURE__ */ React.createElement(Wrap, { min: 640 }, /* @__PURE__ */ React.createElement(HeadRow, null, /* @__PURE__ */ React.createElement("th", { style: th }, "Week"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Receivables due"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Payables due"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Net"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Projected balance")), /* @__PURE__ */ React.createElement("tbody", null, fc.rows.map((r, i) => /* @__PURE__ */ React.createElement("tr", { key: i, style: { borderBottom: "1px solid var(--border)" } }, /* @__PURE__ */ React.createElement("td", { style: td }, r.label), /* @__PURE__ */ React.createElement("td", { style: { ...tdR, color: "var(--green)" } }, fmt(r.inflow)), /* @__PURE__ */ React.createElement("td", { style: { ...tdR, color: "var(--red)" } }, fmt(r.outflow)), /* @__PURE__ */ React.createElement("td", { style: tdR }, fmt(r.inflow - r.outflow)), /* @__PURE__ */ React.createElement("td", { style: { ...tdR, fontWeight: 700, color: r.close < 0 ? "var(--red)" : "var(--text)" } }, fmt(r.close)))))), /* @__PURE__ */ React.createElement(InfoNote, null, "Projection from today's cash & bank balance, plus open customer invoices and unpaid vendor bills on their due dates (overdue items land in week 1). Payroll, tax payments and recurring entries are not included."));
    exp = [["Week", "In", "Out", "Balance"], ...fc.rows.map((r) => [r.label, fmtN(r.inflow), fmtN(r.outflow), fmtN(r.close)])];
  }
  const TABS = [["hpl", "Horizontal P&L"], ["hbs", "Horizontal Balance Sheet"], ["eq", "Movement of Equity"], ["scust", "Sales by Customer"], ["sitem", "Sales by Item"], ["pvend", "Purchases by Vendor"], ["topexp", "Expenses by Account"], ["forecast", "Cash Flow Forecast"]];
  const title = TABS.find((t) => t[0] === tab)[1];
  return /* @__PURE__ */ React.createElement(PageShell, null, /* @__PURE__ */ React.createElement(PrHead, { title: "More reports", sub: `${fmtDate(from)} to ${fmtDate(to)}` }, exp && /* @__PURE__ */ React.createElement(ExportMenu, { onExport: (f) => exportTableAs(f, title.replace(/\W+/g, "_"), title + ` (${fmtDate(from)} to ${fmtDate(to)})`, exp[0], exp.slice(1)) })), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 12, flexWrap: "wrap", alignItems: "flex-end", marginBottom: 12 } }, tab !== "forecast" && /* @__PURE__ */ React.createElement(_Range, { from, to, setFrom, setTo })), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12 } }, TABS.map(([k, l]) => /* @__PURE__ */ React.createElement("button", { key: k, className: "btn btn-sm " + (tab === k ? "btn-primary" : "btn-outline"), onClick: () => setTab(k) }, l))), body);
};
const buildCashForecast = (weeks) => {
  const tb = getTrialBalance(today());
  const cash = tb.filter((r) => isCashAcct(coaByKey(r.account))).reduce((s, r) => s + r.balance, 0);
  const ar = getOpenItems("credit"), ap = getOpenItems("debit");
  const t0 = today();
  const rows = [];
  let bal = cash;
  for (let w = 0; w < weeks; w++) {
    const a = addDaysISO(t0, w * 7), b = addDaysISO(t0, w * 7 + 6);
    const inW = (o) => {
      const d = o.due || o.date || t0;
      return w === 0 ? d <= b : d >= a && d <= b;
    };
    const inflow = r2(ar.filter(inW).reduce((s, o) => s + o.out, 0)), outflow = r2(ap.filter(inW).reduce((s, o) => s + o.out, 0));
    bal = r2(bal + inflow - outflow);
    rows.push({ label: `${fmtDate(a)} \u2013 ${fmtDate(b)}${w === 0 ? " (incl. overdue)" : ""}`, inflow, outflow, close: bal });
  }
  return { start: r2(cash), rows };
};
const BusinessOverviewPage = ({ go }) => {
  const [fy, setFy] = useState(getFY());
  const [basis, setBasis] = useState("accrual");
  const months = useMemo(() => FY_MONTHS.map((m, i) => {
    const y = i < 9 ? fy : fy + 1;
    const mm = (i + 3) % 12 + 1;
    const from = `${y}-${String(mm).padStart(2, "0")}-01`;
    const to = monthEndISO(y, mm);
    const p = (basis === "cash" ? getPLCash : getPLAccrual)(from, to);
    return { m, inc: p.income, exp: p.expense };
  }), [fy, basis]);
  const year = useMemo(() => (basis === "cash" ? getPLCash : getPLAccrual)(fyStartOf(fy), fyEndOf(fy)), [fy, basis]);
  const top = useMemo(() => groupSum(year.rows.filter((r) => r.type === "expense")).slice(0, 6), [year]);
  const topT = top.reduce((s, x) => s + x.amount, 0);
  const pulse = computePulse();
  const max = Math.max(1, ...months.map((x) => Math.max(x.inc, x.exp)));
  const W = 640, H = 200, pad = 28, bw = (W - pad * 2) / 12;
  const colors = ["#4F6FE8", "#17A673", "#E69A12", "#F1495C", "#8B5CF6", "#0E7490"];
  let acc = 0;
  const arcs = top.map((t, i) => {
    const f = topT ? t.amount / topT : 0;
    const a0 = acc * 2 * Math.PI;
    acc += f;
    const a1 = acc * 2 * Math.PI;
    const R = 70, r = 44;
    const P = (a, rad) => [100 + rad * Math.sin(a), 100 - rad * Math.cos(a)];
    const [x0, y0] = P(a0, R), [x1, y1] = P(a1 - 1e-4, R), [x2, y2] = P(a1 - 1e-4, r), [x3, y3] = P(a0, r);
    const big = a1 - a0 > Math.PI ? 1 : 0;
    return /* @__PURE__ */ React.createElement("path", { key: i, d: `M${x0},${y0} A${R},${R} 0 ${big} 1 ${x1},${y1} L${x2},${y2} A${r},${r} 0 ${big} 0 ${x3},${y3}Z`, fill: colors[i % 6] });
  });
  return /* @__PURE__ */ React.createElement(PageShell, null, /* @__PURE__ */ React.createElement(PrHead, { title: "Business overview", sub: "Income, expenses and where the money goes" }, /* @__PURE__ */ React.createElement(FyPicker, { value: fy, onChange: setFy }), /* @__PURE__ */ React.createElement("select", { className: "field-input", style: { width: 120 }, value: basis, onChange: (e) => setBasis(e.target.value) }, /* @__PURE__ */ React.createElement("option", { value: "accrual" }, "Accrual"), /* @__PURE__ */ React.createElement("option", { value: "cash" }, "Cash"))), /* @__PURE__ */ React.createElement(DailyDigest, { go }), /* @__PURE__ */ React.createElement(KpiStrip, { items: [{ label: "Total income", value: fmt(year.income), color: "var(--green)" }, { label: "Total expenses", value: fmt(year.expense), color: "var(--red)" }, { label: "Net profit", value: fmt(year.net), color: year.net >= 0 ? "var(--green)" : "var(--red)" }, { label: "Receivables", value: fmt(pulse.recv), color: "var(--primary2)" }, { label: "Payables", value: fmt(pulse.pay), color: "var(--gold)" }] }), /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(340px,1fr))", gap: 14 } }, /* @__PURE__ */ React.createElement("div", { className: "card", style: { padding: 14 } }, /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 800, marginBottom: 6 } }, "Income and expense ", /* @__PURE__ */ React.createElement("span", { style: { fontWeight: 500, color: "var(--text3)", fontSize: 12 } }, "\xB7 FY ", fy, "-", String(fy + 1).slice(2))), /* @__PURE__ */ React.createElement("svg", { viewBox: `0 0 ${W} ${H + 24}`, style: { width: "100%" } }, months.map((x, i) => {
    const hi = Math.max(0, x.inc / max * H), he = Math.max(0, x.exp / max * H);
    return /* @__PURE__ */ React.createElement("g", { key: i }, /* @__PURE__ */ React.createElement("rect", { x: pad + i * bw + 3, y: H - hi, width: bw / 2 - 4, height: hi, fill: "#17A673", rx: "2" }, /* @__PURE__ */ React.createElement("title", null, `${x.m}: income ${fmt(x.inc)}`)), /* @__PURE__ */ React.createElement("rect", { x: pad + i * bw + bw / 2, y: H - he, width: bw / 2 - 4, height: he, fill: "#F1495C", rx: "2" }, /* @__PURE__ */ React.createElement("title", null, `${x.m}: expense ${fmt(x.exp)}`)), /* @__PURE__ */ React.createElement("text", { x: pad + i * bw + bw / 2, y: H + 14, fontSize: "10", textAnchor: "middle", fill: "var(--text3)" }, x.m));
  }), /* @__PURE__ */ React.createElement("line", { x1: pad, x2: W - pad, y1: H, y2: H, stroke: "var(--border2)" })), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "var(--text3)" } }, /* @__PURE__ */ React.createElement("span", { style: { color: "#17A673" } }, "\u25A0"), " Income \xA0 ", /* @__PURE__ */ React.createElement("span", { style: { color: "#F1495C" } }, "\u25A0"), " Expenses")), /* @__PURE__ */ React.createElement("div", { className: "card", style: { padding: 14 } }, /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 800, marginBottom: 6 } }, "Top expenses"), top.length === 0 ? /* @__PURE__ */ React.createElement("div", { style: { color: "var(--text3)", padding: 20 } }, "No expenses in this year.") : /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("svg", { viewBox: "0 0 200 200", style: { width: 170 } }, arcs, /* @__PURE__ */ React.createElement("text", { x: "100", y: "104", textAnchor: "middle", fontSize: "11", fill: "var(--text2)" }, fmtShort(topT))), /* @__PURE__ */ React.createElement("div", { style: { flex: 1, minWidth: 160 } }, top.map((t, i) => /* @__PURE__ */ React.createElement("div", { key: i, style: { display: "flex", gap: 8, fontSize: 12, marginBottom: 6 } }, /* @__PURE__ */ React.createElement("span", { style: { color: colors[i % 6] } }, "\u25A0"), /* @__PURE__ */ React.createElement("span", { style: { flex: 1 } }, t.label), /* @__PURE__ */ React.createElement("b", null, fmtShort(t.amount)))))))), /* @__PURE__ */ React.createElement("div", { style: { marginTop: 12, display: "flex", gap: 8, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("button", { className: "btn btn-sm btn-outline", onClick: () => go("morereports") }, "More reports \u203A"), /* @__PURE__ */ React.createElement("button", { className: "btn btn-sm btn-outline", onClick: () => go("cashflow") }, "Cash flow & ratios \u203A")));
};
const EwayBillPage = ({ currentUser }) => {
  const co = S.get(SK.CO, {}) || {};
  const [from, setFrom] = useState(addDaysISO(today(), -30));
  const [to, setTo] = useState(today());
  const [sel, setSel] = useState({});
  const [t, setT] = useState({ transporterId: "", transporterName: "", transMode: "1", distance: "0", vehicleNo: "", vehicleType: "R" });
  const invs = (S.get(SK.INV, []) || []).filter((i) => i.docType === "TAX INVOICE" && _validInv(i) && (i.date || "") >= from && (i.date || "") <= to);
  const dmy = (d) => d ? d.slice(8, 10) + "/" + d.slice(5, 7) + "/" + d.slice(0, 4) : "";
  const num = (n) => +(+n || 0).toFixed(2);
  const build = () => {
    const chosen = invs.filter((i) => sel[i.invNo]);
    if (!chosen.length) {
      toast.error("Select at least one invoice");
      return null;
    }
    const bad = chosen.filter((i) => {
      var _a, _b;
      return !(((_a = i.billTo) == null ? void 0 : _a.pin) || ((_b = i.billTo) == null ? void 0 : _b.pincode));
    });
    if (bad.length) {
      toast.error("Customer PIN missing on: " + bad.map((i) => i.invNo).join(", "));
      return null;
    }
    const fromSC = parseInt(stateCode(co.gstin)) || 0;
    const list = chosen.map((i) => {
      var _a, _b, _c, _d, _e, _f, _g;
      const inter = i.gstType === "INTER";
      const items = (i.items || []).map((it) => {
        const q = parseFloat(it.qty) || 0, tx = parseFloat(it.taxable) || q * (parseFloat(it.rate) || 0), rt = parseFloat(it.taxRate) || 0;
        return { productName: it.desc, productDesc: it.desc, hsnCode: parseInt(String(it.hsnCode || "").replace(/\D/g, "")) || 0, quantity: q, qtyUnit: String(it.unit || "NOS").toUpperCase().slice(0, 3), taxableAmount: num(tx), sgstRate: inter ? 0 : rt / 2, cgstRate: inter ? 0 : rt / 2, igstRate: inter ? rt : 0, cessRate: 0 };
      });
      const gst = Math.abs(invGstAmt(i));
      const toSC = parseInt(stateCode((_a = i.billTo) == null ? void 0 : _a.gstin)) || fromSC;
      return {
        userGstin: co.gstin,
        supplyType: "O",
        subSupplyType: 1,
        subSupplyDesc: "",
        docType: "INV",
        docNo: i.invNo,
        docDate: dmy(i.date),
        transType: 1,
        fromGstin: co.gstin,
        fromTrdName: co.name,
        fromAddr1: co.address || "",
        fromAddr2: "",
        fromPlace: co.city || "",
        fromPincode: parseInt(co.pin || co.pincode) || 0,
        actFromStateCode: fromSC,
        fromStateCode: fromSC,
        toGstin: ((_b = i.billTo) == null ? void 0 : _b.gstin) || "URP",
        toTrdName: (_c = i.billTo) == null ? void 0 : _c.name,
        toAddr1: ((_d = i.billTo) == null ? void 0 : _d.address) || "",
        toAddr2: "",
        toPlace: ((_e = i.billTo) == null ? void 0 : _e.city) || "",
        toPincode: parseInt(((_f = i.billTo) == null ? void 0 : _f.pin) || ((_g = i.billTo) == null ? void 0 : _g.pincode)) || 0,
        actToStateCode: toSC,
        toStateCode: toSC,
        totalValue: num(Math.abs(getGrand(i)) - gst),
        cgstValue: inter ? 0 : num(gst / 2),
        sgstValue: inter ? 0 : num(gst / 2),
        igstValue: inter ? num(gst) : 0,
        cessValue: 0,
        totInvValue: num(Math.abs(getGrand(i))),
        transporterId: t.transporterId,
        transporterName: t.transporterName,
        transDocNo: "",
        transMode: t.transMode,
        transDistance: String(t.distance || "0"),
        transDocDate: "",
        vehicleNo: t.vehicleNo.replace(/\s+/g, "").toUpperCase(),
        vehicleType: t.vehicleType,
        itemList: items
      };
    });
    return { version: "1.0.0621", billLists: list };
  };
  const go = () => {
    if (!validateGSTIN(co.gstin)) {
      toast.error("Add a valid company GSTIN in Company Settings first");
      return;
    }
    const j = build();
    if (!j) return;
    _dl("eway_bills_" + today() + ".json", JSON.stringify(j, null, 1));
    logAudit("EWAY_JSON_EXPORT", j.billLists.length + " invoice(s)", currentUser);
    toast.success("JSON downloaded \u2014 upload it on the e-Way Bill portal (Bulk Generation)");
  };
  return /* @__PURE__ */ React.createElement(PageShell, null, /* @__PURE__ */ React.createElement(PrHead, { title: "e-Way bills", sub: "Pick invoices, add transport details and download the JSON for the e-Way Bill portal's bulk-generation tool" }), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 12, flexWrap: "wrap", alignItems: "flex-end", marginBottom: 12 } }, /* @__PURE__ */ React.createElement(_Range, { from, to, setFrom, setTo }), /* @__PURE__ */ React.createElement(_Inp, { label: "Transporter ID" }, /* @__PURE__ */ React.createElement("input", { className: "field-input", value: t.transporterId, onChange: (e) => setT({ ...t, transporterId: e.target.value }) })), /* @__PURE__ */ React.createElement(_Inp, { label: "Transporter name" }, /* @__PURE__ */ React.createElement("input", { className: "field-input", value: t.transporterName, onChange: (e) => setT({ ...t, transporterName: e.target.value }) })), /* @__PURE__ */ React.createElement(_Inp, { label: "Mode" }, /* @__PURE__ */ React.createElement("select", { className: "field-input", value: t.transMode, onChange: (e) => setT({ ...t, transMode: e.target.value }) }, /* @__PURE__ */ React.createElement("option", { value: "1" }, "Road"), /* @__PURE__ */ React.createElement("option", { value: "2" }, "Rail"), /* @__PURE__ */ React.createElement("option", { value: "3" }, "Air"), /* @__PURE__ */ React.createElement("option", { value: "4" }, "Ship"))), /* @__PURE__ */ React.createElement(_Inp, { label: "Distance (km)" }, /* @__PURE__ */ React.createElement("input", { type: "number", className: "field-input", style: { width: 100 }, value: t.distance, onChange: (e) => setT({ ...t, distance: e.target.value }) })), /* @__PURE__ */ React.createElement(_Inp, { label: "Vehicle no." }, /* @__PURE__ */ React.createElement("input", { className: "field-input", style: { width: 130 }, value: t.vehicleNo, onChange: (e) => setT({ ...t, vehicleNo: e.target.value }) })), /* @__PURE__ */ React.createElement("button", { className: "btn btn-primary", onClick: go }, "Download JSON")), invs.length === 0 ? /* @__PURE__ */ React.createElement(Empty, { text: "No tax invoices in this range." }) : /* @__PURE__ */ React.createElement(Wrap, { min: 640 }, /* @__PURE__ */ React.createElement(HeadRow, null, /* @__PURE__ */ React.createElement("th", { style: th }, /* @__PURE__ */ React.createElement("input", { type: "checkbox", onChange: (e) => {
    const s = {};
    if (e.target.checked) invs.forEach((i) => {
      s[i.invNo] = true;
    });
    setSel(s);
  } })), /* @__PURE__ */ React.createElement("th", { style: th }, "Date"), /* @__PURE__ */ React.createElement("th", { style: th }, "Invoice #"), /* @__PURE__ */ React.createElement("th", { style: th }, "Customer"), /* @__PURE__ */ React.createElement("th", { style: th }, "PIN"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Invoice value")), /* @__PURE__ */ React.createElement("tbody", null, invs.map((i) => {
    var _a, _b, _c, _d, _e;
    return /* @__PURE__ */ React.createElement("tr", { key: i.invNo, style: { borderBottom: "1px solid var(--border)" } }, /* @__PURE__ */ React.createElement("td", { style: td }, /* @__PURE__ */ React.createElement("input", { type: "checkbox", checked: !!sel[i.invNo], onChange: (e) => setSel({ ...sel, [i.invNo]: e.target.checked }) })), /* @__PURE__ */ React.createElement("td", { style: td }, fmtDate(i.date)), /* @__PURE__ */ React.createElement("td", { style: { ...td, fontWeight: 600 } }, i.invNo), /* @__PURE__ */ React.createElement("td", { style: td }, (_a = i.billTo) == null ? void 0 : _a.name), /* @__PURE__ */ React.createElement("td", { style: { ...td, color: ((_b = i.billTo) == null ? void 0 : _b.pin) || ((_c = i.billTo) == null ? void 0 : _c.pincode) ? "" : "var(--red)" } }, ((_d = i.billTo) == null ? void 0 : _d.pin) || ((_e = i.billTo) == null ? void 0 : _e.pincode) || "missing"), /* @__PURE__ */ React.createElement("td", { style: tdR }, fmt(Math.abs(getGrand(i)))));
  }))), /* @__PURE__ */ React.createElement(InfoNote, null, "Generates the standard bulk-upload JSON (supply type Outward, document type Invoice). Always check the file once in the portal's \u201CBulk Generation\u201D validator before relying on it \u2014 this tool does not call the government API."));
};
const TimeTrackingPage = ({ currentUser }) => {
  const [projs, setProjs] = useState(() => S.get(XK.PROJ, []) || []);
  const [log, setLog] = useState(() => S.get(XK.TIME, []) || []);
  const [tab, setTab] = useState("log");
  const [p, setP] = useState({ name: "", customer: "", rate: "" });
  const [e, setE] = useState({ date: today(), projectId: "", hours: "", notes: "", billable: true });
  const saveP = (u) => {
    setProjs(u);
    S.set(XK.PROJ, u);
  };
  const saveL = (u) => {
    setLog(u);
    S.set(XK.TIME, u);
  };
  const addProject = () => {
    if (!p.name.trim() || !p.customer.trim()) {
      toast.error("Project name and customer are required");
      return;
    }
    saveP([...projs, { id: Date.now().toString(), ...p, rate: parseFloat(p.rate) || 0 }]);
    setP({ name: "", customer: "", rate: "" });
  };
  const addEntry = () => {
    const h = parseFloat(e.hours) || 0;
    if (!e.projectId || h <= 0) {
      toast.error("Choose a project and enter hours");
      return;
    }
    saveL([...log, { id: Date.now().toString(), ...e, hours: h, billed: false }]);
    setE({ ...e, hours: "", notes: "" });
  };
  const nameOf = (id) => {
    var _a;
    return ((_a = projs.find((x) => x.id === id)) == null ? void 0 : _a.name) || "\u2014";
  };
  const bill = (pr) => {
    const rows = log.filter((x) => x.projectId === pr.id && x.billable && !x.billed);
    if (!rows.length) {
      toast.info("No unbilled billable hours");
      return;
    }
    const hrs = rows.reduce((s, x) => s + x.hours, 0);
    if (!window.confirm(`Create an invoice for ${hrs} h \xD7 ${fmt(pr.rate)} = ${fmt(hrs * pr.rate)} for ${pr.customer}?`)) return;
    const inv = convertItemsToInvoice({ ...blankSimpleCustomer(), name: pr.customer }, [{ desc: `${pr.name} \u2014 ${hrs} hours (${rows[0].date} to ${rows[rows.length - 1].date})`, qty: hrs, rate: pr.rate }], "Created from Time Tracking", currentUser);
    if (!inv) {
      toast.error("Could not create invoice");
      return;
    }
    saveL(log.map((x) => rows.includes(x) ? { ...x, billed: true, invNo: inv.invNo } : x));
    toast.success("Invoice " + inv.invNo + " created");
  };
  const unb = projs.map((x) => ({ ...x, h: log.filter((l) => l.projectId === x.id && l.billable && !l.billed).reduce((s, l) => s + l.hours, 0) }));
  return /* @__PURE__ */ React.createElement(PageShell, null, /* @__PURE__ */ React.createElement(PrHead, { title: "Time tracking", sub: "Log hours against projects and bill them to the customer" }), /* @__PURE__ */ React.createElement(KpiStrip, { items: [{ label: "Projects", value: String(projs.length) }, { label: "Hours logged", value: String(log.reduce((s, l) => s + l.hours, 0)) }, { label: "Unbilled value", value: fmt(unb.reduce((s, x) => s + x.h * x.rate, 0)), color: "var(--gold)" }] }), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, marginBottom: 12 } }, [["log", "Timesheet"], ["proj", "Projects"]].map(([k, l]) => /* @__PURE__ */ React.createElement("button", { key: k, className: "btn btn-sm " + (tab === k ? "btn-primary" : "btn-outline"), onClick: () => setTab(k) }, l))), tab === "proj" && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: "card", style: { padding: 14, marginBottom: 14, display: "flex", gap: 12, flexWrap: "wrap", alignItems: "flex-end" } }, /* @__PURE__ */ React.createElement(_Inp, { label: "Project name", w: 200 }, /* @__PURE__ */ React.createElement("input", { className: "field-input", value: p.name, onChange: (x) => setP({ ...p, name: x.target.value }) })), /* @__PURE__ */ React.createElement(_Inp, { label: "Customer", w: 220 }, /* @__PURE__ */ React.createElement("input", { className: "field-input", value: p.customer, onChange: (x) => setP({ ...p, customer: x.target.value }) })), /* @__PURE__ */ React.createElement(_Inp, { label: "Rate per hour (\u20B9)" }, /* @__PURE__ */ React.createElement("input", { type: "number", className: "field-input", value: p.rate, onChange: (x) => setP({ ...p, rate: x.target.value }) })), /* @__PURE__ */ React.createElement("button", { className: "btn btn-primary", onClick: addProject }, "Add project")), projs.length === 0 ? /* @__PURE__ */ React.createElement(Empty, { text: "No projects yet." }) : /* @__PURE__ */ React.createElement(Wrap, { min: 620 }, /* @__PURE__ */ React.createElement(HeadRow, null, /* @__PURE__ */ React.createElement("th", { style: th }, "Project"), /* @__PURE__ */ React.createElement("th", { style: th }, "Customer"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Rate/h"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Unbilled hours"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Unbilled value"), /* @__PURE__ */ React.createElement("th", { style: th })), /* @__PURE__ */ React.createElement("tbody", null, unb.map((x) => /* @__PURE__ */ React.createElement("tr", { key: x.id, style: { borderBottom: "1px solid var(--border)" } }, /* @__PURE__ */ React.createElement("td", { style: { ...td, fontWeight: 600 } }, x.name), /* @__PURE__ */ React.createElement("td", { style: td }, x.customer), /* @__PURE__ */ React.createElement("td", { style: tdR }, fmt(x.rate)), /* @__PURE__ */ React.createElement("td", { style: tdR }, x.h), /* @__PURE__ */ React.createElement("td", { style: tdR }, fmt(x.h * x.rate)), /* @__PURE__ */ React.createElement("td", { style: td }, /* @__PURE__ */ React.createElement("button", { className: "btn btn-sm btn-primary", disabled: !x.h, onClick: () => bill(x) }, "Create invoice"))))))), tab === "log" && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: "card", style: { padding: 14, marginBottom: 14, display: "flex", gap: 12, flexWrap: "wrap", alignItems: "flex-end" } }, /* @__PURE__ */ React.createElement(_Inp, { label: "Date" }, /* @__PURE__ */ React.createElement("input", { type: "date", className: "field-input", value: e.date, onChange: (x) => setE({ ...e, date: x.target.value }) })), /* @__PURE__ */ React.createElement(_Inp, { label: "Project", w: 200 }, /* @__PURE__ */ React.createElement("select", { className: "field-input", value: e.projectId, onChange: (x) => setE({ ...e, projectId: x.target.value }) }, /* @__PURE__ */ React.createElement("option", { value: "" }, "\u2014 choose \u2014"), projs.map((x) => /* @__PURE__ */ React.createElement("option", { key: x.id, value: x.id }, x.name)))), /* @__PURE__ */ React.createElement(_Inp, { label: "Hours" }, /* @__PURE__ */ React.createElement("input", { type: "number", className: "field-input", style: { width: 90 }, value: e.hours, onChange: (x) => setE({ ...e, hours: x.target.value }) })), /* @__PURE__ */ React.createElement(_Inp, { label: "Notes", w: 240 }, /* @__PURE__ */ React.createElement("input", { className: "field-input", value: e.notes, onChange: (x) => setE({ ...e, notes: x.target.value }) })), /* @__PURE__ */ React.createElement("label", { style: { fontSize: 12, display: "flex", gap: 6, alignItems: "center" } }, /* @__PURE__ */ React.createElement("input", { type: "checkbox", checked: e.billable, onChange: (x) => setE({ ...e, billable: x.target.checked }) }), "Billable"), /* @__PURE__ */ React.createElement("button", { className: "btn btn-primary", onClick: addEntry }, "Log time")), log.length === 0 ? /* @__PURE__ */ React.createElement(Empty, { text: "No time logged yet." }) : /* @__PURE__ */ React.createElement(Wrap, { min: 620 }, /* @__PURE__ */ React.createElement(HeadRow, null, /* @__PURE__ */ React.createElement("th", { style: th }, "Date"), /* @__PURE__ */ React.createElement("th", { style: th }, "Project"), /* @__PURE__ */ React.createElement("th", { style: th }, "Notes"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Hours"), /* @__PURE__ */ React.createElement("th", { style: th }, "Status"), /* @__PURE__ */ React.createElement("th", { style: th })), /* @__PURE__ */ React.createElement("tbody", null, [...log].reverse().map((l) => /* @__PURE__ */ React.createElement("tr", { key: l.id, style: { borderBottom: "1px solid var(--border)" } }, /* @__PURE__ */ React.createElement("td", { style: td }, fmtDate(l.date)), /* @__PURE__ */ React.createElement("td", { style: td }, nameOf(l.projectId)), /* @__PURE__ */ React.createElement("td", { style: td }, l.notes), /* @__PURE__ */ React.createElement("td", { style: tdR }, l.hours), /* @__PURE__ */ React.createElement("td", { style: td }, l.billed ? /* @__PURE__ */ React.createElement("span", { style: { color: "var(--green)" } }, "Billed ", l.invNo) : l.billable ? "Unbilled" : "Non-billable"), /* @__PURE__ */ React.createElement("td", { style: td }, !l.billed && /* @__PURE__ */ React.createElement("button", { className: "btn btn-sm btn-outline", onClick: () => saveL(log.filter((x) => x.id !== l.id)) }, "Delete"))))))));
};
const CUST_BLANK = { name: "", contact: "", gstin: "", pan: "", phone: "", email: "", address: "", shipAddress: "", city: "", state: "", pin: "", terms: "", creditLimit: "", openingBal: "", notes: "" };
const CustTextField = ({ label, value, onChange, ph, type, span }) => /* @__PURE__ */ React.createElement("div", { className: "field", style: { flex: span || "1 1 220px", marginBottom: 10 } }, /* @__PURE__ */ React.createElement("label", { className: "field-label" }, label), /* @__PURE__ */ React.createElement("input", { className: "field-input", type: type || "text", value: value || "", placeholder: ph || "", onChange: (e) => onChange(e.target.value) }));
const CustEditModal = ({ init, onSave, onClose }) => {
  const [f, setF] = useState({ ...CUST_BLANK, ...init });
  const u = (k) => (v) => setF((p) => ({ ...p, [k]: v }));
  return /* @__PURE__ */ React.createElement("div", { className: "overlay", onClick: (e) => e.target === e.currentTarget && onClose() }, /* @__PURE__ */ React.createElement("div", { className: "modal", style: { maxWidth: 760, width: "100%" } }, /* @__PURE__ */ React.createElement("div", { className: "modal-hdr" }, /* @__PURE__ */ React.createElement("span", { className: "modal-title" }, init && init.name ? "Edit customer" : "New customer"), /* @__PURE__ */ React.createElement("button", { className: "close-btn", onClick: onClose }, /* @__PURE__ */ React.createElement(Ic, { n: "x" }))), /* @__PURE__ */ React.createElement("div", { className: "modal-body" }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 12, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement(CustTextField, { label: "Customer name *", value: f.name, onChange: u("name"), span: "2 1 300px" }), /* @__PURE__ */ React.createElement(CustTextField, { label: "Contact person", value: f.contact, onChange: u("contact") }), /* @__PURE__ */ React.createElement(CustTextField, { label: "GSTIN", value: f.gstin, onChange: (v) => u("gstin")(v.toUpperCase()) }), /* @__PURE__ */ React.createElement(CustTextField, { label: "PAN", value: f.pan, onChange: (v) => u("pan")(v.toUpperCase()) }), /* @__PURE__ */ React.createElement(CustTextField, { label: "Phone", value: f.phone, onChange: u("phone") }), /* @__PURE__ */ React.createElement(CustTextField, { label: "Email", value: f.email, onChange: u("email") }), /* @__PURE__ */ React.createElement(CustTextField, { label: "Address", value: f.address, onChange: u("address"), span: "1 1 100%" }), /* @__PURE__ */ React.createElement(CustTextField, { label: "Shipping address (if different)", value: f.shipAddress, onChange: u("shipAddress"), span: "1 1 100%" }), /* @__PURE__ */ React.createElement(CustTextField, { label: "City", value: f.city, onChange: u("city") }), /* @__PURE__ */ React.createElement(CustTextField, { label: "State", value: f.state, onChange: u("state") }), /* @__PURE__ */ React.createElement(CustTextField, { label: "PIN", value: f.pin, onChange: u("pin") }), /* @__PURE__ */ React.createElement(CustTextField, { label: "Payment terms (days)", value: f.terms, onChange: u("terms"), type: "number" }), /* @__PURE__ */ React.createElement(CustTextField, { label: "Credit limit (\u20B9)", value: f.creditLimit, onChange: u("creditLimit"), type: "number" }), /* @__PURE__ */ React.createElement(CustTextField, { label: "Opening balance (\u20B9)", value: f.openingBal, onChange: u("openingBal"), type: "number" }), /* @__PURE__ */ React.createElement(CustTextField, { label: "Notes", value: f.notes, onChange: u("notes"), span: "1 1 100%" })), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 8 } }, /* @__PURE__ */ React.createElement("button", { className: "btn btn-outline", onClick: onClose }, "Cancel"), /* @__PURE__ */ React.createElement("button", { className: "btn btn-primary", onClick: () => {
    if (!f.name.trim()) {
      toast.error("Customer name required");
      return;
    }
    onSave(f);
  } }, "Save customer")))));
};
const CustomersPage = ({ user, go, onOpenInvoice, onNewTxn }) => {
  const [tick, setTick] = useState(0);
  const [q, setQ] = useState("");
  const [sel, setSel] = useState("");
  const [tab, setTab] = useState("overview");
  const [edit, setEdit] = useState(null);
  const [filt, setFilt] = useState("all");
  const [from, setFrom] = useState(fyStartOf(getFY()));
  const [to, setTo] = useState(today());
  const [cm, setCm] = useState("");
  const [menu, setMenu] = useState("");
  const [bulkOn, setBulkOn] = useState(false);
  const master = S.get(SK.CUST, []) || [];
  const invs = S.get(SK.INV, []) || [];
  const rows = useMemo(() => {
    const names = [...new Set([...master.map((c) => c.name), ...invs.map((i) => i.billTo && i.billTo.name)].filter(Boolean))].sort((a, b) => a.localeCompare(b));
    return names.map((n) => {
      const c = master.find((x) => x.name === n) || { name: n };
      let bal = 0;
      try {
        bal = buildStatement("customer", n, "1900-01-01", today()).closing;
      } catch (e) {
      }
      return { ...c, name: n, bal: r2(bal) };
    });
  }, [tick, invs.length, master.length]);
  const list = rows.filter((c) => (!q || (c.name + " " + (c.gstin || "") + " " + (c.city || "") + " " + (c.phone || "")).toLowerCase().includes(q.toLowerCase())) && (filt === "all" || (filt === "due" ? c.bal > 0.01 : c.bal <= 0.01)));
  const cur = rows.find((c) => c.name === sel);
  const mine = cur ? invs.filter((i) => String(i.billTo && i.billTo.name || "").trim().toLowerCase() === cur.name.trim().toLowerCase()) : [];
  const cKey = "ip_cust_comments";
  const allCm = S.get(cKey, {}) || {};
  const comments = cur ? allCm[cur.name] || [] : [];
  const saveCust = (f) => {
    const all = [...master];
    const i = all.findIndex((c) => c.name === (edit && edit.name));
    if (i >= 0) all[i] = { ...all[i], ...f };
    else {
      if (all.find((c) => c.name.toLowerCase() === f.name.toLowerCase())) {
        toast.error("Customer already exists");
        return;
      }
      all.push({ ...f, createdAt: (/* @__PURE__ */ new Date()).toISOString() });
    }
    S.set(SK.CUST, all);
    logAudit(i >= 0 ? "CUSTOMER_EDITED" : "CUSTOMER_ADDED", f.name, user);
    setEdit(null);
    setSel(f.name);
    setTick((t) => t + 1);
    toast.success("Customer saved");
  };
  const addComment = () => {
    if (!cm.trim()) return;
    const n = { ...allCm, [cur.name]: [{ t: cm.trim(), by: user && user.email || "", at: (/* @__PURE__ */ new Date()).toISOString() }, ...comments] };
    S.set(cKey, n);
    setCm("");
    setTick((t) => t + 1);
  };
  const newTxn = (kind) => {
    setMenu("");
    onNewTxn && onNewTxn(kind, { name: cur.name, address: cur.address || "", city: cur.city || "", state: cur.state || "", pin: cur.pin || "", gstin: cur.gstin || "", phone: cur.phone || "", email: cur.email || "" });
  };
  const st = cur && (tab === "statement" || tab === "overview") ? buildStatement("customer", cur.name, tab === "statement" ? from : "1900-01-01", tab === "statement" ? to : today()) : null;
  const totalDue = rows.reduce((s, c) => s + (c.bal > 0 ? c.bal : 0), 0);
  const exportList = (fm) => exportTableAs(fm, "Customers", "Customers", ["Customer", "Contact person", "GSTIN", "PAN", "Phone", "Email", "Billing address", "Shipping address", "City", "State", "PIN", "Payment terms (days)", "Credit limit", "Opening balance", "Invoices (count)", "Total billed", "Receivable", "Overdue", "Avg days to pay", "Last payment", "Health", "Notes"], list.map((c) => [c.name, c.contact || "", c.gstin || "", c.pan || "", c.phone || "", c.email || "", c.address || "", c.shipAddress || "", c.city || "", c.state || "", c.pin || "", c.terms || "", c.creditLimit || "", c.openingBal || "", ...(() => {
    const x = custInsights(c.name, c);
    return [x.bill.length, fmtN(x.lifetime)];
  })(), fmtN(c.bal), ...(() => {
    const x = custInsights(c.name, c);
    return [fmtN(x.overdueAmt), x.dtp == null ? "" : x.dtp.toFixed(0), x.lastPay ? fmtDate(x.lastPay) : "", x.score];
  })(), c.notes || ""]));
  const exportTxn = (fm) => exportTableAs(fm, "Transactions_" + cur.name.replace(/\W+/g, "_"), "Transactions \u2014 " + cur.name, ["Date", "Type", "Number", "Status", "Due date", "PO no.", "Supply type", "Taxable", "GST", "Total", "Paid", "Balance", "Paid on", "Created by"], mine.map((i) => {
    const g = Math.abs(getGrand(i));
    const p = invPaid(i);
    return [fmtDate(i.date), i.docType, i.invNo, i.status, i.dueDate ? fmtDate(i.dueDate) : "", i.poNo || "", i.docType === "NON GST INVOICE" ? "Non-GST" : i.gstType === "INTER" ? "IGST" : "CGST+SGST", fmtN(g - Math.abs(invGstAmt(i))), fmtN(Math.abs(invGstAmt(i))), fmtN(g), fmtN(p), fmtN(g - p), i.paidDate ? fmtDate(i.paidDate) : "", i.createdBy || ""];
  }));
  const exportStmt = (fm) => exportTableAs(fm, "Statement_" + cur.name.replace(/\W+/g, "_"), "Statement of Accounts \u2014 " + cur.name, ["Date", "Transaction", "Reference", "Debit", "Credit", "Balance"], [["", "Opening balance", "", "", "", fmtN(st.opening)], ...st.rows.map((r) => [fmtDate(r.date), r.type, r.ref, fmtN(r.dr), fmtN(r.cr), fmtN(r.bal)])]);
  const reminders = cur ? (S.get(SK.AUDIT, []) || []).filter((l) => /REMINDER/.test(JSON.stringify(l)) && mine.some((i) => JSON.stringify(l).includes(i.invNo))) : [];
  const TABS = [["overview", "Overview"], ["comments", "Comments"], ["txns", "Transactions"], ["mails", "Mails"], ["statement", "Statement"]];
  return /* @__PURE__ */ React.createElement("div", { style: { display: "flex", height: "calc(100vh - 64px)", minHeight: 420, gap: 0, overflow: "hidden" } }, /* @__PURE__ */ React.createElement("div", { style: { width: 310, flex: "0 0 310px", borderRight: "1px solid var(--border)", display: "flex", flexDirection: "column", minHeight: 0 } }, /* @__PURE__ */ React.createElement("div", { style: { padding: "12px 12px 8px", display: "flex", gap: 6, alignItems: "center" } }, /* @__PURE__ */ React.createElement("select", { className: "field-input", style: { flex: 1, height: 34 }, value: filt, onChange: (e) => setFilt(e.target.value) }, /* @__PURE__ */ React.createElement("option", { value: "all" }, "All customers"), /* @__PURE__ */ React.createElement("option", { value: "due" }, "With balance due"), /* @__PURE__ */ React.createElement("option", { value: "clear" }, "Settled")), /* @__PURE__ */ React.createElement("button", { className: "btn btn-primary btn-sm", onClick: () => setEdit({}) }, "+ New")), /* @__PURE__ */ React.createElement("div", { style: { padding: "0 12px 8px" } }, /* @__PURE__ */ React.createElement("input", { className: "field-input", placeholder: "Search name, GSTIN, city\u2026", value: q, onChange: (e) => setQ(e.target.value) })), /* @__PURE__ */ React.createElement("div", { style: { padding: "0 14px 6px", fontSize: 11, color: "var(--text3)" } }, list.length, " customers \xB7 receivable ", fmt(totalDue)), /* @__PURE__ */ React.createElement("div", { style: { flex: 1, overflowY: "auto", minHeight: 0 } }, list.length === 0 && /* @__PURE__ */ React.createElement("div", { style: { padding: 24, color: "var(--text3)", textAlign: "center" } }, "No customers found."), list.map((c) => /* @__PURE__ */ React.createElement("div", { key: c.name, onClick: () => {
    setSel(c.name);
    setTab("overview");
  }, style: { padding: "10px 14px", cursor: "pointer", borderBottom: "1px solid var(--border)", background: c.name === sel ? "var(--primary-bg)" : "transparent", borderLeft: c.name === sel ? "3px solid var(--primary)" : "3px solid transparent" } }, /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 700, fontSize: 13, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } }, c.name), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: c.bal > 0.01 ? "var(--red)" : "var(--text3)" } }, c.bal > 0.01 ? "Due " : "Balance ", fmt(c.bal))))), /* @__PURE__ */ React.createElement("div", { style: { padding: 8, borderTop: "1px solid var(--border)", display: "flex", gap: 6, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement(ExportMenu, { onExport: exportList, label: "Export" }), /* @__PURE__ */ React.createElement("button", { className: "btn btn-outline btn-sm", onClick: () => setBulkOn(true) }, "Bulk update (", list.length, ")"))), /* @__PURE__ */ React.createElement("div", { style: { flex: 1, minWidth: 0, overflowY: "auto", padding: "14px 20px" } }, !cur ? /* @__PURE__ */ React.createElement(Empty, { text: "Select a customer on the left to open the customer card." }) : /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 10 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 20, fontWeight: 800, flex: 1, minWidth: 180 } }, cur.name), /* @__PURE__ */ React.createElement("button", { className: "btn btn-outline", onClick: () => setEdit(master.find((c) => c.name === cur.name) || { name: cur.name }) }, "Edit"), /* @__PURE__ */ React.createElement("div", { style: { position: "relative" } }, /* @__PURE__ */ React.createElement("button", { className: "btn btn-primary", onClick: () => setMenu(menu === "t" ? "" : "t") }, "New Transaction \u25BE"), menu === "t" && /* @__PURE__ */ React.createElement("div", { className: "card", style: { position: "absolute", right: 0, top: "105%", zIndex: 30, minWidth: 190, padding: 4 } }, [["invoice", "Invoice"], ["quote", "Quotation"], ["salesorder", "Sales Order"], ["dc", "Delivery Challan"], ["creditnote", "Credit Note"], ["payment", "Payment Received"]].map(([k, l]) => /* @__PURE__ */ React.createElement("div", { key: k, onClick: () => newTxn(k), style: { padding: "8px 12px", cursor: "pointer", fontSize: 13 } }, l)))), /* @__PURE__ */ React.createElement("div", { style: { position: "relative" } }, /* @__PURE__ */ React.createElement("button", { className: "btn btn-outline", onClick: () => setMenu(menu === "m" ? "" : "m") }, "More \u25BE"), menu === "m" && /* @__PURE__ */ React.createElement("div", { className: "card", style: { position: "absolute", right: 0, top: "105%", zIndex: 30, minWidth: 190, padding: 4 } }, [["Send payment reminder", () => {
    try {
      sessionStorage.setItem("ab_rem", cur.name);
    } catch (e) {
    }
    go("reminders");
  }], ["Open in Statements", () => {
    try {
      sessionStorage.setItem("ab_stmt", JSON.stringify({ type: "customer", party: cur.name }));
    } catch (e) {
    }
    go("statements");
  }], ["Delete customer", () => {
    if (!window.confirm("Delete " + cur.name + " from the customer master? Invoices are kept.")) return;
    S.set(SK.CUST, master.filter((c) => c.name !== cur.name));
    setSel("");
    setTick((t) => t + 1);
  }]].map(([l, fn]) => /* @__PURE__ */ React.createElement("div", { key: l, onClick: () => {
    setMenu("");
    fn();
  }, style: { padding: "8px 12px", cursor: "pointer", fontSize: 13 } }, l))))), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 4, borderBottom: "1px solid var(--border)", marginBottom: 14, flexWrap: "wrap" } }, TABS.map(([k, l]) => /* @__PURE__ */ React.createElement("div", { key: k, onClick: () => setTab(k), style: { padding: "8px 14px", cursor: "pointer", fontWeight: tab === k ? 800 : 500, borderBottom: tab === k ? "3px solid var(--primary)" : "3px solid transparent", color: tab === k ? "var(--primary2)" : "var(--text2)" } }, l))), tab === "overview" && /* @__PURE__ */ React.createElement(CustomerOverview, { cur, ins: custInsights(cur.name, cur), onEdit: () => setEdit(master.find((c) => c.name === cur.name) || { name: cur.name }), go }), tab === "comments" && /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, marginBottom: 12 } }, /* @__PURE__ */ React.createElement("input", { className: "field-input", style: { flex: 1 }, placeholder: "Add a comment\u2026", value: cm, onChange: (e) => setCm(e.target.value), onKeyDown: (e) => e.key === "Enter" && addComment() }), /* @__PURE__ */ React.createElement("button", { className: "btn btn-primary", onClick: addComment }, "Add")), comments.length === 0 ? /* @__PURE__ */ React.createElement(Empty, { text: "No comments yet." }) : comments.map((c, i) => /* @__PURE__ */ React.createElement("div", { key: i, className: "card", style: { padding: "10px 14px", marginBottom: 8 } }, /* @__PURE__ */ React.createElement("div", null, c.t), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "var(--text3)", marginTop: 3 } }, c.by, " \xB7 ", new Date(c.at).toLocaleString("en-IN"))))), tab === "txns" && /* @__PURE__ */ React.createElement(React.Fragment, null, mine.length > 0 && /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "flex-end", marginBottom: 8 } }, /* @__PURE__ */ React.createElement(ExportMenu, { onExport: exportTxn })), mine.length === 0 ? /* @__PURE__ */ React.createElement(Empty, { text: "No transactions for this customer." }) : /* @__PURE__ */ React.createElement(Wrap, { min: 1100 }, /* @__PURE__ */ React.createElement(HeadRow, null, /* @__PURE__ */ React.createElement("th", { style: th }, "Date"), /* @__PURE__ */ React.createElement("th", { style: th }, "Type"), /* @__PURE__ */ React.createElement("th", { style: th }, "Number"), /* @__PURE__ */ React.createElement("th", { style: th }, "Status"), /* @__PURE__ */ React.createElement("th", { style: th }, "Due date"), /* @__PURE__ */ React.createElement("th", { style: th }, "PO no."), /* @__PURE__ */ React.createElement("th", { style: thR }, "Taxable"), /* @__PURE__ */ React.createElement("th", { style: thR }, "GST"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Amount"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Paid"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Balance"), /* @__PURE__ */ React.createElement("th", { style: th })), /* @__PURE__ */ React.createElement("tbody", null, [...mine].sort((a, b) => String(b.date).localeCompare(String(a.date))).map((i) => /* @__PURE__ */ React.createElement("tr", { key: i.invNo, style: { borderBottom: "1px solid var(--border)" } }, /* @__PURE__ */ React.createElement("td", { style: td }, fmtDate(i.date)), /* @__PURE__ */ React.createElement("td", { style: td }, i.docType), /* @__PURE__ */ React.createElement("td", { style: td }, i.invNo), /* @__PURE__ */ React.createElement("td", { style: td }, i.status), /* @__PURE__ */ React.createElement("td", { style: td }, i.dueDate ? fmtDate(i.dueDate) : "\u2014"), /* @__PURE__ */ React.createElement("td", { style: td }, i.poNo || "\u2014"), /* @__PURE__ */ React.createElement("td", { style: tdR }, fmt(Math.abs(getGrand(i)) - Math.abs(invGstAmt(i)))), /* @__PURE__ */ React.createElement("td", { style: tdR }, fmt(Math.abs(invGstAmt(i)))), /* @__PURE__ */ React.createElement("td", { style: tdR }, fmt(Math.abs(getGrand(i)))), /* @__PURE__ */ React.createElement("td", { style: tdR }, fmt(invPaid(i))), /* @__PURE__ */ React.createElement("td", { style: { ...tdR, fontWeight: 700 } }, fmt(Math.abs(getGrand(i)) - invPaid(i))), /* @__PURE__ */ React.createElement("td", { style: td }, /* @__PURE__ */ React.createElement("button", { className: "btn btn-sm btn-outline-primary", onClick: () => onOpenInvoice && onOpenInvoice(i) }, "Open"))))))), tab === "mails" && (reminders.length === 0 ? /* @__PURE__ */ React.createElement(Empty, { text: "No reminders or mails logged for this customer yet." }) : reminders.map((l, i) => /* @__PURE__ */ React.createElement("div", { key: i, className: "card", style: { padding: "10px 14px", marginBottom: 8 } }, /* @__PURE__ */ React.createElement("div", null, l.detail || l.details || l.msg || JSON.stringify(l)), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "var(--text3)" } }, l.ts ? new Date(l.ts).toLocaleString("en-IN") : "")))), tab === "statement" && st && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 10, alignItems: "flex-end", flexWrap: "wrap", marginBottom: 10 } }, /* @__PURE__ */ React.createElement("div", { className: "field", style: { marginBottom: 0 } }, /* @__PURE__ */ React.createElement("label", { className: "field-label" }, "From"), /* @__PURE__ */ React.createElement("input", { type: "date", className: "field-input", value: from, onChange: (e) => setFrom(e.target.value) })), /* @__PURE__ */ React.createElement("div", { className: "field", style: { marginBottom: 0 } }, /* @__PURE__ */ React.createElement("label", { className: "field-label" }, "To"), /* @__PURE__ */ React.createElement("input", { type: "date", className: "field-input", value: to, onChange: (e) => setTo(e.target.value) })), /* @__PURE__ */ React.createElement("div", { style: { flex: 1 } }), /* @__PURE__ */ React.createElement(ExportMenu, { onExport: exportStmt }), /* @__PURE__ */ React.createElement("button", { className: "btn btn-primary", onClick: () => {
    try {
      sessionStorage.setItem("ab_stmt", JSON.stringify({ type: "customer", party: cur.name }));
    } catch (e) {
    }
    go("statements");
  } }, "Print / PDF")), /* @__PURE__ */ React.createElement(KpiStrip, { items: [{ label: "Opening balance", value: fmt(st.opening) }, { label: "Invoiced", value: fmt(st.debits) }, { label: "Received", value: fmt(st.credits), color: "var(--green)" }, { label: "Balance due", value: fmt(st.closing) }] }), /* @__PURE__ */ React.createElement(Wrap, { min: 680 }, /* @__PURE__ */ React.createElement(HeadRow, null, /* @__PURE__ */ React.createElement("th", { style: th }, "Date"), /* @__PURE__ */ React.createElement("th", { style: th }, "Transaction"), /* @__PURE__ */ React.createElement("th", { style: th }, "Details"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Amount"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Payments"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Balance")), /* @__PURE__ */ React.createElement("tbody", null, /* @__PURE__ */ React.createElement("tr", { style: { background: "var(--card2)" } }, /* @__PURE__ */ React.createElement("td", { style: td }, fmtDate(from)), /* @__PURE__ */ React.createElement("td", { style: td, colSpan: 4 }, /* @__PURE__ */ React.createElement("i", null, "*** Opening balance ***")), /* @__PURE__ */ React.createElement("td", { style: tdR }, fmt(st.opening))), st.rows.map((r, i) => /* @__PURE__ */ React.createElement("tr", { key: i, style: { borderBottom: "1px solid var(--border)" } }, /* @__PURE__ */ React.createElement("td", { style: td }, fmtDate(r.date)), /* @__PURE__ */ React.createElement("td", { style: td }, r.type), /* @__PURE__ */ React.createElement("td", { style: td }, r.ref), /* @__PURE__ */ React.createElement("td", { style: tdR }, r.dr ? fmt(r.dr) : ""), /* @__PURE__ */ React.createElement("td", { style: tdR }, r.cr ? fmt(r.cr) : ""), /* @__PURE__ */ React.createElement("td", { style: tdR }, fmt(r.bal))))))))), bulkOn && /* @__PURE__ */ React.createElement(
    BulkUpdateModal,
    {
      title: "Bulk update customers",
      count: list.length,
      onClose: () => setBulkOn(false),
      fields: [{ key: "terms", label: "Payment terms (days)", type: "number" }, { key: "creditLimit", label: "Credit limit (\u20B9)", type: "number" }, { key: "state", label: "State" }, { key: "city", label: "City" }],
      onApply: (patch) => {
        const names = new Set(list.map((c) => c.name));
        const all = [...master];
        names.forEach((n) => {
          const i = all.findIndex((c) => c.name === n);
          if (i >= 0) all[i] = { ...all[i], ...patch };
          else all.push({ name: n, ...patch });
        });
        S.set(SK.CUST, all);
        logAudit("CUSTOMER_EDITED", "Bulk update on " + names.size + " customers: " + Object.keys(patch).join(", "), user);
        setTick((t) => t + 1);
        toast.success(names.size + " customers updated");
      }
    }
  ), edit && /* @__PURE__ */ React.createElement(CustEditModal, { init: edit, onSave: saveCust, onClose: () => setEdit(null) }));
};
const InvoiceViewCard = ({ inv, user, onBack, onEdit }) => {
  const co = S.get(SK.CO, {}) || {};
  const items = (inv.items || []).filter((r) => r.desc);
  const isNG = inv.docType === "NON GST INVOICE";
  const isCN = inv.docType === "CREDIT NOTE";
  const grand = Math.abs(getGrand(inv));
  const paid = invPaid(inv);
  const bal = Math.max(0, grand - paid);
  const frozen = isSalesFrozen(inv) && !isSuperAdmin(user && user.email);
  const stc = { Paid: "var(--green)", Sent: "var(--primary2)", Draft: "var(--text3)", Cancelled: "var(--red)" }[inv.status] || "var(--gold)";
  const od = inv.status !== "Paid" && inv.status !== "Draft" && inv.dueDate && inv.dueDate < today();
  const edit = () => {
    if (frozen) {
      toast.error((inv.date || "").slice(0, 7) + " is frozen \u2014 ask the Super Admin to unfreeze before editing.");
      return;
    }
    onEdit(inv);
  };
  const dup = () => {
    if (!window.confirm("Create a duplicate of " + inv.invNo + "?\nIt opens as an unsaved draft with a new number.")) return;
    onEdit({ ...inv, invNo: genInvNo(inv.docType), date: today(), dueDate: "", status: "Draft", sentToCustomer: false, paidDate: "", payments: [], time: nowTime(), _isDuplicate: true });
    toast.success("Duplicate opened \u2014 review and Save to create it");
  };
  const bt = inv.billTo || {};
  const wa = () => {
    let ph = String(bt.phone || "").replace(/\D/g, "");
    if (ph.length === 10) ph = "91" + ph;
    const msg = `Hello ${bt.name || ""},
Please find ${inv.docType === "TAX INVOICE" ? "invoice" : inv.docType.toLowerCase()} ${inv.invNo} dated ${fmtDate(inv.date)} for ${fmt(grand)}${bal > 0.01 ? ` (balance due ${fmt(bal)}${inv.dueDate ? ", due " + fmtDate(inv.dueDate) : ""})` : ""}.
Thank you \u2014 ${co.name || ""}`;
    window.open("https://wa.me/" + ph + "?text=" + encodeURIComponent(msg), "_blank");
  };
  const Row = ({ l, v }) => /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", gap: 10, padding: "5px 0", fontSize: 13 } }, /* @__PURE__ */ React.createElement("span", { style: { color: "var(--text3)" } }, l), /* @__PURE__ */ React.createElement("span", { style: { fontWeight: 600, textAlign: "right" } }, v || "\u2014"));
  return /* @__PURE__ */ React.createElement(PageShell, null, /* @__PURE__ */ React.createElement(PrHead, { title: `${inv.docType === "TAX INVOICE" ? "Invoice" : inv.docType} ${inv.invNo}`, sub: `${bt.name || ""} \xB7 ${fmtDate(inv.date)}` }, /* @__PURE__ */ React.createElement("button", { className: "btn btn-outline", onClick: onBack }, "\u2190 Back to invoices"), /* @__PURE__ */ React.createElement("button", { className: "btn btn-outline-primary", onClick: () => makePDF(inv, co, S.get(SK.TERMS, DEFAULT_TERMS)) }, "Download PDF"), /* @__PURE__ */ React.createElement("button", { className: "btn btn-outline", onClick: wa }, "WhatsApp"), /* @__PURE__ */ React.createElement("button", { className: "btn btn-outline", onClick: dup }, "Duplicate"), /* @__PURE__ */ React.createElement("button", { className: "btn btn-primary", onClick: edit, title: frozen ? "This month is frozen" : "Edit this invoice" }, "Edit", frozen ? " \u{1F512}" : "")), /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "minmax(0,1fr) 320px", gap: 16, alignItems: "start" }, className: "invcard-grid" }, /* @__PURE__ */ React.createElement("div", { className: "card", style: { padding: 0, overflow: "hidden" } }, /* @__PURE__ */ React.createElement("div", { style: { padding: "16px 20px", borderBottom: "1px solid var(--border)", display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" } }, /* @__PURE__ */ React.createElement("div", { style: { flex: 1, minWidth: 200 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "var(--text3)", letterSpacing: 1, fontWeight: 700 } }, "BILL TO"), /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 800, fontSize: 16 } }, bt.name || "\u2014"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12.5, color: "var(--text2)" } }, [bt.address, bt.city, bt.state, bt.pin].filter(Boolean).join(", ")), bt.gstin && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, fontFamily: "monospace", color: "var(--gold)" } }, "GSTIN ", bt.gstin)), /* @__PURE__ */ React.createElement("div", { style: { textAlign: "right" } }, /* @__PURE__ */ React.createElement("span", { style: { padding: "4px 12px", borderRadius: 20, fontWeight: 800, fontSize: 12, color: stc, border: "1px solid " + stc } }, od ? "Overdue" : inv.status), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 26, fontWeight: 800, marginTop: 6, color: isCN ? "var(--red)" : "var(--text)" } }, isCN ? "\u2212" : "", fmt(grand)))), /* @__PURE__ */ React.createElement("div", { style: { overflow: "auto" } }, /* @__PURE__ */ React.createElement("table", { style: { width: "100%", borderCollapse: "collapse", minWidth: 640 } }, /* @__PURE__ */ React.createElement("thead", null, /* @__PURE__ */ React.createElement("tr", { style: { background: "var(--card2)" } }, ["#", "Item / description", "HSN", "Qty", "Rate", "Taxable", "GST", "Amount"].map((h, i) => /* @__PURE__ */ React.createElement("th", { key: h, style: { ...i > 2 ? thR : th, padding: "9px 12px" } }, h)))), /* @__PURE__ */ React.createElement("tbody", null, items.map((r, i) => {
    const q = parseFloat(r.qty) || 0, rt = parseFloat(r.rate) || 0;
    return /* @__PURE__ */ React.createElement("tr", { key: i, style: { borderBottom: "1px solid var(--border)" } }, /* @__PURE__ */ React.createElement("td", { style: td }, i + 1), /* @__PURE__ */ React.createElement("td", { style: td }, r.desc), /* @__PURE__ */ React.createElement("td", { style: td }, isNG ? "" : r.hsnCode), /* @__PURE__ */ React.createElement("td", { style: tdR }, q, " ", r.unit || ""), /* @__PURE__ */ React.createElement("td", { style: tdR }, fmtN(rt)), /* @__PURE__ */ React.createElement("td", { style: tdR }, isNG ? fmtN(q * rt) : fmtN(r.taxable)), /* @__PURE__ */ React.createElement("td", { style: tdR }, isNG ? "\u2014" : fmtN(r.gstAmt) + " (" + (r.taxRate || 0) + "%)"), /* @__PURE__ */ React.createElement("td", { style: { ...tdR, fontWeight: 700 } }, fmtN(isNG ? q * rt : r.total)));
  })))), /* @__PURE__ */ React.createElement("div", { style: { padding: "14px 20px", marginLeft: "auto", maxWidth: 340 } }, !isNG && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(Row, { l: "Sub total", v: fmt(inv.subtotal) }), Object.entries(inv.taxBreakdown || {}).map(([k, v]) => /* @__PURE__ */ React.createElement(Row, { key: k, l: `GST @ ${k}%`, v: fmt(v) })), !!inv.roundOff && /* @__PURE__ */ React.createElement(Row, { l: "Round off", v: fmtN(inv.roundOff) })), /* @__PURE__ */ React.createElement("div", { style: { borderTop: "2px solid var(--border2)", marginTop: 6 } }, /* @__PURE__ */ React.createElement(Row, { l: "Total", v: /* @__PURE__ */ React.createElement("b", { style: { fontSize: 15 } }, fmt(grand)) }))), inv.notes && /* @__PURE__ */ React.createElement("div", { style: { padding: "10px 20px 16px", fontSize: 12.5, color: "var(--text2)" } }, /* @__PURE__ */ React.createElement("b", null, "Notes: "), inv.notes)), /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gap: 12 } }, /* @__PURE__ */ React.createElement("div", { className: "card", style: { padding: 16 } }, /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 800, marginBottom: 6 } }, "Payment"), /* @__PURE__ */ React.createElement(Row, { l: "Invoiced", v: fmt(grand) }), /* @__PURE__ */ React.createElement(Row, { l: "Received", v: fmt(paid) }), /* @__PURE__ */ React.createElement(Row, { l: "Balance due", v: /* @__PURE__ */ React.createElement("b", { style: { color: bal > 0.01 ? "var(--red)" : "var(--green)" } }, fmt(bal)) }), inv.paidDate && /* @__PURE__ */ React.createElement(Row, { l: "Paid on", v: fmtDate(inv.paidDate) }), /* @__PURE__ */ React.createElement("div", { style: { height: 8, borderRadius: 6, background: "var(--card2)", overflow: "hidden", marginTop: 8 } }, /* @__PURE__ */ React.createElement("div", { style: { width: Math.min(100, grand ? paid / grand * 100 : 0) + "%", height: "100%", background: "var(--green)" } }))), /* @__PURE__ */ React.createElement("div", { className: "card", style: { padding: 16 } }, /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 800, marginBottom: 6 } }, "Details"), /* @__PURE__ */ React.createElement(Row, { l: "Type", v: inv.docType }), /* @__PURE__ */ React.createElement(Row, { l: "Invoice date", v: fmtDate(inv.date) }), /* @__PURE__ */ React.createElement(Row, { l: "Due date", v: inv.dueDate ? fmtDate(inv.dueDate) : "" }), /* @__PURE__ */ React.createElement(Row, { l: "PO / ref", v: inv.poNo }), /* @__PURE__ */ React.createElement(Row, { l: "Supply type", v: isNG ? "Non-GST" : inv.gstType === "INTER" ? "Inter-state (IGST)" : "Intra-state (CGST+SGST)" }), inv.origInvNo && /* @__PURE__ */ React.createElement(Row, { l: "Against invoice", v: inv.origInvNo }), /* @__PURE__ */ React.createElement(Row, { l: "Created by", v: inv.createdBy }), /* @__PURE__ */ React.createElement(Row, { l: "Time", v: inv.time })), frozen && /* @__PURE__ */ React.createElement(InfoNote, null, "This month is frozen. The invoice can be viewed and downloaded but not edited."))), /* @__PURE__ */ React.createElement("style", null, `@media(max-width:980px){.invcard-grid{grid-template-columns:1fr!important}}`));
};
const BulkUpdateModal = ({ title, count, fields, onApply, onClose }) => {
  const [vals, setVals] = useState({});
  const [use, setUse] = useState({});
  const set = (k, v) => {
    setVals((p) => ({ ...p, [k]: v }));
    setUse((p) => ({ ...p, [k]: true }));
  };
  const patch = {};
  fields.forEach((f) => {
    if (use[f.key]) patch[f.key] = vals[f.key] === void 0 ? "" : vals[f.key];
  });
  return /* @__PURE__ */ React.createElement("div", { className: "overlay", onClick: (e) => e.target === e.currentTarget && onClose() }, /* @__PURE__ */ React.createElement("div", { className: "modal", style: { maxWidth: 560, width: "100%" } }, /* @__PURE__ */ React.createElement("div", { className: "modal-hdr" }, /* @__PURE__ */ React.createElement("span", { className: "modal-title" }, title), /* @__PURE__ */ React.createElement("button", { className: "close-btn", onClick: onClose }, /* @__PURE__ */ React.createElement(Ic, { n: "x" }))), /* @__PURE__ */ React.createElement("div", { className: "modal-body" }, /* @__PURE__ */ React.createElement(InfoNote, null, "Applies to the ", /* @__PURE__ */ React.createElement("b", null, count), " record(s) currently shown (respecting your search/filter). Tick a field to change it; unticked fields are left alone."), /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gap: 10, marginTop: 12 } }, fields.map((f) => /* @__PURE__ */ React.createElement("div", { key: f.key, style: { display: "flex", alignItems: "center", gap: 10 } }, /* @__PURE__ */ React.createElement("input", { type: "checkbox", checked: !!use[f.key], onChange: (e) => setUse((p) => ({ ...p, [f.key]: e.target.checked })) }), /* @__PURE__ */ React.createElement("div", { style: { width: 150, fontSize: 13, fontWeight: 600 } }, f.label), f.options ? /* @__PURE__ */ React.createElement("select", { className: "field-input", style: { flex: 1 }, value: vals[f.key] || "", onChange: (e) => set(f.key, e.target.value) }, /* @__PURE__ */ React.createElement("option", { value: "" }, "\u2014 choose \u2014"), f.options.map((o) => /* @__PURE__ */ React.createElement("option", { key: o, value: o }, o))) : /* @__PURE__ */ React.createElement("input", { className: "field-input", style: { flex: 1 }, type: f.type || "text", value: vals[f.key] || "", onChange: (e) => set(f.key, e.target.value) })))), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 16 } }, /* @__PURE__ */ React.createElement("button", { className: "btn btn-outline", onClick: onClose }, "Cancel"), /* @__PURE__ */ React.createElement("button", { className: "btn btn-primary", disabled: !Object.keys(patch).length || !count, onClick: () => {
    if (!window.confirm(`Update ${Object.keys(patch).length} field(s) on ${count} record(s)? This cannot be undone.`)) return;
    onApply(patch);
    onClose();
  } }, "Apply to ", count)))));
};
const DailyDigest = ({ go }) => {
  const t = today();
  const in7 = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
  const invs = (S.get(SK.INV, []) || []).filter((i) => i.docType !== "CREDIT NOTE" && i.status !== "Draft" && i.status !== "Cancelled");
  const openAmt = (i) => Math.max(0, Math.abs(getGrand(i)) - invPaid(i));
  const todays = invs.filter((i) => i.date === t);
  const paidToday = invs.filter((i) => i.paidDate === t);
  const overdue = invs.filter((i) => i.status !== "Paid" && i.dueDate && i.dueDate < t && openAmt(i) > 0.01);
  const soon = invs.filter((i) => i.status !== "Paid" && i.dueDate && i.dueDate >= t && i.dueDate <= in7 && openAmt(i) > 0.01);
  const sum = (a) => a.reduce((s, i) => s + Math.abs(getGrand(i)), 0);
  const sumO = (a) => a.reduce((s, i) => s + openAmt(i), 0);
  const items = [["Sales today", todays.length + " invoice(s)", fmt(sum(todays)), "var(--primary2)"], ["Received today", paidToday.length + " invoice(s)", fmt(sum(paidToday)), "var(--green)"], ["Overdue", overdue.length + " invoice(s)", fmt(sumO(overdue)), "var(--red)"], ["Due in 7 days", soon.length + " invoice(s)", fmt(sumO(soon)), "var(--gold)"]];
  return /* @__PURE__ */ React.createElement("div", { className: "card", style: { padding: 14, marginBottom: 14 } }, /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 800, marginBottom: 8 } }, "Today\u2019s digest ", /* @__PURE__ */ React.createElement("span", { style: { fontWeight: 500, color: "var(--text3)", fontSize: 12 } }, "\xB7 ", fmtDate(t))), /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: 10 } }, items.map(([l, c, v, col]) => /* @__PURE__ */ React.createElement("div", { key: l, style: { background: "var(--card2)", borderRadius: 10, padding: "10px 12px" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "var(--text3)", fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.5 } }, l), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 18, fontWeight: 800, color: col } }, v), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11.5, color: "var(--text3)" } }, c)))), overdue.length > 0 && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 10, fontSize: 12.5 } }, /* @__PURE__ */ React.createElement("button", { className: "btn btn-outline-primary btn-sm", onClick: () => go("reminders") }, "Send payment reminders (", overdue.length, ")")));
};
const MON_S = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const monthsBack = (n) => {
  const out = [];
  const d = /* @__PURE__ */ new Date();
  for (let i = n - 1; i >= 0; i--) {
    const x = new Date(d.getFullYear(), d.getMonth() - i, 1);
    out.push({ key: x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0"), label: MON_S[x.getMonth()] + " " + String(x.getFullYear()).slice(2) });
  }
  return out;
};
const AGE_LABELS = ["Current", "1-30", "31-60", "61-90", "90+"];
const ageBuckets = (rows) => {
  const b = [0, 0, 0, 0, 0];
  const t = today();
  rows.forEach((r) => {
    const d = daysBetween(r.due || t, t);
    const k = d <= 0 ? 0 : d <= 30 ? 1 : d <= 60 ? 2 : d <= 90 ? 3 : 4;
    b[k] += r.amt;
  });
  return b;
};
const shortAmt = (v) => {
  const a = Math.abs(v);
  return (v < 0 ? "-" : "") + (a >= 1e7 ? (a / 1e7).toFixed(1) + "Cr" : a >= 1e5 ? (a / 1e5).toFixed(1) + "L" : a >= 1e3 ? (a / 1e3).toFixed(1) + "k" : Math.round(a));
};
const MiniBars = ({ data, h = 150, colors }) => {
  const W = 520, pad = 26, bw = (W - pad * 2) / Math.max(1, data.length);
  const max = Math.max(1, ...data.map((d) => Math.max(d.v, d.v2 || 0)));
  return /* @__PURE__ */ React.createElement("svg", { viewBox: `0 0 ${W} ${h + 28}`, style: { width: "100%", maxWidth: 640 } }, [0, 0.5, 1].map((f) => /* @__PURE__ */ React.createElement("g", { key: f }, /* @__PURE__ */ React.createElement("line", { x1: pad, x2: W - pad, y1: h - h * f, y2: h - h * f, stroke: "var(--border)", strokeWidth: ".6" }), /* @__PURE__ */ React.createElement("text", { x: pad - 4, y: h - h * f + 3, fontSize: "8", fill: "var(--text3)", textAnchor: "end" }, shortAmt(max * f)))), data.map((d, i) => {
    const x = pad + i * bw, w = d.v2 != null ? bw / 2 - 4 : bw - 12;
    const hh = Math.max(d.v > 0 ? 2 : 0, d.v / max * h, 0);
    const h2 = Math.max(d.v2 > 0 ? 2 : 0, (d.v2 || 0) / max * h, 0);
    return /* @__PURE__ */ React.createElement("g", { key: i }, /* @__PURE__ */ React.createElement("rect", { x: x + (d.v2 != null ? 3 : 6), y: h - hh, width: w, height: hh, rx: "2", fill: colors && colors[0] || "#4F6FE8" }, /* @__PURE__ */ React.createElement("title", null, `${d.label}: ${fmt(d.v)}`)), d.v2 != null && /* @__PURE__ */ React.createElement("rect", { x: x + bw / 2, y: h - h2, width: w, height: h2, rx: "2", fill: colors && colors[1] || "#17A673" }, /* @__PURE__ */ React.createElement("title", null, `${d.label}: ${fmt(d.v2)}`)), /* @__PURE__ */ React.createElement("text", { x: x + bw / 2, y: h + 13, fontSize: "9", fill: "var(--text3)", textAnchor: "middle" }, d.label));
  }));
};
const StatTile = ({ l, v, s, c }) => /* @__PURE__ */ React.createElement("div", { style: { background: "var(--card2)", borderRadius: 10, padding: "10px 12px", minWidth: 0 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10.5, color: "var(--text3)", fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.5 } }, l), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 17, fontWeight: 800, color: c || "var(--text)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } }, v), s && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "var(--text3)" } }, s));
const SecCard = ({ title, right, children, pad }) => /* @__PURE__ */ React.createElement("div", { className: "card", style: { padding: pad == null ? 16 : pad, marginBottom: 14 } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 } }, /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 800, fontSize: 14 } }, title), right), children);
const AgeBars = ({ vals }) => {
  const tot = vals.reduce((a, b) => a + b, 0) || 1;
  const cols = ["#17A673", "#E69A12", "#F08C00", "#E4572E", "#C0392B"];
  return /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", height: 14, borderRadius: 7, overflow: "hidden", background: "var(--card2)" } }, vals.map((v, i) => /* @__PURE__ */ React.createElement("div", { key: i, style: { width: v / tot * 100 + "%", background: cols[i] }, title: `${AGE_LABELS[i]}: ${fmt(v)}` }))), /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(5,1fr)", gap: 6, marginTop: 8 } }, vals.map((v, i) => /* @__PURE__ */ React.createElement("div", { key: i, style: { fontSize: 11 } }, /* @__PURE__ */ React.createElement("span", { style: { display: "inline-block", width: 8, height: 8, borderRadius: 2, background: cols[i], marginRight: 5 } }), AGE_LABELS[i], /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 700, fontSize: 12 } }, fmt(v))))));
};
const Timeline = ({ events }) => events.length === 0 ? /* @__PURE__ */ React.createElement(Empty, { text: "No activity yet." }) : /* @__PURE__ */ React.createElement("div", { style: { position: "relative", paddingLeft: 22 } }, /* @__PURE__ */ React.createElement("div", { style: { position: "absolute", left: 7, top: 4, bottom: 4, width: 2, background: "var(--border)" } }), events.map((e, i) => /* @__PURE__ */ React.createElement("div", { key: i, style: { position: "relative", marginBottom: 12 } }, /* @__PURE__ */ React.createElement("span", { style: { position: "absolute", left: -21, top: 3, width: 10, height: 10, borderRadius: "50%", background: e.c || "var(--primary)", border: "2px solid var(--card)" } }), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "var(--text3)" } }, fmtDate(e.date), e.time ? " \xB7 " + e.time : ""), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, fontWeight: 600 } }, e.t), e.s && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "var(--text2)" } }, e.s))));
const KV = ({ l, v, mono }) => /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 10, padding: "4px 0", fontSize: 13 } }, /* @__PURE__ */ React.createElement("span", { style: { color: "var(--text3)", width: 112, flex: "0 0 112px" } }, l), /* @__PURE__ */ React.createElement("span", { style: { fontWeight: 600, wordBreak: "break-word", fontFamily: mono ? "monospace" : void 0 } }, v || "\u2014"));
const custInsights = (name, cust) => {
  const all = (S.get(SK.INV, []) || []).filter((i) => String(i.billTo && i.billTo.name || "").trim().toLowerCase() === String(name).trim().toLowerCase());
  const bill = all.filter((i) => i.status !== "Draft" && i.status !== "Cancelled" && i.docType !== "CREDIT NOTE");
  const g = (i) => Math.abs(getGrand(i));
  const months = monthsBack(6);
  const byM = months.map((m) => ({ label: m.label, v: bill.filter((i) => String(i.date || "").startsWith(m.key)).reduce((s, i) => s + g(i), 0) }));
  const open = bill.filter((i) => i.status !== "Paid").map((i) => ({ inv: i, amt: Math.max(0, g(i) - invPaid(i)), due: i.dueDate || i.date })).filter((r) => r.amt > 0.01);
  const ages = ageBuckets(open);
  const overdueAmt = ages.slice(1).reduce((a, b) => a + b, 0);
  const outstanding = open.reduce((s, r) => s + r.amt, 0);
  const paid = bill.filter((i) => i.status === "Paid" && i.paidDate);
  const dtp = paid.length ? paid.reduce((s, i) => s + Math.max(0, daysBetween(i.date, i.paidDate)), 0) / paid.length : null;
  const withDue = paid.filter((i) => i.dueDate);
  const onTime = withDue.length ? withDue.filter((i) => i.paidDate <= i.dueDate).length / withDue.length * 100 : null;
  const lastPay = paid.map((i) => i.paidDate).sort().slice(-1)[0] || "";
  const largest = bill.reduce((m, i) => Math.max(m, g(i)), 0);
  const items = {};
  bill.forEach((i) => (i.items || []).forEach((r) => {
    if (r.desc) {
      const k = r.desc.trim();
      items[k] = (items[k] || 0) + (parseFloat(r.total) || (parseFloat(r.qty) || 0) * (parseFloat(r.rate) || 0));
    }
  }));
  const top = Object.entries(items).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const lifetime = bill.reduce((s, i) => s + g(i), 0);
  const first = bill.map((i) => i.date).sort()[0] || "";
  const score = bill.length === 0 ? "\u2014" : overdueAmt <= 0.01 && (onTime == null || onTime >= 80) ? "A" : overdueAmt <= 0.25 * Math.max(1, outstanding) || onTime != null && onTime >= 50 ? "B" : "C";
  const ev = [];
  all.forEach((i) => {
    ev.push({ date: i.date, time: i.time, t: `${i.docType === "CREDIT NOTE" ? "Credit note" : "Invoice"} ${i.invNo} ${i.status === "Draft" ? "drafted" : "created"}`, s: fmt(g(i)), c: "var(--primary)" });
    if (i.paidDate) ev.push({ date: i.paidDate, t: `Payment received for ${i.invNo}`, s: fmt(invPaid(i)), c: "var(--green)" });
    if (i.dueDate && i.status !== "Paid" && i.dueDate < today()) ev.push({ date: i.dueDate, t: `${i.invNo} became overdue`, s: fmt(Math.max(0, g(i) - invPaid(i))) + " unpaid", c: "var(--red)" });
  });
  ev.sort((a, b) => String(b.date).localeCompare(String(a.date)));
  return { all, bill, byM, open, ages, overdueAmt, outstanding, dtp, onTime, lastPay, largest, top, lifetime, first, score, events: ev.slice(0, 14) };
};
const ScoreBadge = ({ s }) => {
  const c = { A: "#17A673", B: "#E69A12", C: "#E4572E" }[s] || "var(--text3)";
  const t = { A: "Excellent payer", B: "Average payer", C: "Slow / at risk" }[s] || "No history";
  return /* @__PURE__ */ React.createElement("span", { title: "Customer health: based on overdue amount and on-time payment rate", style: { display: "inline-flex", alignItems: "center", gap: 6, padding: "3px 10px", borderRadius: 20, border: "1px solid " + c, color: c, fontWeight: 800, fontSize: 12 } }, /* @__PURE__ */ React.createElement("span", { style: { width: 18, height: 18, borderRadius: "50%", background: c, color: "#fff", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 11 } }, s), t);
};
const CustomerOverview = ({ cur, ins, onEdit, go }) => {
  const lim = parseFloat(cur.creditLimit) || 0;
  const used = lim ? Math.min(100, ins.outstanding / lim * 100) : 0;
  const adv = (() => {
    try {
      return getAdvanceRows().filter((r) => r.kind === "customer" && sameParty(r.party, cur.name)).reduce((s, r) => s + (r.amount || 0), 0);
    } catch (e) {
      return 0;
    }
  })();
  return /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "minmax(260px,330px) minmax(0,1fr)", gap: 16, alignItems: "start" }, className: "cust-ov-grid" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement(SecCard, { title: "Contact", right: /* @__PURE__ */ React.createElement("button", { className: "btn btn-sm btn-outline", onClick: onEdit }, "Edit") }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 12, alignItems: "center", marginBottom: 8 } }, /* @__PURE__ */ React.createElement("div", { style: { width: 44, height: 44, borderRadius: 12, background: "var(--primary-bg)", color: "var(--primary2)", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 18 } }, (cur.name || "?").trim()[0].toUpperCase()), /* @__PURE__ */ React.createElement("div", { style: { minWidth: 0 } }, /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 700 } }, cur.contact || cur.name), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "var(--text3)" } }, "Primary contact"))), /* @__PURE__ */ React.createElement(KV, { l: "Phone", v: cur.phone }), /* @__PURE__ */ React.createElement(KV, { l: "Email", v: cur.email }), /* @__PURE__ */ React.createElement(KV, { l: "GSTIN", v: cur.gstin, mono: true }), /* @__PURE__ */ React.createElement(KV, { l: "PAN", v: cur.pan, mono: true }), /* @__PURE__ */ React.createElement(KV, { l: "Customer since", v: ins.first ? fmtDate(ins.first) : "" }), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, marginTop: 8, flexWrap: "wrap" } }, cur.phone && /* @__PURE__ */ React.createElement("a", { className: "btn btn-sm btn-outline", href: "https://wa.me/" + (String(cur.phone).replace(/\D/g, "").length === 10 ? "91" : "") + String(cur.phone).replace(/\D/g, ""), target: "_blank", rel: "noreferrer" }, "WhatsApp"), cur.email && /* @__PURE__ */ React.createElement("a", { className: "btn btn-sm btn-outline", href: "mailto:" + cur.email }, "Email"), cur.phone && /* @__PURE__ */ React.createElement("a", { className: "btn btn-sm btn-outline", href: "tel:" + cur.phone }, "Call"))), /* @__PURE__ */ React.createElement(SecCard, { title: "Addresses" }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "var(--text3)", fontWeight: 700, letterSpacing: 0.5 } }, "BILLING"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, lineHeight: 1.5, marginBottom: 10 } }, [cur.address, cur.city, [cur.state, cur.pin].filter(Boolean).join(" ")].filter(Boolean).join(", ") || "\u2014"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "var(--text3)", fontWeight: 700, letterSpacing: 0.5 } }, "SHIPPING"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, lineHeight: 1.5 } }, cur.shipAddress || "Same as billing")), /* @__PURE__ */ React.createElement(SecCard, { title: "Terms & credit" }, /* @__PURE__ */ React.createElement(KV, { l: "Payment terms", v: cur.terms ? `Net ${cur.terms}` : "" }), /* @__PURE__ */ React.createElement(KV, { l: "Credit limit", v: lim ? fmt(lim) : "Not set" }), lim > 0 && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 6 } }, /* @__PURE__ */ React.createElement("div", { style: { height: 8, borderRadius: 6, background: "var(--card2)", overflow: "hidden" } }, /* @__PURE__ */ React.createElement("div", { style: { width: used + "%", height: "100%", background: used > 90 ? "var(--red)" : used > 70 ? "var(--gold)" : "var(--green)" } })), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11.5, color: "var(--text3)", marginTop: 4 } }, used.toFixed(0), "% used \xB7 ", fmt(Math.max(0, lim - ins.outstanding)), " available")), cur.notes && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "var(--text3)", fontWeight: 700, marginTop: 10 } }, "NOTES"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13 } }, cur.notes)))), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 12 } }, /* @__PURE__ */ React.createElement(ScoreBadge, { s: ins.score }), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12.5, color: "var(--text3)" } }, "Payment due period: ", /* @__PURE__ */ React.createElement("b", { style: { color: "var(--text)" } }, cur.terms ? `Net ${cur.terms}` : "Due on receipt"))), /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 10, marginBottom: 14 } }, /* @__PURE__ */ React.createElement(StatTile, { l: "Outstanding", v: fmt(ins.outstanding), s: `${ins.open.length} open invoice(s)`, c: ins.outstanding > 0.01 ? "var(--red)" : "var(--green)" }), /* @__PURE__ */ React.createElement(StatTile, { l: "Overdue", v: fmt(ins.overdueAmt), s: ins.overdueAmt > 0 ? "needs follow-up" : "all current", c: ins.overdueAmt > 0.01 ? "var(--red)" : void 0 }), /* @__PURE__ */ React.createElement(StatTile, { l: "Unused credits", v: fmt(adv), s: "advances / credit notes" }), /* @__PURE__ */ React.createElement(StatTile, { l: "Lifetime billed", v: fmt(ins.lifetime), s: `${ins.bill.length} documents` }), /* @__PURE__ */ React.createElement(StatTile, { l: "Avg days to pay", v: ins.dtp == null ? "\u2014" : ins.dtp.toFixed(0) + " days", s: "invoice date \u2192 payment" }), /* @__PURE__ */ React.createElement(StatTile, { l: "On-time payments", v: ins.onTime == null ? "\u2014" : ins.onTime.toFixed(0) + "%", s: "paid by due date" }), /* @__PURE__ */ React.createElement(StatTile, { l: "Last payment", v: ins.lastPay ? fmtDate(ins.lastPay) : "\u2014" }), /* @__PURE__ */ React.createElement(StatTile, { l: "Largest invoice", v: fmt(ins.largest) })), /* @__PURE__ */ React.createElement(SecCard, { title: "Receivables" }, /* @__PURE__ */ React.createElement(Wrap, { min: 420 }, /* @__PURE__ */ React.createElement(HeadRow, null, /* @__PURE__ */ React.createElement("th", { style: th }, "Currency"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Outstanding receivables"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Unused credits")), /* @__PURE__ */ React.createElement("tbody", null, /* @__PURE__ */ React.createElement("tr", null, /* @__PURE__ */ React.createElement("td", { style: td }, "INR \u2013 Indian Rupee"), /* @__PURE__ */ React.createElement("td", { style: { ...tdR, fontWeight: 700, color: "var(--primary2)" } }, fmt(ins.outstanding)), /* @__PURE__ */ React.createElement("td", { style: tdR }, fmt(adv)))))), /* @__PURE__ */ React.createElement(SecCard, { title: "Income", right: /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11.5, color: "var(--text3)" } }, "Last 6 months \xB7 Total ", fmt(ins.byM.reduce((s, x) => s + x.v, 0))) }, /* @__PURE__ */ React.createElement(MiniBars, { data: ins.byM })), /* @__PURE__ */ React.createElement(SecCard, { title: "Receivables ageing", right: /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11.5, color: "var(--text3)" } }, "by due date") }, /* @__PURE__ */ React.createElement(AgeBars, { vals: ins.ages })), /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))", gap: 14 } }, /* @__PURE__ */ React.createElement(SecCard, { title: "Top items bought" }, ins.top.length === 0 ? /* @__PURE__ */ React.createElement(Empty, { text: "No items yet." }) : ins.top.map(([n, v], i) => /* @__PURE__ */ React.createElement("div", { key: n, style: { marginBottom: 8 } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", fontSize: 12.5 } }, /* @__PURE__ */ React.createElement("span", { style: { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", marginRight: 8 } }, n), /* @__PURE__ */ React.createElement("b", null, fmt(v))), /* @__PURE__ */ React.createElement("div", { style: { height: 5, borderRadius: 3, background: "var(--card2)" } }, /* @__PURE__ */ React.createElement("div", { style: { width: v / ins.top[0][1] * 100 + "%", height: "100%", borderRadius: 3, background: "#4F6FE8" } }))))), /* @__PURE__ */ React.createElement(SecCard, { title: "Open invoices" }, ins.open.length === 0 ? /* @__PURE__ */ React.createElement(Empty, { text: "Nothing outstanding \u{1F389}" }) : ins.open.slice(0, 6).map((r) => /* @__PURE__ */ React.createElement("div", { key: r.inv.invNo, style: { display: "flex", justifyContent: "space-between", fontSize: 12.5, padding: "4px 0", borderBottom: "1px solid var(--border)" } }, /* @__PURE__ */ React.createElement("span", null, r.inv.invNo, /* @__PURE__ */ React.createElement("span", { style: { color: r.due < today() ? "var(--red)" : "var(--text3)", marginLeft: 6, fontSize: 11 } }, r.due < today() ? daysBetween(r.due, today()) + "d overdue" : "due " + fmtDate(r.due))), /* @__PURE__ */ React.createElement("b", null, fmt(r.amt)))))), /* @__PURE__ */ React.createElement(SecCard, { title: "Activity timeline" }, /* @__PURE__ */ React.createElement(Timeline, { events: ins.events }))));
};
const VND_KEY = "ip_vendor_master", VND_CM = "ip_vendor_comments";
const VND_BLANK = { name: "", contact: "", gstin: "", pan: "", phone: "", email: "", address: "", city: "", state: "", pin: "", terms: "", bankName: "", accountNo: "", ifsc: "", upi: "", tdsSection: "", msme: "", notes: "" };
const VndEditModal = ({ init, onSave, onClose }) => {
  const [f, setF] = useState({ ...VND_BLANK, ...init });
  const u = (k) => (v) => setF((p) => ({ ...p, [k]: v }));
  return /* @__PURE__ */ React.createElement("div", { className: "overlay", onClick: (e) => e.target === e.currentTarget && onClose() }, /* @__PURE__ */ React.createElement("div", { className: "modal", style: { maxWidth: 760, width: "100%" } }, /* @__PURE__ */ React.createElement("div", { className: "modal-hdr" }, /* @__PURE__ */ React.createElement("span", { className: "modal-title" }, init && init.name ? "Edit vendor" : "New vendor"), /* @__PURE__ */ React.createElement("button", { className: "close-btn", onClick: onClose }, /* @__PURE__ */ React.createElement(Ic, { n: "x" }))), /* @__PURE__ */ React.createElement("div", { className: "modal-body" }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 12, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement(CustTextField, { label: "Vendor name *", value: f.name, onChange: u("name"), span: "2 1 300px" }), /* @__PURE__ */ React.createElement(CustTextField, { label: "Contact person", value: f.contact, onChange: u("contact") }), /* @__PURE__ */ React.createElement(CustTextField, { label: "GSTIN", value: f.gstin, onChange: (v) => u("gstin")(v.toUpperCase()) }), /* @__PURE__ */ React.createElement(CustTextField, { label: "PAN", value: f.pan, onChange: (v) => u("pan")(v.toUpperCase()) }), /* @__PURE__ */ React.createElement(CustTextField, { label: "Phone", value: f.phone, onChange: u("phone") }), /* @__PURE__ */ React.createElement(CustTextField, { label: "Email", value: f.email, onChange: u("email") }), /* @__PURE__ */ React.createElement(CustTextField, { label: "Address", value: f.address, onChange: u("address"), span: "1 1 100%" }), /* @__PURE__ */ React.createElement(CustTextField, { label: "City", value: f.city, onChange: u("city") }), /* @__PURE__ */ React.createElement(CustTextField, { label: "State", value: f.state, onChange: u("state") }), /* @__PURE__ */ React.createElement(CustTextField, { label: "PIN", value: f.pin, onChange: u("pin") }), /* @__PURE__ */ React.createElement(CustTextField, { label: "Payment terms (days)", value: f.terms, onChange: u("terms"), type: "number" }), /* @__PURE__ */ React.createElement(CustTextField, { label: "Default TDS section", value: f.tdsSection, onChange: u("tdsSection"), ph: "194C, 194J\u2026" }), /* @__PURE__ */ React.createElement(CustTextField, { label: "MSME / Udyam no.", value: f.msme, onChange: u("msme") }), /* @__PURE__ */ React.createElement(CustTextField, { label: "Bank name", value: f.bankName, onChange: u("bankName") }), /* @__PURE__ */ React.createElement(CustTextField, { label: "Account number", value: f.accountNo, onChange: u("accountNo") }), /* @__PURE__ */ React.createElement(CustTextField, { label: "IFSC", value: f.ifsc, onChange: (v) => u("ifsc")(v.toUpperCase()) }), /* @__PURE__ */ React.createElement(CustTextField, { label: "UPI ID", value: f.upi, onChange: u("upi") }), /* @__PURE__ */ React.createElement(CustTextField, { label: "Notes", value: f.notes, onChange: u("notes"), span: "1 1 100%" })), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 8 } }, /* @__PURE__ */ React.createElement("button", { className: "btn btn-outline", onClick: onClose }, "Cancel"), /* @__PURE__ */ React.createElement("button", { className: "btn btn-primary", onClick: () => {
    if (!f.name.trim()) {
      toast.error("Vendor name required");
      return;
    }
    onSave(f);
  } }, "Save vendor")))));
};
const vendBills = (name) => (S.get(SK.EXP, []) || []).filter((e) => String(e.vendor || "").trim().toLowerCase() === String(name).trim().toLowerCase());
const vendInsights = (name) => {
  const bills = vendBills(name);
  const months = monthsBack(6);
  const byM = months.map((m) => ({ label: m.label, v: bills.filter((e) => String(e.billDate || e.date || "").startsWith(m.key)).reduce((s, e) => s + expTotal(e), 0) }));
  const open = bills.map((e) => ({ e, amt: expDue(e), due: expDueDate(e) })).filter((r) => r.amt > 0.01);
  const ages = ageBuckets(open);
  const outstanding = open.reduce((s, r) => s + r.amt, 0);
  const overdue = ages.slice(1).reduce((a, b) => a + b, 0);
  const paid = bills.filter((e) => expDue(e) <= 0.01 && e.paidDate);
  const dtp = paid.length ? paid.reduce((s, e) => s + Math.max(0, daysBetween(e.billDate || e.date, e.paidDate)), 0) / paid.length : null;
  const cat = {};
  bills.forEach((e) => {
    const k = e.category || "Uncategorised";
    cat[k] = (cat[k] || 0) + expTotal(e);
  });
  const top = Object.entries(cat).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const tds = bills.reduce((s, e) => s + expTdsAmt(e), 0);
  const billed = bills.reduce((s, e) => s + expTotal(e), 0);
  const lastPay = paid.map((e) => e.paidDate).sort().slice(-1)[0] || "";
  const largest = bills.reduce((m, e) => Math.max(m, expTotal(e)), 0);
  const gst = bills.reduce((s, e) => s + (e.items || []).reduce((a, r) => a + (parseFloat(r.gstAmt) || 0), 0), 0);
  const ev = [];
  bills.forEach((e) => {
    ev.push({ date: e.billDate || e.date, t: `Bill ${e.billNo || ""} recorded`, s: fmt(expTotal(e)), c: "var(--primary)" });
    if (e.paidDate && expPaid(e) > 0) ev.push({ date: e.paidDate, t: `Payment made${e.billNo ? " for " + e.billNo : ""}`, s: fmt(expPaid(e)), c: "var(--green)" });
    if (expDue(e) > 0.01 && expDueDate(e) < today()) ev.push({ date: expDueDate(e), t: `Bill ${e.billNo || ""} overdue`, s: fmt(expDue(e)) + " unpaid", c: "var(--red)" });
  });
  ev.sort((a, b) => String(b.date).localeCompare(String(a.date)));
  return { bills, byM, open, ages, outstanding, overdue, dtp, top, tds, billed, lastPay, largest, gst, events: ev.slice(0, 14) };
};
const VendorsMasterPage = ({ user, go }) => {
  const [tick, setTick] = useState(0);
  const [q, setQ] = useState("");
  const [sel, setSel] = useState("");
  const [tab, setTab] = useState("overview");
  const [filt, setFilt] = useState("all");
  const [edit, setEdit] = useState(null);
  const [from, setFrom] = useState(fyStartOf(getFY()));
  const [to, setTo] = useState(today());
  const [cm, setCm] = useState("");
  const [menu, setMenu] = useState("");
  const master = S.get(VND_KEY, {}) || {};
  const allCm = S.get(VND_CM, {}) || {};
  const rows = useMemo(() => {
    const m = {};
    getVendorList().forEach((v) => {
      m[v.name] = v;
    });
    Object.keys(master).forEach((n) => {
      if (!m[n]) m[n] = { name: n, gstin: master[n].gstin || "", bills: 0, billed: 0, due: 0, overdue: 0 };
    });
    return Object.values(m).map((v) => ({ ...master[v.name] || {}, ...v, gstin: master[v.name] && master[v.name].gstin || v.gstin })).sort((a, b) => b.due - a.due || a.name.localeCompare(b.name));
  }, [tick, (S.get(SK.EXP, []) || []).length]);
  const list = rows.filter((v) => (!q || (v.name + " " + (v.gstin || "") + " " + (v.city || "") + " " + (v.phone || "")).toLowerCase().includes(q.toLowerCase())) && (filt === "all" || (filt === "due" ? v.due > 0.01 : v.due <= 0.01)));
  const cur = rows.find((v) => v.name === sel);
  const ins = cur ? vendInsights(cur.name) : null;
  const comments = cur ? allCm[cur.name] || [] : [];
  const save = (f) => {
    const m = { ...master };
    if (edit && edit.name && edit.name !== f.name) delete m[edit.name];
    m[f.name] = f;
    S.set(VND_KEY, m);
    logAudit("VENDOR_SAVED", f.name, user);
    setEdit(null);
    setSel(f.name);
    setTick((t) => t + 1);
    toast.success("Vendor saved");
  };
  const addCm = () => {
    if (!cm.trim()) return;
    S.set(VND_CM, { ...allCm, [cur.name]: [{ t: cm.trim(), by: user && user.email || "", at: (/* @__PURE__ */ new Date()).toISOString() }, ...comments] });
    setCm("");
    setTick((t) => t + 1);
  };
  const st = cur && tab === "statement" ? buildStatement("vendor", cur.name, from, to) : null;
  const totalDue = rows.reduce((s, v) => s + v.due, 0);
  const exportList = (fm) => exportTableAs(fm, "Vendors", "Vendors", ["Vendor", "Contact person", "GSTIN", "PAN", "Phone", "Email", "Address", "City", "State", "PIN", "Payment terms (days)", "Default TDS", "MSME no.", "Bank", "Account no.", "IFSC", "UPI", "Bills", "Total billed", "TDS deducted", "Outstanding payable", "Overdue", "Avg days to pay", "Last payment", "Notes"], list.map((v) => {
    const x = vendInsights(v.name);
    return [v.name, v.contact || "", v.gstin || "", v.pan || "", v.phone || "", v.email || "", v.address || "", v.city || "", v.state || "", v.pin || "", v.terms || "", v.tdsSection || "", v.msme || "", v.bankName || "", v.accountNo || "", v.ifsc || "", v.upi || "", v.bills, fmtN(x.billed), fmtN(x.tds), fmtN(v.due), fmtN(v.overdue), x.dtp == null ? "" : x.dtp.toFixed(0), x.lastPay ? fmtDate(x.lastPay) : "", v.notes || ""];
  }));
  const billRows = (b) => [fmtDate(b.billDate || b.date), b.billNo || "", b.category || "", b.vendorGstin || "", b.gstType === "INTER" ? "Inter-state" : "Intra-state", fmtN(expTotal(b) - (b.items || []).reduce((a, r) => a + (parseFloat(r.gstAmt) || 0), 0)), fmtN((b.items || []).reduce((a, r) => a + (parseFloat(r.gstAmt) || 0), 0)), fmtN(expTotal(b)), b.tdsSection || "", fmtN(expTdsAmt(b)), fmtN(expNetPayable(b)), fmtN(expPaid(b)), fmtN(expDue(b)), fmtDate(expDueDate(b)), b.payStatus || "", b.payMode || "", b.paidDate ? fmtDate(b.paidDate) : "", b.notes || ""];
  const BILL_H = ["Bill date", "Bill no.", "Category", "Vendor GSTIN", "Supply type", "Taxable", "GST", "Bill total", "TDS section", "TDS", "Net payable", "Paid", "Balance due", "Due date", "Status", "Pay mode", "Paid on", "Notes"];
  const exportBills = (fm) => exportTableAs(fm, "Bills_" + cur.name.replace(/\W+/g, "_"), "Bills \u2014 " + cur.name, BILL_H, ins.bills.map(billRows));
  const exportStmt = (fm) => exportTableAs(fm, "VendorStatement_" + cur.name.replace(/\W+/g, "_"), "Vendor statement \u2014 " + cur.name, ["Date", "Transaction", "Reference", "Payments (Dr)", "Bills (Cr)", "Balance"], [["", "Opening balance", "", "", "", fmtN(st.opening)], ...st.rows.map((r) => [fmtDate(r.date), r.type, r.ref, fmtN(r.dr), fmtN(r.cr), fmtN(r.bal)])]);
  const TABS = [["overview", "Overview"], ["comments", "Comments"], ["bills", "Bills & payments"], ["statement", "Statement"]];
  return /* @__PURE__ */ React.createElement("div", { style: { display: "flex", height: "calc(100vh - 64px)", minHeight: 420, overflow: "hidden" } }, /* @__PURE__ */ React.createElement("div", { style: { width: 310, flex: "0 0 310px", borderRight: "1px solid var(--border)", display: "flex", flexDirection: "column", minHeight: 0 } }, /* @__PURE__ */ React.createElement("div", { style: { padding: "12px 12px 8px", display: "flex", gap: 6 } }, /* @__PURE__ */ React.createElement("select", { className: "field-input", style: { flex: 1, height: 34 }, value: filt, onChange: (e) => setFilt(e.target.value) }, /* @__PURE__ */ React.createElement("option", { value: "all" }, "All vendors"), /* @__PURE__ */ React.createElement("option", { value: "due" }, "With balance payable"), /* @__PURE__ */ React.createElement("option", { value: "clear" }, "Settled")), /* @__PURE__ */ React.createElement("button", { className: "btn btn-primary btn-sm", onClick: () => setEdit({}) }, "+ New")), /* @__PURE__ */ React.createElement("div", { style: { padding: "0 12px 8px" } }, /* @__PURE__ */ React.createElement("input", { className: "field-input", placeholder: "Search name, GSTIN, city\u2026", value: q, onChange: (e) => setQ(e.target.value) })), /* @__PURE__ */ React.createElement("div", { style: { padding: "0 14px 6px", fontSize: 11, color: "var(--text3)" } }, list.length, " vendors \xB7 payable ", fmt(totalDue)), /* @__PURE__ */ React.createElement("div", { style: { flex: 1, overflowY: "auto", minHeight: 0 } }, list.length === 0 && /* @__PURE__ */ React.createElement("div", { style: { padding: 24, color: "var(--text3)", textAlign: "center" } }, "No vendors yet \u2014 add one or record a purchase bill."), list.map((v) => /* @__PURE__ */ React.createElement("div", { key: v.name, onClick: () => {
    setSel(v.name);
    setTab("overview");
  }, style: { padding: "10px 14px", cursor: "pointer", borderBottom: "1px solid var(--border)", background: v.name === sel ? "var(--primary-bg)" : "transparent", borderLeft: v.name === sel ? "3px solid var(--primary)" : "3px solid transparent" } }, /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 700, fontSize: 13, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } }, v.name), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: v.due > 0.01 ? "var(--red)" : "var(--text3)" } }, v.due > 0.01 ? "Payable " : "Balance ", fmt(v.due), v.overdue > 0.01 && /* @__PURE__ */ React.createElement("span", { style: { color: "var(--gold)", marginLeft: 6 } }, "\xB7 overdue ", fmt(v.overdue)))))), /* @__PURE__ */ React.createElement("div", { style: { padding: 8, borderTop: "1px solid var(--border)" } }, /* @__PURE__ */ React.createElement(ExportMenu, { onExport: exportList, label: "Export" }))), /* @__PURE__ */ React.createElement("div", { style: { flex: 1, minWidth: 0, overflowY: "auto", padding: "14px 20px" } }, !cur ? /* @__PURE__ */ React.createElement(Empty, { text: "Select a vendor on the left to open the vendor card." }) : /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 10 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 20, fontWeight: 800, flex: 1, minWidth: 180 } }, cur.name), /* @__PURE__ */ React.createElement("button", { className: "btn btn-outline", onClick: () => setEdit(master[cur.name] || { name: cur.name, gstin: cur.gstin }) }, "Edit"), /* @__PURE__ */ React.createElement("div", { style: { position: "relative" } }, /* @__PURE__ */ React.createElement("button", { className: "btn btn-primary", onClick: () => setMenu(menu === "t" ? "" : "t") }, "New Transaction \u25BE"), menu === "t" && /* @__PURE__ */ React.createElement("div", { className: "card", style: { position: "absolute", right: 0, top: "105%", zIndex: 30, minWidth: 190, padding: 4 } }, [["Bill / Expense", "expenses"], ["Payment made", "paymade"], ["Vendor credit", "vendorcredits"], ["Purchase order", "pohistory"]].map(([l, p]) => /* @__PURE__ */ React.createElement("div", { key: l, onClick: () => {
    setMenu("");
    go(p);
  }, style: { padding: "8px 12px", cursor: "pointer", fontSize: 13 } }, l))))), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 4, borderBottom: "1px solid var(--border)", marginBottom: 14, flexWrap: "wrap" } }, TABS.map(([k, l]) => /* @__PURE__ */ React.createElement("div", { key: k, onClick: () => setTab(k), style: { padding: "8px 14px", cursor: "pointer", fontWeight: tab === k ? 800 : 500, borderBottom: tab === k ? "3px solid var(--primary)" : "3px solid transparent", color: tab === k ? "var(--primary2)" : "var(--text2)" } }, l))), tab === "overview" && /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "minmax(260px,330px) minmax(0,1fr)", gap: 16, alignItems: "start" }, className: "cust-ov-grid" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement(SecCard, { title: "Contact", right: /* @__PURE__ */ React.createElement("button", { className: "btn btn-sm btn-outline", onClick: () => setEdit(master[cur.name] || { name: cur.name, gstin: cur.gstin }) }, "Edit") }, /* @__PURE__ */ React.createElement(KV, { l: "Contact", v: cur.contact }), /* @__PURE__ */ React.createElement(KV, { l: "Phone", v: cur.phone }), /* @__PURE__ */ React.createElement(KV, { l: "Email", v: cur.email }), /* @__PURE__ */ React.createElement(KV, { l: "GSTIN", v: cur.gstin, mono: true }), /* @__PURE__ */ React.createElement(KV, { l: "PAN", v: cur.pan, mono: true }), /* @__PURE__ */ React.createElement(KV, { l: "MSME / Udyam", v: cur.msme }), /* @__PURE__ */ React.createElement(KV, { l: "Address", v: [cur.address, cur.city, cur.state, cur.pin].filter(Boolean).join(", ") })), /* @__PURE__ */ React.createElement(SecCard, { title: "Bank details for payment" }, /* @__PURE__ */ React.createElement(KV, { l: "Bank", v: cur.bankName }), /* @__PURE__ */ React.createElement(KV, { l: "Account no.", v: cur.accountNo, mono: true }), /* @__PURE__ */ React.createElement(KV, { l: "IFSC", v: cur.ifsc, mono: true }), /* @__PURE__ */ React.createElement(KV, { l: "UPI ID", v: cur.upi, mono: true }), /* @__PURE__ */ React.createElement(KV, { l: "Payment terms", v: cur.terms ? `Net ${cur.terms}` : "" }), /* @__PURE__ */ React.createElement(KV, { l: "Default TDS", v: cur.tdsSection }))), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 10, marginBottom: 14 } }, /* @__PURE__ */ React.createElement(StatTile, { l: "Payable", v: fmt(ins.outstanding), s: `${ins.open.length} open bill(s)`, c: ins.outstanding > 0.01 ? "var(--red)" : "var(--green)" }), /* @__PURE__ */ React.createElement(StatTile, { l: "Overdue", v: fmt(ins.overdue), c: ins.overdue > 0.01 ? "var(--red)" : void 0 }), /* @__PURE__ */ React.createElement(StatTile, { l: "Total billed", v: fmt(ins.billed), s: `${ins.bills.length} bills` }), /* @__PURE__ */ React.createElement(StatTile, { l: "TDS deducted", v: fmt(ins.tds), s: "on bills" }), /* @__PURE__ */ React.createElement(StatTile, { l: "Input GST", v: fmt(ins.gst), s: "claimable" }), /* @__PURE__ */ React.createElement(StatTile, { l: "Avg days to pay", v: ins.dtp == null ? "\u2014" : ins.dtp.toFixed(0) + " days", s: "bill date \u2192 payment" }), /* @__PURE__ */ React.createElement(StatTile, { l: "Last payment", v: ins.lastPay ? fmtDate(ins.lastPay) : "\u2014" }), /* @__PURE__ */ React.createElement(StatTile, { l: "Largest bill", v: fmt(ins.largest) })), /* @__PURE__ */ React.createElement(SecCard, { title: "Spend", right: /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11.5, color: "var(--text3)" } }, "Last 6 months \xB7 ", fmt(ins.byM.reduce((s, x) => s + x.v, 0))) }, /* @__PURE__ */ React.createElement(MiniBars, { data: ins.byM, colors: ["#E4572E"] })), /* @__PURE__ */ React.createElement(SecCard, { title: "Payables ageing", right: /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11.5, color: "var(--text3)" } }, "by due date") }, /* @__PURE__ */ React.createElement(AgeBars, { vals: ins.ages })), /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))", gap: 14 } }, /* @__PURE__ */ React.createElement(SecCard, { title: "Spend by category" }, ins.top.length === 0 ? /* @__PURE__ */ React.createElement(Empty, { text: "No bills yet." }) : ins.top.map(([n, v]) => /* @__PURE__ */ React.createElement("div", { key: n, style: { marginBottom: 8 } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", fontSize: 12.5 } }, /* @__PURE__ */ React.createElement("span", null, n), /* @__PURE__ */ React.createElement("b", null, fmt(v))), /* @__PURE__ */ React.createElement("div", { style: { height: 5, borderRadius: 3, background: "var(--card2)" } }, /* @__PURE__ */ React.createElement("div", { style: { width: v / ins.top[0][1] * 100 + "%", height: "100%", borderRadius: 3, background: "#E4572E" } }))))), /* @__PURE__ */ React.createElement(SecCard, { title: "Bills to pay" }, ins.open.length === 0 ? /* @__PURE__ */ React.createElement(Empty, { text: "Nothing payable." }) : ins.open.slice(0, 6).map((r) => /* @__PURE__ */ React.createElement("div", { key: r.e.id, style: { display: "flex", justifyContent: "space-between", fontSize: 12.5, padding: "4px 0", borderBottom: "1px solid var(--border)" } }, /* @__PURE__ */ React.createElement("span", null, r.e.billNo || "(no no.)", /* @__PURE__ */ React.createElement("span", { style: { color: r.due < today() ? "var(--red)" : "var(--text3)", marginLeft: 6, fontSize: 11 } }, r.due < today() ? daysBetween(r.due, today()) + "d overdue" : "due " + fmtDate(r.due))), /* @__PURE__ */ React.createElement("b", null, fmt(r.amt)))))), /* @__PURE__ */ React.createElement(SecCard, { title: "Activity timeline" }, /* @__PURE__ */ React.createElement(Timeline, { events: ins.events })))), tab === "comments" && /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, marginBottom: 12 } }, /* @__PURE__ */ React.createElement("input", { className: "field-input", style: { flex: 1 }, placeholder: "Add a comment\u2026", value: cm, onChange: (e) => setCm(e.target.value), onKeyDown: (e) => e.key === "Enter" && addCm() }), /* @__PURE__ */ React.createElement("button", { className: "btn btn-primary", onClick: addCm }, "Add")), comments.length === 0 ? /* @__PURE__ */ React.createElement(Empty, { text: "No comments yet." }) : comments.map((c, i) => /* @__PURE__ */ React.createElement("div", { key: i, className: "card", style: { padding: "10px 14px", marginBottom: 8 } }, /* @__PURE__ */ React.createElement("div", null, c.t), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "var(--text3)", marginTop: 3 } }, c.by, " \xB7 ", new Date(c.at).toLocaleString("en-IN"))))), tab === "bills" && /* @__PURE__ */ React.createElement(React.Fragment, null, ins.bills.length > 0 && /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "flex-end", marginBottom: 8 } }, /* @__PURE__ */ React.createElement(ExportMenu, { onExport: exportBills })), ins.bills.length === 0 ? /* @__PURE__ */ React.createElement(Empty, { text: "No bills for this vendor." }) : /* @__PURE__ */ React.createElement(Wrap, { min: 1100 }, /* @__PURE__ */ React.createElement(HeadRow, null, ["Date", "Bill no.", "Category", "Due date", "Status", "Total", "TDS", "Net payable", "Paid", "Balance"].map((h, i) => /* @__PURE__ */ React.createElement("th", { key: h, style: i >= 5 ? thR : th }, h))), /* @__PURE__ */ React.createElement("tbody", null, [...ins.bills].sort((a, b) => String(b.billDate || b.date).localeCompare(String(a.billDate || a.date))).map((b) => /* @__PURE__ */ React.createElement("tr", { key: b.id, style: { borderBottom: "1px solid var(--border)" } }, /* @__PURE__ */ React.createElement("td", { style: td }, fmtDate(b.billDate || b.date)), /* @__PURE__ */ React.createElement("td", { style: td }, b.billNo), /* @__PURE__ */ React.createElement("td", { style: td }, b.category), /* @__PURE__ */ React.createElement("td", { style: td }, fmtDate(expDueDate(b))), /* @__PURE__ */ React.createElement("td", { style: td }, expDue(b) <= 0.01 ? "Paid" : b.payStatus || "Pending"), /* @__PURE__ */ React.createElement("td", { style: tdR }, fmt(expTotal(b))), /* @__PURE__ */ React.createElement("td", { style: tdR }, fmt(expTdsAmt(b))), /* @__PURE__ */ React.createElement("td", { style: tdR }, fmt(expNetPayable(b))), /* @__PURE__ */ React.createElement("td", { style: tdR }, fmt(expPaid(b))), /* @__PURE__ */ React.createElement("td", { style: { ...tdR, fontWeight: 700, color: expDue(b) > 0.01 ? "var(--red)" : void 0 } }, fmt(expDue(b)))))))), tab === "statement" && st && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 10, alignItems: "flex-end", flexWrap: "wrap", marginBottom: 10 } }, /* @__PURE__ */ React.createElement("div", { className: "field", style: { marginBottom: 0 } }, /* @__PURE__ */ React.createElement("label", { className: "field-label" }, "From"), /* @__PURE__ */ React.createElement("input", { type: "date", className: "field-input", value: from, onChange: (e) => setFrom(e.target.value) })), /* @__PURE__ */ React.createElement("div", { className: "field", style: { marginBottom: 0 } }, /* @__PURE__ */ React.createElement("label", { className: "field-label" }, "To"), /* @__PURE__ */ React.createElement("input", { type: "date", className: "field-input", value: to, onChange: (e) => setTo(e.target.value) })), /* @__PURE__ */ React.createElement("div", { style: { flex: 1 } }), /* @__PURE__ */ React.createElement(ExportMenu, { onExport: exportStmt }), /* @__PURE__ */ React.createElement("button", { className: "btn btn-primary", onClick: () => {
    try {
      sessionStorage.setItem("ab_stmt", JSON.stringify({ type: "vendor", party: cur.name }));
    } catch (e) {
    }
    go("statements");
  } }, "Print / PDF")), /* @__PURE__ */ React.createElement(KpiStrip, { items: [{ label: "Opening", value: fmt(st.opening) }, { label: "Billed", value: fmt(st.credits) }, { label: "Paid", value: fmt(st.debits), color: "var(--green)" }, { label: "Balance payable", value: fmt(st.closing), color: "var(--red)" }] }), /* @__PURE__ */ React.createElement(Wrap, { min: 680 }, /* @__PURE__ */ React.createElement(HeadRow, null, /* @__PURE__ */ React.createElement("th", { style: th }, "Date"), /* @__PURE__ */ React.createElement("th", { style: th }, "Transaction"), /* @__PURE__ */ React.createElement("th", { style: th }, "Details"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Payments"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Bills"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Balance")), /* @__PURE__ */ React.createElement("tbody", null, /* @__PURE__ */ React.createElement("tr", { style: { background: "var(--card2)" } }, /* @__PURE__ */ React.createElement("td", { style: td }, fmtDate(from)), /* @__PURE__ */ React.createElement("td", { style: td, colSpan: 4 }, /* @__PURE__ */ React.createElement("i", null, "*** Opening balance ***")), /* @__PURE__ */ React.createElement("td", { style: tdR }, fmt(st.opening))), st.rows.map((r, i) => /* @__PURE__ */ React.createElement("tr", { key: i, style: { borderBottom: "1px solid var(--border)" } }, /* @__PURE__ */ React.createElement("td", { style: td }, fmtDate(r.date)), /* @__PURE__ */ React.createElement("td", { style: td }, r.type), /* @__PURE__ */ React.createElement("td", { style: td }, r.ref), /* @__PURE__ */ React.createElement("td", { style: tdR }, r.dr ? fmt(r.dr) : ""), /* @__PURE__ */ React.createElement("td", { style: tdR }, r.cr ? fmt(r.cr) : ""), /* @__PURE__ */ React.createElement("td", { style: tdR }, fmt(r.bal))))))))), edit && /* @__PURE__ */ React.createElement(VndEditModal, { init: edit, onSave: save, onClose: () => setEdit(null) }));
};
const BankCardPage = ({ user, go }) => {
  const accts = getBankAccounts();
  const [sel, setSel] = useState(accts[0].id);
  const [tab, setTab] = useState("dash");
  const [from, setFrom] = useState(fyStartOf(getFY()));
  const [to, setTo] = useState(today());
  const [sidx, setSidx] = useState(null);
  const [f, setF] = useState("all");
  const [q, setQ] = useState("");
  const acct = accts.find((a) => a.id === sel) || accts[0];
  const key = bankLedgerKey(acct.id);
  const bal = (id) => {
    try {
      return (getTrialBalance(today()).find((r) => r.account === bankLedgerKey(id)) || { balance: 0 }).balance;
    } catch (e) {
      return 0;
    }
  };
  const lines = useMemo(() => {
    let run = 0;
    return getAllLedgerLines().filter((l) => l.account === key).sort((a, b) => String(a.date).localeCompare(String(b.date))).map((l) => {
      run = r2(run + l.debit - l.credit);
      return { ...l, run };
    });
  }, [sel, _ver]);
  const inRange = lines.filter((l) => l.date >= from && l.date <= to && (!q || JSON.stringify(l).toLowerCase().includes(q.toLowerCase())) && (f === "all" || (f === "in" ? l.debit > 0 : l.credit > 0)));
  const stmt = (S.get(SK.BANK, []) || []).filter((t) => (t.acctId || "PRIMARY") === acct.id);
  const un = stmt.filter((t) => !t.matched);
  const book = bal(acct.id);
  const mIn = lines.filter((l) => l.date >= from && l.date <= to).reduce((s, l) => s + l.debit, 0), mOut = lines.filter((l) => l.date >= from && l.date <= to).reduce((s, l) => s + l.credit, 0);
  const t90 = new Date(Date.now() - 90 * 864e5).toISOString().slice(0, 10);
  const out90 = lines.filter((l) => l.date >= t90).reduce((s, l) => s + l.credit, 0);
  const daily = out90 / 90;
  const cover = daily > 0 ? book / daily : null;
  const months = monthsBack(6).map((m) => ({ label: m.label, v: lines.filter((l) => String(l.date).startsWith(m.key)).reduce((s, l) => s + l.debit, 0), v2: lines.filter((l) => String(l.date).startsWith(m.key)).reduce((s, l) => s + l.credit, 0) }));
  const payees = {};
  lines.filter((l) => l.credit > 0 && l.date >= from && l.date <= to).forEach((l) => {
    const k = (l.narration || l.category || "Other").slice(0, 40);
    payees[k] = (payees[k] || 0) + l.credit;
  });
  const topOut = Object.entries(payees).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const COLS = ["Date", "Voucher no.", "Reference no.", "Doc no.", "Type", "Category", "Particulars", "Deposits", "Withdrawals", "Running balance"];
  const rowOf = (l) => [fmtDate(l.date), l.voucherNo || "", l.txnRefNo || "", l.docNo || "", l.docType || l.srcType || "", l.category || "", l.narration || "", l.debit ? fmtN(l.debit) : "", l.credit ? fmtN(l.credit) : "", fmtN(l.run)];
  const exportTxns = (fm) => exportTableAs(fm, "BankBook_" + acct.name.replace(/\W+/g, "_"), "Bank book \u2014 " + acct.name, COLS, [["", "", "", "", "", "", "Opening / brought forward", "", "", fmtN((lines.filter((l) => l.date < from).slice(-1)[0] || { run: 0 }).run)], ...inRange.map(rowOf)]);
  const exportStmt = (fm) => exportTableAs(fm, "BankStatementLines_" + acct.name.replace(/\W+/g, "_"), "Statement lines \u2014 " + acct.name, ["Date", "Reference no.", "Description", "Type", "Deposit", "Withdrawal", "Status", "Matched to", "Account"], stmt.map((t) => [fmtDate(t.date), t.refNo || "", t.desc || "", t.type === "credit" ? "Deposit" : "Withdrawal", t.type === "credit" ? fmtN(t.amount) : "", t.type !== "credit" ? fmtN(t.amount) : "", t.matched ? "Matched" : "Uncategorised", Array.isArray(t.allocs) ? t.allocs.map((a) => a.ref).join(", ") : "", acct.name]));
  const side = sidx != null ? inRange[sidx] : null;
  return /* @__PURE__ */ React.createElement("div", { style: { display: "flex", height: "calc(100vh - 64px)", minHeight: 420, overflow: "hidden" } }, /* @__PURE__ */ React.createElement("div", { style: { width: 260, flex: "0 0 260px", borderRight: "1px solid var(--border)", overflowY: "auto" } }, /* @__PURE__ */ React.createElement("div", { style: { padding: "14px 14px 8px", fontWeight: 800 } }, "Bank & cash accounts"), accts.map((a) => {
    const b = bal(a.id);
    return /* @__PURE__ */ React.createElement("div", { key: a.id, onClick: () => {
      setSel(a.id);
      setSidx(null);
    }, style: { padding: "10px 14px", cursor: "pointer", borderBottom: "1px solid var(--border)", background: a.id === sel ? "var(--primary-bg)" : "transparent", borderLeft: a.id === sel ? "3px solid var(--primary)" : "3px solid transparent" } }, /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 700, fontSize: 13 } }, a.name), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "var(--text3)" } }, a.bankName || "Bank", a.accountNo ? " \u2022\u2022" + String(a.accountNo).slice(-4) : ""), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, fontWeight: 700, color: b < 0 ? "var(--red)" : "var(--text)" } }, fmt(b)));
  }), /* @__PURE__ */ React.createElement("div", { style: { padding: 12 } }, /* @__PURE__ */ React.createElement("button", { className: "btn btn-outline btn-sm", onClick: () => go("bankrecon") }, "Manage accounts & import"))), /* @__PURE__ */ React.createElement("div", { style: { flex: 1, minWidth: 0, overflowY: "auto", padding: "14px 20px" } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 4 } }, /* @__PURE__ */ React.createElement("div", { style: { flex: 1, minWidth: 200 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 20, fontWeight: 800 } }, acct.name), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "var(--text3)" } }, acct.bankName || "Bank account", acct.accountNo ? " \xB7 A/c " + acct.accountNo : "", acct.ifsc ? " \xB7 " + acct.ifsc : "")), /* @__PURE__ */ React.createElement("button", { className: "btn btn-primary", onClick: () => go("bankrecon") }, "Import / Reconcile")), /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(170px,1fr))", gap: 10, margin: "12px 0 14px" } }, /* @__PURE__ */ React.createElement(StatTile, { l: "Balance in books", v: fmt(book), c: book < 0 ? "var(--red)" : void 0 }), /* @__PURE__ */ React.createElement(StatTile, { l: "Uncategorised", v: String(un.length), s: `${fmt(un.reduce((s, t) => s + (parseFloat(t.amount) || 0), 0))} pending`, c: un.length ? "var(--gold)" : "var(--green)" }), /* @__PURE__ */ React.createElement(StatTile, { l: "Money in", v: fmt(mIn), s: "selected period", c: "var(--green)" }), /* @__PURE__ */ React.createElement(StatTile, { l: "Money out", v: fmt(mOut), s: "selected period", c: "var(--red)" }), /* @__PURE__ */ React.createElement(StatTile, { l: "Cash cover", v: cover == null ? "\u2014" : cover >= 365 ? "365+ days" : Math.floor(cover) + " days", s: "balance \xF7 avg daily spend (90d)", c: cover != null && cover < 30 ? "var(--red)" : void 0 })), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 4, borderBottom: "1px solid var(--border)", marginBottom: 12, flexWrap: "wrap", alignItems: "flex-end" } }, [["dash", "Dashboard"], ["txns", "All transactions"], ["stmt", `Statement lines (${stmt.length})`]].map(([k, l]) => /* @__PURE__ */ React.createElement("div", { key: k, onClick: () => {
    setTab(k);
    setSidx(null);
  }, style: { padding: "8px 14px", cursor: "pointer", fontWeight: tab === k ? 800 : 500, borderBottom: tab === k ? "3px solid var(--primary)" : "3px solid transparent", color: tab === k ? "var(--primary2)" : "var(--text2)" } }, l))), tab === "dash" && /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(340px,1fr))", gap: 14 } }, /* @__PURE__ */ React.createElement(SecCard, { title: "Cash in vs out", right: /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11.5, color: "var(--text3)" } }, /* @__PURE__ */ React.createElement("span", { style: { color: "#4F6FE8" } }, "\u25A0"), " in \xA0", /* @__PURE__ */ React.createElement("span", { style: { color: "#E4572E" } }, "\u25A0"), " out") }, /* @__PURE__ */ React.createElement(MiniBars, { data: months, colors: ["#4F6FE8", "#E4572E"] })), /* @__PURE__ */ React.createElement(SecCard, { title: "Where the money went", right: /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11.5, color: "var(--text3)" } }, "selected period") }, topOut.length === 0 ? /* @__PURE__ */ React.createElement(Empty, { text: "No withdrawals in range." }) : topOut.map(([n, v]) => /* @__PURE__ */ React.createElement("div", { key: n, style: { marginBottom: 8 } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", fontSize: 12.5 } }, /* @__PURE__ */ React.createElement("span", { style: { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", marginRight: 8 } }, n), /* @__PURE__ */ React.createElement("b", null, fmt(v))), /* @__PURE__ */ React.createElement("div", { style: { height: 5, borderRadius: 3, background: "var(--card2)" } }, /* @__PURE__ */ React.createElement("div", { style: { width: v / topOut[0][1] * 100 + "%", height: "100%", borderRadius: 3, background: "#E4572E" } }))))), /* @__PURE__ */ React.createElement(SecCard, { title: "Needs attention" }, un.length === 0 ? /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, color: "var(--green)" } }, "All statement lines are categorised \u2713") : un.slice(0, 6).map((t) => /* @__PURE__ */ React.createElement("div", { key: t.id, style: { display: "flex", justifyContent: "space-between", fontSize: 12.5, padding: "4px 0", borderBottom: "1px solid var(--border)" } }, /* @__PURE__ */ React.createElement("span", null, fmtDate(t.date), " \xB7 ", (t.desc || "").slice(0, 30)), /* @__PURE__ */ React.createElement("b", { style: { color: t.type === "credit" ? "var(--green)" : "var(--red)" } }, fmt(parseFloat(t.amount) || 0)))))), tab === "txns" && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, alignItems: "flex-end", flexWrap: "wrap", marginBottom: 10 } }, /* @__PURE__ */ React.createElement("div", { className: "field", style: { marginBottom: 0 } }, /* @__PURE__ */ React.createElement("label", { className: "field-label" }, "From"), /* @__PURE__ */ React.createElement("input", { type: "date", className: "field-input", value: from, onChange: (e) => setFrom(e.target.value) })), /* @__PURE__ */ React.createElement("div", { className: "field", style: { marginBottom: 0 } }, /* @__PURE__ */ React.createElement("label", { className: "field-label" }, "To"), /* @__PURE__ */ React.createElement("input", { type: "date", className: "field-input", value: to, onChange: (e) => setTo(e.target.value) })), /* @__PURE__ */ React.createElement("select", { className: "field-input", style: { width: 150 }, value: f, onChange: (e) => setF(e.target.value) }, /* @__PURE__ */ React.createElement("option", { value: "all" }, "All"), /* @__PURE__ */ React.createElement("option", { value: "in" }, "Deposits"), /* @__PURE__ */ React.createElement("option", { value: "out" }, "Withdrawals")), /* @__PURE__ */ React.createElement("input", { className: "field-input", style: { width: 200 }, placeholder: "Search\u2026", value: q, onChange: (e) => setQ(e.target.value) }), /* @__PURE__ */ React.createElement("div", { style: { flex: 1 } }), /* @__PURE__ */ React.createElement(ExportMenu, { onExport: exportTxns, disabled: !inRange.length })), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 14, alignItems: "flex-start" } }, /* @__PURE__ */ React.createElement("div", { style: { flex: 1, minWidth: 0 } }, inRange.length === 0 ? /* @__PURE__ */ React.createElement(Empty, { text: "No transactions in this range." }) : /* @__PURE__ */ React.createElement(Wrap, { min: 980 }, /* @__PURE__ */ React.createElement(HeadRow, null, ["Date", "Voucher", "Type", "Category", "Particulars", "Deposits", "Withdrawals", "Balance"].map((h, i) => /* @__PURE__ */ React.createElement("th", { key: h, style: i >= 5 ? thR : th }, h))), /* @__PURE__ */ React.createElement("tbody", null, inRange.map((l, i) => /* @__PURE__ */ React.createElement("tr", { key: i, onClick: () => setSidx(i), style: { borderBottom: "1px solid var(--border)", cursor: "pointer", background: sidx === i ? "var(--primary-bg)" : "" } }, /* @__PURE__ */ React.createElement("td", { style: td }, fmtDate(l.date)), /* @__PURE__ */ React.createElement("td", { style: td }, l.voucherNo || l.docNo || ""), /* @__PURE__ */ React.createElement("td", { style: td }, l.docType || l.srcType), /* @__PURE__ */ React.createElement("td", { style: td }, l.category), /* @__PURE__ */ React.createElement("td", { style: { ...td, maxWidth: 280, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }, title: l.narration }, l.narration), /* @__PURE__ */ React.createElement("td", { style: { ...tdR, color: "var(--green)" } }, l.debit ? fmt(l.debit) : ""), /* @__PURE__ */ React.createElement("td", { style: { ...tdR, color: "var(--red)" } }, l.credit ? fmt(l.credit) : ""), /* @__PURE__ */ React.createElement("td", { style: { ...tdR, fontWeight: 700 } }, fmt(l.run))))))), side && /* @__PURE__ */ React.createElement("div", { className: "card", style: { width: 300, flex: "0 0 300px", padding: 16, position: "sticky", top: 0 } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between" } }, /* @__PURE__ */ React.createElement("b", null, "Transaction details"), /* @__PURE__ */ React.createElement("span", { style: { cursor: "pointer" }, onClick: () => setSidx(null) }, "\u2715")), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 22, fontWeight: 800, margin: "8px 0", color: side.debit ? "var(--green)" : "var(--red)" } }, fmt(side.debit || side.credit)), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "var(--text3)", marginBottom: 8 } }, side.debit ? "Deposit" : "Withdrawal", " on ", fmtDate(side.date)), /* @__PURE__ */ React.createElement(KV, { l: "Type", v: side.docType || side.srcType }), /* @__PURE__ */ React.createElement(KV, { l: "Voucher no.", v: side.voucherNo }), /* @__PURE__ */ React.createElement(KV, { l: "Reference", v: side.txnRefNo }), /* @__PURE__ */ React.createElement(KV, { l: "Document", v: side.docNo }), /* @__PURE__ */ React.createElement(KV, { l: "Category", v: side.category }), /* @__PURE__ */ React.createElement(KV, { l: "Particulars", v: side.narration }), /* @__PURE__ */ React.createElement(KV, { l: "Balance after", v: fmt(side.run) }), /* @__PURE__ */ React.createElement("button", { className: "btn btn-outline btn-sm", style: { marginTop: 10 }, onClick: () => go("ledger") }, "Open in ledger")))), tab === "stmt" && /* @__PURE__ */ React.createElement(React.Fragment, null, stmt.length > 0 && /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "flex-end", marginBottom: 8 } }, /* @__PURE__ */ React.createElement(ExportMenu, { onExport: exportStmt })), stmt.length === 0 ? /* @__PURE__ */ React.createElement(Empty, { text: "No statement lines imported for this account yet." }) : /* @__PURE__ */ React.createElement(Wrap, { min: 900 }, /* @__PURE__ */ React.createElement(HeadRow, null, ["Date", "Reference", "Description", "Status", "Deposit", "Withdrawal", "Matched to"].map((h, i) => /* @__PURE__ */ React.createElement("th", { key: h, style: i === 4 || i === 5 ? thR : th }, h))), /* @__PURE__ */ React.createElement("tbody", null, [...stmt].sort((a, b) => String(b.date).localeCompare(String(a.date))).map((t) => /* @__PURE__ */ React.createElement("tr", { key: t.id, style: { borderBottom: "1px solid var(--border)" } }, /* @__PURE__ */ React.createElement("td", { style: td }, fmtDate(t.date)), /* @__PURE__ */ React.createElement("td", { style: td }, t.refNo || ""), /* @__PURE__ */ React.createElement("td", { style: td }, t.desc), /* @__PURE__ */ React.createElement("td", { style: { ...td, color: t.matched ? "var(--green)" : "var(--gold)", fontWeight: 700 } }, t.matched ? "Matched" : "Uncategorised"), /* @__PURE__ */ React.createElement("td", { style: tdR }, t.type === "credit" ? fmt(parseFloat(t.amount) || 0) : ""), /* @__PURE__ */ React.createElement("td", { style: tdR }, t.type !== "credit" ? fmt(parseFloat(t.amount) || 0) : ""), /* @__PURE__ */ React.createElement("td", { style: td }, Array.isArray(t.allocs) ? t.allocs.map((a) => a.ref).join(", ") : ""))))))));
};
const PREF_KEY = "ab_prefs";
const getPrefs = () => {
  try {
    return JSON.parse(localStorage.getItem(PREF_KEY) || "{}") || {};
  } catch (e) {
    return {};
  }
};
const applyPrefs = () => {
  try {
    const p = getPrefs(), r = document.documentElement;
    r.setAttribute("data-density", p.density || "comfortable");
    r.setAttribute("data-motion", p.reduceMotion ? "reduce" : "full");
  } catch (e) {
  }
};
const setPref = (k, v) => {
  const p = { ...getPrefs(), [k]: v };
  try {
    localStorage.setItem(PREF_KEY, JSON.stringify(p));
  } catch (e) {
  }
  applyPrefs();
  return p;
};
applyPrefs();
const SetToggle = ({ on, onChange, label }) => /* @__PURE__ */ React.createElement("button", { type: "button", role: "switch", "aria-checked": on, "aria-label": label, className: "set-toggle" + (on ? " on" : ""), onClick: () => onChange(!on) }, /* @__PURE__ */ React.createElement("span", null));
const SetSeg = ({ value, options, onChange }) => /* @__PURE__ */ React.createElement("div", { className: "set-seg" }, options.map(([v, l]) => /* @__PURE__ */ React.createElement("button", { type: "button", key: v, className: value === v ? "on" : "", onClick: () => onChange(v) }, l)));
const SetCard = ({ title, sub, children }) => /* @__PURE__ */ React.createElement("section", { className: "set-card" }, title && /* @__PURE__ */ React.createElement("header", { className: "set-card-h" }, /* @__PURE__ */ React.createElement("div", null, title), sub && /* @__PURE__ */ React.createElement("span", null, sub)), /* @__PURE__ */ React.createElement("div", { className: "set-card-b" }, children));
const SetRow = ({ label, desc, children, stack }) => /* @__PURE__ */ React.createElement("div", { className: "set-row" + (stack ? " stack" : "") }, /* @__PURE__ */ React.createElement("div", { className: "set-row-l" }, /* @__PURE__ */ React.createElement("div", { className: "set-row-t" }, label), desc && /* @__PURE__ */ React.createElement("div", { className: "set-row-d" }, desc)), children != null && /* @__PURE__ */ React.createElement("div", { className: "set-row-c" }, children));
const fmtBytes = (n) => n >= 1048576 ? (n / 1048576).toFixed(2) + " MB" : n >= 1024 ? (n / 1024).toFixed(1) + " KB" : n + " B";
const WRITE_LIMIT = 16 * 1024 * 1024;
const SettingsPage = ({ user, theme, setTheme, go, logout }) => {
  const isAdminU = user.role === "admin" || user.role === "superadmin";
  const isSup = isSuperAdmin(user.email);
  const [sec, setSec] = useState("profile");
  const [prefs, setPrefs] = useState(getPrefs());
  const [online, setOnline] = useState(typeof navigator === "undefined" ? true : navigator.onLine);
  const [mail, setMail] = useState("");
  useEffect(() => {
    const a = () => setOnline(true), b = () => setOnline(false);
    window.addEventListener("online", a);
    window.addEventListener("offline", b);
    return () => {
      window.removeEventListener("online", a);
      window.removeEventListener("offline", b);
    };
  }, []);
  const upd = (k, v) => setPrefs(setPref(k, v));
  const alerts = prefs.alerts || {};
  const setAlert = (k, v) => upd("alerts", { ...alerts, [k]: v });
  const items = [
    ["profile", "user", "My Profile"],
    ["security", "lock", "Account Security"],
    ["appearance", "sun", "Appearance"],
    ["notifications", "bell", "Notifications"],
    ...canSee(user.role, "company") ? [["company", "building", "Company Profile"]] : [],
    ...canSee(user.role, "terms") ? [["terms", "file", "Terms & Conditions"]] : [],
    ["finance", "dollar", "Finance & Accounting"],
    ...isAdminU ? [["users", "users", "Users & Access"]] : [],
    ...isAdminU ? [["data", "database", "Data & Storage"]] : [],
    ["system", "info", "System & About"]
  ];
  const co = S.get(SK.CO, {}) || {};
  const ready = typeof _cloudReady !== "undefined" ? !!_cloudReady : true;
  const connected = online && ready;
  const sendReset = async () => {
    try {
      const { L, auth } = getFB();
      await L.sendPasswordResetEmail(auth, user.email);
      setMail("A password reset link has been sent to " + user.email + ". Check your inbox and spam folder.");
      logAudit("PASSWORD_RESET_REQUESTED", "Reset link requested from Settings", user);
    } catch (e) {
      setMail("Could not send the reset email: " + (e && e.message || "try again"));
    }
  };
  const sizes = useMemo(() => {
    if (sec !== "data") return [];
    const keys = [.../* @__PURE__ */ new Set([...Object.values(SK), ...Object.values(XK), "ip_cust_comments", "ip_vendor_master", "ip_vendor_comments"])];
    return keys.map((k) => {
      const v = S.get(k, null);
      let n = 0, c = Array.isArray(v) ? v.length : v && typeof v === "object" ? Object.keys(v).length : v ? 1 : 0;
      try {
        n = v == null ? 0 : JSON.stringify(v).length;
      } catch (e) {
      }
      return { k, n, c };
    }).filter((r) => r.n > 2).sort((a, b) => b.n - a.n);
  }, [sec]);
  const total = sizes.reduce((s, r) => s + r.n, 0), biggest = sizes[0] || { n: 0 };
  const invs = (S.get(SK.INV, []) || []).length, perInv = invs ? Math.round((sizes.find((r) => r.k === SK.INV) || { n: 0 }).n / invs) : 1500;
  const room = Math.max(0, Math.floor((WRITE_LIMIT * 0.8 - (sizes.find((r) => r.k === SK.INV) || { n: 0 }).n) / Math.max(300, perInv)));
  const exportAll = () => {
    const data = {};
    Object.keys(_cache || {}).forEach((k) => {
      if (/^ip_/.test(k) && k !== SK.USERS) data[k] = _cache[k];
    });
    const blob = new Blob([JSON.stringify({ arcticBackup: 2, exportDate: (/* @__PURE__ */ new Date()).toISOString(), company: co.name || "", data })], { type: "application/json" });
    downloadBlob(blob, `ArcticBooks_FullBackup_${today()}.json`);
    logAudit("BACKUP_EXPORTED", "Full backup (all data keys) from Settings", user);
    toast.success("Backup downloaded");
  };
  const restoreAll = (e) => {
    const f = e.target.files[0];
    e.target.value = "";
    if (!f) return;
    const r = new FileReader();
    r.onload = (ev) => {
      try {
        const j = JSON.parse(ev.target.result);
        if (!j || j.arcticBackup !== 2 || !j.data) {
          toast.error("Not a full backup from this page. Use Admin Panel \u2192 Restore for older backup files.");
          return;
        }
        const ks = Object.keys(j.data).filter((k) => /^ip_/.test(k) && k !== SK.USERS);
        if (!window.confirm(`Restore ${ks.length} data sets from the backup dated ${new Date(j.exportDate).toLocaleString()}?
This REPLACES your current data.`)) return;
        ks.forEach((k) => S.set(k, j.data[k]));
        logAudit("DATA_RESTORED", "Full restore from Settings (" + ks.length + " data sets)", user);
        toast.success("Restored. Reloading\u2026");
        setTimeout(() => window.location.reload(), 1200);
      } catch (err) {
        toast.error("Could not read file: " + err.message);
      }
    };
    r.readAsText(f);
  };
  const roleLabel = (r) => r === "superadmin" ? "Super Admin" : r === "admin" ? "Admin" : r === "accountant" ? "Accountant" : r === "sales" ? "Sales" : "User";
  const roleRows = [["Super Admin / Admin", "Full access to every module, user management and settings"], ["User", "Full access to billing, purchases, inventory and reports"], ["Accountant", `${ROLE_PAGES.accountant.length} modules: invoices, purchases, banking, ledgers and reports`], ["Sales", `${ROLE_PAGES.sales.length} modules: invoices, customers, quotes, challans and reminders`]];
  const users = S.get(SK.USERS, []) || [];
  const links = [["Transaction locking", "Freeze closed months", "txnlock", "lock"], ["Chart of accounts", "Ledgers and groups", "coa", "list"], ["Budgets", "Monthly budget per account", "budget", "chart"], ["Multi-currency", "Exchange rates", "fxpage", "dollar"], ["Bank reconciliation", "Rules and matching", "bankrecon", "bank"], ["Fixed assets", "Depreciation setup", "fixedassets", "package"], ["Recurring journals", "Auto-post entries", "recjournal", "refresh"], ["Payroll settings", "PF, ESI, PT, TDS", "pr_settings", "users"]].filter((l) => canSee(user.role, l[2]) || ["txnlock", "coa", "budget", "fxpage", "fixedassets", "recjournal", "pr_settings"].includes(l[2]) && isAdminU);
  const body = (() => {
    switch (sec) {
      case "profile":
        return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(SetCard, { title: "Account information" }, /* @__PURE__ */ React.createElement("div", { className: "set-me" }, /* @__PURE__ */ React.createElement("div", { className: "set-av" }, (user.name || "?")[0].toUpperCase()), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 700, fontSize: 15, color: "var(--text)" } }, user.name), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "var(--text3)" } }, user.email)), /* @__PURE__ */ React.createElement("span", { className: "set-badge" }, roleLabel(user.role))), /* @__PURE__ */ React.createElement(SetRow, { label: "Email address", desc: "Used to sign in. Ask a Super Admin to change it." }, user.email), /* @__PURE__ */ React.createElement(SetRow, { label: "Role", desc: "Controls which modules you can open." }, roleLabel(user.role)), /* @__PURE__ */ React.createElement(SetRow, { label: "Organisation", desc: "The business these books belong to." }, co.name || "Not set"), /* @__PURE__ */ React.createElement(SetRow, { label: "Financial year", desc: "Reports default to this year." }, "FY ", getFY(), "-", String(getFY() + 1).slice(2))), /* @__PURE__ */ React.createElement(SetCard, { title: "Session" }, /* @__PURE__ */ React.createElement(SetRow, { label: "Sign out", desc: "End this session on this device." }, /* @__PURE__ */ React.createElement("button", { className: "btn btn-outline btn-sm", onClick: logout }, "Log out"))));
      case "security":
        return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(SetCard, { title: "Password" }, /* @__PURE__ */ React.createElement(SetRow, { label: "Reset password", desc: "We e-mail a secure link to your registered address." }, /* @__PURE__ */ React.createElement("button", { className: "btn btn-outline btn-sm", onClick: sendReset }, "Send reset link")), mail && /* @__PURE__ */ React.createElement("div", { className: "set-note" }, mail)), /* @__PURE__ */ React.createElement(SetCard, { title: "Sign-in protection" }, /* @__PURE__ */ React.createElement(SetRow, { label: "Two-step verification", desc: "Authenticator-app code at sign-in." }, /* @__PURE__ */ React.createElement("span", { className: "set-pill " + (REQUIRE_2FA ? "ok" : "off") }, REQUIRE_2FA ? "Required" : "Not enforced")), /* @__PURE__ */ React.createElement(SetRow, { label: "Current session", desc: (navigator.userAgent || "").replace(/\(.*?\)/g, "").slice(0, 70) }, /* @__PURE__ */ React.createElement("span", { className: "set-pill ok" }, "This device"))));
      case "appearance":
        return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(SetCard, { title: "Theme" }, /* @__PURE__ */ React.createElement(SetRow, { label: "Colour mode", desc: "Switch between light and dark." }, /* @__PURE__ */ React.createElement(SetSeg, { value: theme, options: [["light", "Light"], ["dark", "Dark"]], onChange: (v) => setTheme(v) }))), /* @__PURE__ */ React.createElement(SetCard, { title: "Layout" }, /* @__PURE__ */ React.createElement(SetRow, { label: "Table density", desc: "Compact fits more rows on the screen." }, /* @__PURE__ */ React.createElement(SetSeg, { value: prefs.density || "comfortable", options: [["comfortable", "Comfortable"], ["compact", "Compact"]], onChange: (v) => upd("density", v) })), /* @__PURE__ */ React.createElement(SetRow, { label: "Reduce motion", desc: "Turn off animations and transitions." }, /* @__PURE__ */ React.createElement(SetToggle, { on: !!prefs.reduceMotion, onChange: (v) => upd("reduceMotion", v), label: "Reduce motion" }))), /* @__PURE__ */ React.createElement("div", { className: "set-foot" }, "Appearance choices are saved on this device only."));
      case "notifications":
        return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(SetCard, { title: "Alert Centre", sub: "Choose which alerts appear under the bell" }, [["overdue", "Overdue invoices & bills", "Items past their due date"], ["soon", "Due this week", "Invoices and bills falling due in 7 days"], ["gst", "GST filing dates", "GSTR-1 and GSTR-3B reminders"], ["budget", "Budget overspend", "Accounts that exceed their budget"], ["bank", "Bank lines to reconcile", "Unmatched bank transactions"], ["other", "Housekeeping", "Recurring entries, advances and open credit notes"]].map(([k, t, d]) => /* @__PURE__ */ React.createElement(SetRow, { key: k, label: t, desc: d }, /* @__PURE__ */ React.createElement(SetToggle, { on: alerts[k] !== false, onChange: (v) => setAlert(k, v), label: t })))), /* @__PURE__ */ React.createElement("div", { className: "set-foot" }, "Saved on this device. Hidden alerts are not deleted \u2014 turn them back on any time."));
      case "company":
        return /* @__PURE__ */ React.createElement("div", { className: "set-embed" }, /* @__PURE__ */ React.createElement(CompanyModal, { onClose: () => setSec("profile"), currentUser: user, inline: true }));
      case "terms":
        return /* @__PURE__ */ React.createElement("div", { className: "set-embed" }, /* @__PURE__ */ React.createElement(TermsModal, { onClose: () => setSec("profile"), inline: true, currentUser: user }));
      case "finance":
        return /* @__PURE__ */ React.createElement(SetCard, { title: "Finance & Accounting", sub: "Jump straight to a setup screen" }, /* @__PURE__ */ React.createElement("div", { className: "set-links" }, links.map(([t, d, p, ic]) => /* @__PURE__ */ React.createElement("button", { key: p, type: "button", className: "set-link", onClick: () => go(p) }, /* @__PURE__ */ React.createElement("span", { className: "set-link-ic" }, /* @__PURE__ */ React.createElement(Ic, { n: ic, s: 16 })), /* @__PURE__ */ React.createElement("span", null, /* @__PURE__ */ React.createElement("b", null, t), /* @__PURE__ */ React.createElement("small", null, d))))));
      case "users":
        return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(SetCard, { title: "Team", sub: users.length + " users" }, /* @__PURE__ */ React.createElement(SetRow, { label: "User accounts", desc: "Create, edit, deactivate users and see the audit trail." }, /* @__PURE__ */ React.createElement("button", { className: "btn btn-primary btn-sm", onClick: () => go("admin") }, "Open ", isSup ? "Super Admin" : "Admin Panel")), ["superadmin", "admin", "user", "accountant", "sales"].map((r) => {
          const c = users.filter((u) => u.role === r && u.active !== false).length;
          return c > 0 && /* @__PURE__ */ React.createElement(SetRow, { key: r, label: roleLabel(r), desc: "Active accounts" }, c);
        })), /* @__PURE__ */ React.createElement(SetCard, { title: "What each role can open" }, roleRows.map(([t, d]) => /* @__PURE__ */ React.createElement(SetRow, { key: t, label: t, desc: d }))));
      case "data":
        return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(SetCard, { title: "Storage health", sub: fmtBytes(total) + " stored" }, /* @__PURE__ */ React.createElement(SetRow, { stack: true, label: `Largest data set: ${(biggest.k || "\u2014").replace(/^ip_/, "")}`, desc: `${fmtBytes(biggest.n)} of the ${fmtBytes(WRITE_LIMIT)} single-save limit` }, /* @__PURE__ */ React.createElement("div", { className: "set-meter" }, /* @__PURE__ */ React.createElement("i", { style: { width: Math.min(100, biggest.n / WRITE_LIMIT * 100) + "%", background: biggest.n / WRITE_LIMIT > 0.8 ? "var(--red)" : biggest.n / WRITE_LIMIT > 0.5 ? "#E0A100" : "var(--green)" } }))), /* @__PURE__ */ React.createElement(SetRow, { label: "Invoices", desc: `${invs.toLocaleString("en-IN")} saved, about ${fmtBytes(perInv)} each` }, room > 0 ? `~${room.toLocaleString("en-IN")} more before 80% of the limit` : "Near the limit \u2014 archive old years"), /* @__PURE__ */ React.createElement("div", { className: "set-tbl" }, /* @__PURE__ */ React.createElement("table", null, /* @__PURE__ */ React.createElement("thead", null, /* @__PURE__ */ React.createElement("tr", null, /* @__PURE__ */ React.createElement("th", null, "Data set"), /* @__PURE__ */ React.createElement("th", { style: { textAlign: "right" } }, "Records"), /* @__PURE__ */ React.createElement("th", { style: { textAlign: "right" } }, "Size"), /* @__PURE__ */ React.createElement("th", { style: { width: "30%" } }))), /* @__PURE__ */ React.createElement("tbody", null, sizes.slice(0, 12).map((r) => /* @__PURE__ */ React.createElement("tr", { key: r.k }, /* @__PURE__ */ React.createElement("td", null, r.k.replace(/^ip_/, "")), /* @__PURE__ */ React.createElement("td", { style: { textAlign: "right" } }, r.c.toLocaleString("en-IN")), /* @__PURE__ */ React.createElement("td", { style: { textAlign: "right" } }, fmtBytes(r.n)), /* @__PURE__ */ React.createElement("td", null, /* @__PURE__ */ React.createElement("div", { className: "set-meter sm" }, /* @__PURE__ */ React.createElement("i", { style: { width: Math.max(2, r.n / Math.max(1, biggest.n) * 100) + "%" } }))))))))), /* @__PURE__ */ React.createElement(SetCard, { title: "Backup & restore" }, /* @__PURE__ */ React.createElement(SetRow, { label: "Download full backup", desc: "Every data set in one JSON file. Keep a copy off this computer." }, /* @__PURE__ */ React.createElement("button", { className: "btn btn-primary btn-sm", onClick: exportAll }, "Download backup")), isSup && /* @__PURE__ */ React.createElement(SetRow, { label: "Restore from backup", desc: "Replaces ALL current data. Super Admin only." }, /* @__PURE__ */ React.createElement("label", { className: "btn btn-outline btn-sm", style: { cursor: "pointer", borderColor: "var(--red)", color: "var(--red)" } }, "Choose file", /* @__PURE__ */ React.createElement("input", { type: "file", accept: ".json", style: { display: "none" }, onChange: restoreAll }))), /* @__PURE__ */ React.createElement(SetRow, { label: "Excel & older backups", desc: "13-sheet Excel backup and previous JSON restore." }, /* @__PURE__ */ React.createElement("button", { className: "btn btn-outline btn-sm", onClick: () => go("admin") }, "Open Admin Panel"))));
      default:
        return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(SetCard, { title: "Connection" }, /* @__PURE__ */ React.createElement(SetRow, { label: "Cloud sync", desc: connected ? "All changes are saved to the cloud." : online ? "Connecting to the cloud \u2014 changes are paused." : "You are offline \u2014 changes cannot be saved." }, /* @__PURE__ */ React.createElement("span", { className: "set-pill " + (connected ? "ok" : online ? "warn" : "bad") }, connected ? "Connected" : online ? "Connecting" : "Offline")), /* @__PURE__ */ React.createElement(SetRow, { label: "Firebase project", desc: "From js/firebase-config.js" }, FIREBASE_CONFIG.projectId || "\u2014"), /* @__PURE__ */ React.createElement(SetRow, { label: "SDK version" }, ARCTIC_CFG.sdkVersion || "10.12.2")), /* @__PURE__ */ React.createElement(SetCard, { title: "About" }, /* @__PURE__ */ React.createElement(SetRow, { label: "Application" }, BRAND.name, " \xB7 v6.5"), /* @__PURE__ */ React.createElement(SetRow, { label: "Website" }, BRAND.website || "\u2014"), /* @__PURE__ */ React.createElement(SetRow, { label: "Command palette", desc: "Search any page or record from anywhere." }, /* @__PURE__ */ React.createElement("kbd", { className: "set-kbd" }, "Ctrl"), " ", /* @__PURE__ */ React.createElement("kbd", { className: "set-kbd" }, "K")), /* @__PURE__ */ React.createElement(SetRow, { label: "Reload application", desc: "Fetch the latest data and files." }, /* @__PURE__ */ React.createElement("button", { className: "btn btn-outline btn-sm", onClick: () => window.location.reload() }, "Reload"))));
    }
  })();
  const cur = items.find((i) => i[0] === sec) || items[0];
  return /* @__PURE__ */ React.createElement("div", { className: "set-wrap" }, /* @__PURE__ */ React.createElement("aside", { className: "set-nav" }, /* @__PURE__ */ React.createElement("div", { className: "set-nav-t" }, "Settings"), items.map(([k, ic, l]) => /* @__PURE__ */ React.createElement("button", { type: "button", key: k, className: "set-nav-i" + (sec === k ? " on" : ""), onClick: () => setSec(k) }, /* @__PURE__ */ React.createElement(Ic, { n: ic, s: 15 }), /* @__PURE__ */ React.createElement("span", null, l)))), /* @__PURE__ */ React.createElement("main", { className: "set-main" }, sec !== "company" && sec !== "terms" && /* @__PURE__ */ React.createElement("h1", { className: "set-h1" }, cur[2]), /* @__PURE__ */ React.createElement("div", { className: "set-col" + (sec === "company" || sec === "terms" ? " wide" : "") }, body)));
};
const SalesOrdersPage = ({ inline = true, onClose, currentUser }) => {
  const [list, setList] = useState(() => S.get(XK.SORDER, []));
  const blank = () => ({ id: Date.now().toString(), soNo: "", date: today(), validTill: addDaysStr(today(), 15), customer: blankSimpleCustomer(), items: [blankSimpleItem()], notes: "", status: "Draft", convertedInvNo: "" });
  const [form, setForm] = useState(null);
  const persist = (u) => {
    setList(u);
    S.set(XK.SORDER, u);
  };
  const total = (f) => (f.items || []).reduce((s, it) => s + (parseFloat(it.qty) || 0) * (parseFloat(it.rate) || 0), 0);
  const save = () => {
    var _a;
    if (!form.customer.name) {
      toast.error("Customer name required");
      return;
    }
    let f = form;
    const wasExisting = list.some((q) => q.id === f.id);
    if (!f.soNo) {
      const { no, commit } = nextDocNo("SO");
      f = { ...f, soNo: no };
      commit();
    }
    persist(wasExisting ? list.map((q) => q.id === f.id ? f : q) : [...list, f]);
    logAudit(wasExisting ? "SORDER_EDITED" : "SORDER_CREATED", `${f.soNo} \u2014 ${((_a = f.customer) == null ? void 0 : _a.name) || ""} \u2014 ${fmt(total(f))}`, currentUser);
    setForm(null);
    toast.success("Sales order saved");
  };
  const del = (id) => {
    var _a;
    if (!window.confirm("Delete this sales order?")) return;
    const q = list.find((x) => x.id === id);
    persist(list.filter((q2) => q2.id !== id));
    logAudit("SORDER_DELETED", `${(q == null ? void 0 : q.soNo) || ""} \u2014 ${((_a = q == null ? void 0 : q.customer) == null ? void 0 : _a.name) || ""}`, currentUser);
  };
  const setStatus = (id, status) => {
    persist(list.map((q) => q.id === id ? { ...q, status } : q));
  };
  const convert = (q) => {
    if (!window.confirm(`Convert ${q.soNo} into a real invoice for ${fmt(total(q))}?`)) return;
    const inv = convertItemsToInvoice(q.customer, q.items, `Converted from Sales Order ${q.soNo}`, currentUser);
    if (!inv) {
      toast.error("Add at least one item first");
      return;
    }
    persist(list.map((x) => x.id === q.id ? { ...x, status: "Converted", convertedInvNo: inv.invNo } : x));
    logAudit("SORDER_CONVERTED", `${q.soNo} \u2192 invoice ${inv.invNo}`, currentUser);
    toast.success(`Converted to invoice ${inv.invNo}`);
  };
  return /* @__PURE__ */ React.createElement("div", { className: inline ? "inline-card" : "overlay" }, /* @__PURE__ */ React.createElement("div", { className: inline ? "inline-card-inner" : "modal" }, !inline && /* @__PURE__ */ React.createElement("div", { className: "modal-hdr" }, /* @__PURE__ */ React.createElement("span", { className: "modal-title" }, /* @__PURE__ */ React.createElement(Ic, { n: "file", s: 18 }), " Sales Orders"), /* @__PURE__ */ React.createElement("button", { className: "close-btn", onClick: onClose }, /* @__PURE__ */ React.createElement(Ic, { n: "x" }))), /* @__PURE__ */ React.createElement("div", { className: "modal-body" }, !form ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("button", { className: "btn btn-primary", style: { marginBottom: 14 }, onClick: () => setForm(blank()) }, /* @__PURE__ */ React.createElement(Ic, { n: "plus", s: 13 }), " New Sales Order"), /* @__PURE__ */ React.createElement("div", { className: "dt-wrap" }, /* @__PURE__ */ React.createElement("table", { className: "dt", style: { width: "100%" } }, /* @__PURE__ */ React.createElement("thead", null, /* @__PURE__ */ React.createElement("tr", null, /* @__PURE__ */ React.createElement("th", null, "No."), /* @__PURE__ */ React.createElement("th", null, "Date"), /* @__PURE__ */ React.createElement("th", null, "Customer"), /* @__PURE__ */ React.createElement("th", null, "Expected Shipment"), /* @__PURE__ */ React.createElement("th", { style: { textAlign: "right" } }, "Amount"), /* @__PURE__ */ React.createElement("th", null, "Status"), /* @__PURE__ */ React.createElement("th", { style: { width: 220 } }, "Actions"))), /* @__PURE__ */ React.createElement("tbody", null, list.length === 0 ? /* @__PURE__ */ React.createElement("tr", null, /* @__PURE__ */ React.createElement("td", { colSpan: 7, style: { textAlign: "center", padding: 24, color: "var(--text3)" } }, "No sales orders yet.")) : [...list].sort((a, b) => (b.date || "").localeCompare(a.date || "")).map((q) => {
    var _a;
    return /* @__PURE__ */ React.createElement("tr", { key: q.id }, /* @__PURE__ */ React.createElement("td", { style: { fontWeight: 600 } }, q.soNo), /* @__PURE__ */ React.createElement("td", null, fmtDate(q.date)), /* @__PURE__ */ React.createElement("td", null, (_a = q.customer) == null ? void 0 : _a.name), /* @__PURE__ */ React.createElement("td", null, fmtDate(q.validTill)), /* @__PURE__ */ React.createElement("td", { style: { textAlign: "right", fontWeight: 600 } }, fmt(total(q))), /* @__PURE__ */ React.createElement("td", null, /* @__PURE__ */ React.createElement("span", { className: `badge ${q.status === "Accepted" || q.status === "Converted" ? "badge-green" : q.status === "Rejected" ? "badge-red" : "badge-gold"}` }, q.status)), /* @__PURE__ */ React.createElement("td", null, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 4, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("button", { className: "btn btn-sm btn-outline", onClick: () => setForm(q) }, "Edit"), q.status !== "Converted" && /* @__PURE__ */ React.createElement("button", { className: "btn btn-sm btn-outline-primary", onClick: () => convert(q) }, "Convert"), q.status === "Draft" && /* @__PURE__ */ React.createElement("button", { className: "btn btn-sm btn-outline", onClick: () => setStatus(q.id, "Sent") }, "Mark Sent"), q.status === "Sent" && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("button", { className: "btn btn-sm btn-outline", onClick: () => setStatus(q.id, "Accepted") }, "Accepted"), /* @__PURE__ */ React.createElement("button", { className: "btn btn-sm btn-outline", onClick: () => setStatus(q.id, "Rejected") }, "Rejected")), /* @__PURE__ */ React.createElement("button", { className: "btn btn-sm btn-danger btn-icon", onClick: () => del(q.id) }, /* @__PURE__ */ React.createElement(Ic, { n: "trash", s: 11 })))));
  }))))) : /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("button", { className: "btn btn-sm btn-outline", style: { marginBottom: 14 }, onClick: () => setForm(null) }, "\u2190 Back to list"), /* @__PURE__ */ React.createElement("div", { className: "g4", style: { marginBottom: 12 } }, /* @__PURE__ */ React.createElement("div", { className: "field" }, /* @__PURE__ */ React.createElement("label", { className: "field-label" }, "Date"), /* @__PURE__ */ React.createElement("input", { type: "date", className: "field-input", value: form.date, onChange: (e) => setForm((p) => ({ ...p, date: e.target.value })) })), /* @__PURE__ */ React.createElement("div", { className: "field" }, /* @__PURE__ */ React.createElement("label", { className: "field-label" }, "Expected Shipment"), /* @__PURE__ */ React.createElement("input", { type: "date", className: "field-input", value: form.validTill, onChange: (e) => setForm((p) => ({ ...p, validTill: e.target.value })) })), /* @__PURE__ */ React.createElement("div", { className: "field" }, /* @__PURE__ */ React.createElement("label", { className: "field-label" }, "Customer Name"), /* @__PURE__ */ React.createElement(SimpleCustomerPicker, { customer: form.customer, onChange: (c) => setForm((p) => ({ ...p, customer: c })) })), /* @__PURE__ */ React.createElement("div", { className: "field" }, /* @__PURE__ */ React.createElement("label", { className: "field-label" }, "Phone"), /* @__PURE__ */ React.createElement("input", { className: "field-input", value: form.customer.phone, onChange: (e) => setForm((p) => ({ ...p, customer: { ...p.customer, phone: e.target.value } })) }))), /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 700, fontSize: 13, marginBottom: 8 } }, "Items"), form.items.map((it, i) => /* @__PURE__ */ React.createElement("div", { key: i, style: { display: "flex", gap: 8, marginBottom: 6 } }, /* @__PURE__ */ React.createElement("input", { className: "field-input", style: { flex: 3 }, placeholder: "Description", value: it.desc, onChange: (e) => setForm((p) => ({ ...p, items: p.items.map((x, j) => j === i ? { ...x, desc: e.target.value } : x) })) }), /* @__PURE__ */ React.createElement("input", { type: "number", className: "field-input", style: { flex: 1 }, placeholder: "Qty", value: it.qty, onChange: (e) => setForm((p) => ({ ...p, items: p.items.map((x, j) => j === i ? { ...x, qty: e.target.value } : x) })) }), /* @__PURE__ */ React.createElement("input", { type: "number", className: "field-input", style: { flex: 1 }, placeholder: "Rate", value: it.rate, onChange: (e) => setForm((p) => ({ ...p, items: p.items.map((x, j) => j === i ? { ...x, rate: e.target.value } : x) })) }), /* @__PURE__ */ React.createElement("div", { style: { width: 100, alignSelf: "center", textAlign: "right", fontWeight: 600 } }, fmt((parseFloat(it.qty) || 0) * (parseFloat(it.rate) || 0))), /* @__PURE__ */ React.createElement("button", { className: "btn btn-sm btn-danger btn-icon", onClick: () => setForm((p) => ({ ...p, items: p.items.filter((_, j) => j !== i) })) }, /* @__PURE__ */ React.createElement(Ic, { n: "trash", s: 11 })))), /* @__PURE__ */ React.createElement("button", { className: "btn btn-sm btn-outline-primary", onClick: () => setForm((p) => ({ ...p, items: [...p.items, blankSimpleItem()] })) }, /* @__PURE__ */ React.createElement(Ic, { n: "plus", s: 11 }), " Add Item"), /* @__PURE__ */ React.createElement("div", { style: { textAlign: "right", fontWeight: 700, fontSize: 15, margin: "12px 0" } }, "Total: ", fmt(total(form))), /* @__PURE__ */ React.createElement("div", { className: "field", style: { marginBottom: 12 } }, /* @__PURE__ */ React.createElement("label", { className: "field-label" }, "Notes"), /* @__PURE__ */ React.createElement("textarea", { className: "field-input", value: form.notes, onChange: (e) => setForm((p) => ({ ...p, notes: e.target.value })) })), /* @__PURE__ */ React.createElement("button", { className: "btn btn-primary", onClick: save }, "Save Sales Order")))));
};
const App = () => {
  const [user, setUser] = useState(null);
  const [theme, setTheme] = useState("dark");
  const [modal, setModal] = useState(null);
  const [page, setPage] = useState("invoice");
  const [invView, setInvView] = useState("summary");
  const [agingView, setAgingView] = useState("ar");
  const [loadedInv, setLoadedInv] = useState(null);
  const [loadedPO, setLoadedPO] = useState(null);
  const [formKey, setFormKey] = useState(0);
  const [poKey, setPoKey] = useState(0);
  const [appReady, setAppReady] = useState(false);
  const [loadMsg, setLoadMsg] = useState("Connecting to cloud...");
  const [cloudError, setCloudError] = useState(false);
  const [cacheVersion, setCacheVersion] = useState(0);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobSidebarOpen, setMobSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const bootLoad = async () => {
    setLoadMsg("Loading your data from cloud...");
    await window.FBReady;
    const { L: _L, auth: _auth } = getFB();
    const fu = await fbWaitUser();
    if (!fu || REQUIRE_2FA && _L.multiFactor(fu).enrolledFactors.length === 0) {
      setAppReady(true);
      return;
    }
    const ok = await loadCache();
    if (ok) {
      try {
        migrateInventory();
      } catch (err) {
        console.warn("Inventory migration skipped:", err.message);
      }
      try {
        ensureDefaultExpenseHeads();
      } catch (err) {
        console.warn("Expense head seeding skipped:", err.message);
      }
      try {
        ensureVoucherNumbers();
      } catch (err) {
        console.warn("Voucher number backfill skipped:", err.message);
      }
      try {
        ensureTxnRefNumbers();
      } catch (err) {
        console.warn("Transaction reference number backfill skipped:", err.message);
      }
      try {
        const n = runRecurringJournals({ email: fu.email });
        if (n) setTimeout(() => toast.info(n + " recurring journal voucher" + (n === 1 ? "" : "s") + " posted automatically"), 1500);
      } catch (err) {
        console.warn("Recurring journals skipped:", err.message);
      }
      try {
        const nb = runRecurringBills({ email: fu.email });
        if (nb) setTimeout(() => toast.info(nb + " recurring bill" + (nb === 1 ? "" : "s") + " created automatically"), 2200);
      } catch (err) {
        console.warn("Recurring bills skipped:", err.message);
      }
      setLoadMsg("Almost ready...");
      seedUsers();
      const _p = (S.get(SK.USERS, []) || []).find((u) => u.email && u.email.toLowerCase() === (fu.email || "").toLowerCase());
      if (!_p) {
        toast.error("No access profile for this account. Contact admin.");
        await _L.signOut(_auth);
      } else if (!_p.active) {
        toast.error("Account is deactivated. Contact admin.");
        await _L.signOut(_auth);
      } else {
        logAudit("USER_LOGIN", "Login from browser", _p);
        setUser(_p);
      }
      const savedTheme = S.get(SK.THEME, "dark");
      setTheme(savedTheme);
      document.documentElement.setAttribute("data-theme", savedTheme);
      setCloudError(false);
      setCacheVersion((v) => v + 1);
    } else {
      setCloudError(true);
    }
    setAppReady(true);
  };
  useEffect(() => {
    bootLoad();
  }, []);
  useEffect(() => {
    if (!cloudError) return;
    const t = setInterval(() => {
      bootLoad();
    }, 12e3);
    return () => clearInterval(t);
  }, [cloudError]);
  useEffect(() => {
    if (appReady) {
      document.documentElement.setAttribute("data-theme", theme);
      S.set(SK.THEME, theme);
    }
  }, [theme]);
  const navGuard = useRef(false);
  useEffect(() => {
    history.replaceState({ page, modal: null }, "");
    const onPop = (e) => {
      navGuard.current = true;
      const st = e.state || { page: "invoice", modal: null };
      setModal(st.modal || null);
      setPage(st.page || "invoice");
      setMobSidebarOpen(false);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  useEffect(() => {
    if (!appReady || !user) return;
    if (navGuard.current) {
      navGuard.current = false;
      return;
    }
    history.pushState({ page, modal }, "");
  }, [page, modal, appReady, user]);
  const login = (u) => {
    setUser(u);
    toast.success(`Welcome, ${u.name}!`);
    setTimeout(() => checkOverdue(), 1e3);
  };
  const [menuOpen, setMenuOpen] = useState(false);
  const OVERLAY_ONLY = ["po"];
  const openModal = (m) => {
    if (OVERLAY_ONLY.includes(m)) {
      setModal(m);
    } else {
      setPage(m);
      setModal(null);
    }
    setMenuOpen(false);
  };
  const logout = () => {
    logAudit("USER_LOGOUT", "Logged out", user);
    try {
      getFB().L.signOut(getFB().auth);
    } catch (e) {
    }
    setUser(null);
    toast.info("Logged out");
  };
  const loadInv = (inv) => {
    setLoadedInv(inv);
    setFormKey((k) => k + 1);
    setPage("invoice");
    setSearchQuery("");
  };
  const [viewInv, setViewInv] = useState(null);
  const viewInvoice = (inv) => {
    setViewInv(inv);
    setPage("invview");
    setSearchQuery("");
  };
  const loadPO = (po) => {
    setLoadedPO(po);
    setPoKey((k) => k + 1);
    setModal("po");
  };
  const newPOModal = () => {
    setLoadedPO(null);
    setPoKey((k) => k + 1);
    setModal("po");
  };
  if (!appReady) return /* @__PURE__ */ React.createElement("div", { style: { minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "#080B0F", gap: 20 } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 14, marginBottom: 4 } }, /* @__PURE__ */ React.createElement(LogoIcon, { size: 52 }), /* @__PURE__ */ React.createElement("div", { style: { fontFamily: "Sora,sans-serif", fontSize: 30, fontWeight: 800, letterSpacing: -0.5, background: "linear-gradient(135deg,#4F6FE8,#F1495C)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" } }, "Arctic Books")), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, color: "#8B949E", letterSpacing: 1 } }, loadMsg), /* @__PURE__ */ React.createElement("div", { style: { width: 48, height: 48, border: "4px solid #21262D", borderTop: "4px solid #4F6FE8", borderRadius: "50%", animation: "spin 1s linear infinite" } }), /* @__PURE__ */ React.createElement("style", null, `@keyframes spin{to{transform:rotate(360deg)}}`), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "#484F58", marginTop: 8 } }, "Powered by Firebase Cloud "));
  const CloudErrorBanner = () => !cloudError ? null : /* @__PURE__ */ React.createElement("div", { style: { background: "#DC2626", color: "#fff", padding: "8px 16px", fontSize: 12.5, display: "flex", alignItems: "center", justifyContent: "center", gap: 12, flexWrap: "wrap", position: "sticky", top: 0, zIndex: 9999 } }, /* @__PURE__ */ React.createElement("span", null, "\u26A0 Not connected to the cloud database right now \u2014 you're viewing a local cached copy. ", /* @__PURE__ */ React.createElement("b", null, "Nothing will be saved"), " until this reconnects, so please don't make changes yet."), /* @__PURE__ */ React.createElement("button", { onClick: bootLoad, style: { background: "#fff", color: "#DC2626", border: "none", borderRadius: 6, padding: "3px 10px", fontWeight: 700, cursor: "pointer", fontSize: 12 } }, "Retry Now"));
  if (!user) return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(CloudErrorBanner, null), /* @__PURE__ */ React.createElement(Login, { onAuthed: bootLoad }), /* @__PURE__ */ React.createElement(Toast, null));
  const invCount = S.get(SK.INV, []).length;
  const overdueCount = S.get(SK.INV, []).filter((i) => i.status === "Overdue").length;
  const isAdmin = user.role === "admin" || user.role === "superadmin";
  const _pageKey = String(page).startsWith("pr_") || ["cashflow", "budget", "fixedassets", "recjournal", "advances", "fxpage", "coa", "journal", "ledger", "trialbalance", "payrecv", "paymade", "vendors", "statements", "gstfiling", "reportscenter"].includes(page) || EXTRA_ACCOUNTING_PAGES.includes(page) ? "reports" : page === "salesorders" ? "quotations" : page === "invview" ? "history" : page === "hsn" ? "company" : page === "products" ? "inventory" : page;
  const pageOk = page === "admin" ? isAdmin : canSee(user.role, _pageKey);
  const pg = pageOk ? page : "dashboard";
  const NavItem = ({ icon, label, badge, badgeCls, onClick, active, extraCls }) => /* @__PURE__ */ React.createElement("div", { className: `nav-item${active ? " active" : ""}${extraCls ? " " + extraCls : ""}`, onClick: () => {
    onClick();
    setMobSidebarOpen(false);
    setSearchQuery("");
  } }, /* @__PURE__ */ React.createElement("span", { className: "nav-icon" }, icon), /* @__PURE__ */ React.createElement("span", { className: "nav-label" }, label), badge && /* @__PURE__ */ React.createElement("span", { className: `nav-badge${badgeCls ? " " + badgeCls : ""}` }, badge));
  const poCount = S.get(SK.PO, []).length;
  return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(CloudErrorBanner, null), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", minHeight: "100vh" } }, /* @__PURE__ */ React.createElement(Toast, null), mobSidebarOpen && /* @__PURE__ */ React.createElement("div", { className: "sidebar-overlay", onClick: () => setMobSidebarOpen(false) }), /* @__PURE__ */ React.createElement("nav", { className: `sidebar${sidebarCollapsed ? " collapsed" : ""}${mobSidebarOpen ? " mob-open" : ""}` }, /* @__PURE__ */ React.createElement("div", { className: "sidebar-logo", onClick: () => setSidebarCollapsed((c) => !c) }, /* @__PURE__ */ React.createElement(LogoIcon, { size: 30 }), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { className: "sidebar-brand", style: { background: "linear-gradient(135deg,#4F6FE8,#F1495C)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" } }, "Arctic Books"), /* @__PURE__ */ React.createElement("div", { className: "sidebar-sub" }, BRAND.tagline))), /* @__PURE__ */ React.createElement("div", { className: "sidebar-nav" }, /* @__PURE__ */ React.createElement(
    SidebarNav,
    {
      user,
      page,
      modal,
      canSee,
      go: (p) => {
        setPage(p);
        setModal(null);
        setMobSidebarOpen(false);
      },
      setModal,
      invView,
      setInvView,
      agingView,
      setAgingView,
      overdueCount,
      invCount,
      poCount,
      onNav: () => {
        setMobSidebarOpen(false);
        setSearchQuery("");
      }
    }
  ), isAdmin && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: "nav-sep" }), /* @__PURE__ */ React.createElement("div", { className: "sidebar-section-label" }, "Administration"), /* @__PURE__ */ React.createElement(
    NavItem,
    {
      icon: /* @__PURE__ */ React.createElement(Ic, { n: "shield", s: 17 }),
      label: isSuperAdmin(user.email) ? "Super Admin" : "Admin Panel",
      extraCls: "nav-item-admin",
      onClick: () => {
        setPage("admin");
        setModal(null);
        setMobSidebarOpen(false);
      },
      active: page === "admin"
    }
  ))), /* @__PURE__ */ React.createElement("div", { className: "sidebar-bottom" }, /* @__PURE__ */ React.createElement("div", { style: {
    display: "flex",
    alignItems: "center",
    gap: 9,
    padding: "8px 6px",
    borderRadius: 10,
    background: "rgba(255,255,255,0.05)",
    border: "1px solid rgba(255,255,255,0.08)",
    marginBottom: 8,
    overflow: "hidden"
  } }, /* @__PURE__ */ React.createElement("div", { style: {
    width: 30,
    height: 30,
    borderRadius: "50%",
    background: "var(--accent-grad)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontWeight: 800,
    fontSize: 13,
    color: "white",
    flexShrink: 0
  } }, user.name[0]), /* @__PURE__ */ React.createElement("div", { className: "nav-label", style: { minWidth: 0 } }, /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 600, fontSize: 12, color: "#fff", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }, user.name), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10, color: "rgba(255,255,255,0.45)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }, user.role))), /* @__PURE__ */ React.createElement("div", { className: "nav-item", onClick: logout, style: { color: "rgba(255,100,100,0.8)" } }, /* @__PURE__ */ React.createElement("span", { className: "nav-icon" }, /* @__PURE__ */ React.createElement(Ic, { n: "logout", s: 16 })), /* @__PURE__ */ React.createElement("span", { className: "nav-label" }, "Logout")))), /* @__PURE__ */ React.createElement("div", { className: `main-wrapper${sidebarCollapsed ? " sidebar-collapsed" : ""}` }, /* @__PURE__ */ React.createElement("div", { className: "topbar" }, /* @__PURE__ */ React.createElement(
    "button",
    {
      onClick: () => setMobSidebarOpen((o) => !o),
      className: "mob-hamburger",
      style: {
        background: "var(--card2)",
        border: "1px solid var(--border)",
        borderRadius: 9,
        width: 38,
        height: 38,
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 4.5,
        cursor: "pointer",
        flexShrink: 0,
        display: "none",
        marginLeft: 14
      }
    },
    /* @__PURE__ */ React.createElement("div", { style: { width: 16, height: 2, borderRadius: 2, background: "var(--text2)" } }),
    /* @__PURE__ */ React.createElement("div", { style: { width: 16, height: 2, borderRadius: 2, background: "var(--text2)" } }),
    /* @__PURE__ */ React.createElement("div", { style: { width: 11, height: 2, borderRadius: 2, background: "var(--text2)" } })
  ), /* @__PURE__ */ React.createElement(TopAppSwitch, { page, go: (p) => {
    setModal(null);
    setSearchQuery("");
    setPage(p);
  } }), /* @__PURE__ */ React.createElement("div", { className: "tb2-page" }, /* @__PURE__ */ React.createElement("div", { className: "tb2-crumb" }, /* @__PURE__ */ React.createElement("span", null, PAGE_SECTIONS[page] || "Arctic Books"), /* @__PURE__ */ React.createElement(Ic, { n: "chevron", s: 10 }), /* @__PURE__ */ React.createElement("span", { className: "tb2-crumb-now" }, PAGE_TITLES[page] || "Arctic Books")), /* @__PURE__ */ React.createElement("div", { className: "tb2-title" }, PAGE_TITLES[page] || "Arctic Books")), /* @__PURE__ */ React.createElement("div", { className: "tb2-center" }, /* @__PURE__ */ React.createElement(TopSearch, { page, value: searchQuery, onChange: setSearchQuery, onGoSearch: () => {
    setModal(null);
    setPage("history");
  } })), /* @__PURE__ */ React.createElement("div", { className: "tb2-right" }, /* @__PURE__ */ React.createElement(
    TopQuickCreate,
    {
      user,
      canSee,
      go: (p) => {
        setModal(null);
        setSearchQuery("");
        setPage(p);
      },
      newInvoice: () => {
        setLoadedInv(null);
        setFormKey((k) => k + 1);
        setModal(null);
        setPage("invoice");
      }
    }
  ), /* @__PURE__ */ React.createElement("div", { className: "tb2-chip tb2-hide-md", title: "Current financial year" }, /* @__PURE__ */ React.createElement(Ic, { n: "calendar", s: 12 }), "FY ", getFY(), "-", String(getFY() + 1).slice(2)), /* @__PURE__ */ React.createElement(TopInsights, { page, role: user.role, go: (p) => {
    setModal(null);
    setSearchQuery("");
    setPage(p);
  } }), /* @__PURE__ */ React.createElement("div", { className: "tb2-divider" }), /* @__PURE__ */ React.createElement(TopUserMenu, { user, theme, setTheme, logout, goCompany: () => {
    setModal(null);
    setPage("settings");
  } }))), /* @__PURE__ */ React.createElement(
    TopPalette,
    {
      user,
      canSee,
      go: (p) => {
        setModal(null);
        setSearchQuery("");
        setPage(p);
      },
      newInvoice: () => {
        setLoadedInv(null);
        setFormKey((k) => k + 1);
        setModal(null);
        setPage("invoice");
      },
      openInvoice: (inv) => {
        setModal(null);
        loadInv(inv);
      },
      searchFor: (p, q) => {
        setModal(null);
        setPage(p);
        setSearchQuery(q);
      }
    }
  ), /* @__PURE__ */ React.createElement("div", { className: "app-body page-enter", key: page }, pg === "invoice" && /* @__PURE__ */ React.createElement(InvoiceForm, { key: formKey, currentUser: user, initial: loadedInv, onSave: () => {
  } }), pg === "invview" && viewInv && /* @__PURE__ */ React.createElement(InvoiceViewCard, { inv: (S.get(SK.INV, []) || []).find((i) => i.invNo === viewInv.invNo) || viewInv, user, onBack: () => setPage("history"), onEdit: loadInv, onOpen: viewInvoice }), pg === "history" && /* @__PURE__ */ React.createElement(HistoryModal, { onClose: () => setPage("invoice"), onLoad: loadInv, onView: viewInvoice, currentUser: user, inline: true, searchQuery }), pg === "pohistory" && /* @__PURE__ */ React.createElement(POHistoryModal, { onClose: () => setPage("invoice"), onLoad: (po) => {
    setLoadedPO(po);
    setPoKey((k) => k + 1);
    setModal("po");
  }, currentUser: user, onNewPO: () => {
    setLoadedPO(null);
    setPoKey((k) => k + 1);
    setModal("po");
  }, inline: true, searchQuery }), pg === "expenses" && /* @__PURE__ */ React.createElement(PurchaseModal, { onClose: () => setPage("invoice"), currentUser: user, inline: true, searchQuery }), pg === "customers" && /* @__PURE__ */ React.createElement(CustomersPage, { user, go: setPage, onOpenInvoice: viewInvoice, onNewTxn: (k, bt) => {
    if (k === "quote") {
      setPage("quotations");
      return;
    }
    if (k === "salesorder") {
      setPage("salesorders");
      return;
    }
    if (k === "dc") {
      setPage("dc");
      return;
    }
    if (k === "payment") {
      setPage("payrecv");
      return;
    }
    loadInv({ ...newInvoice(user, k === "creditnote" ? "CREDIT NOTE" : "TAX INVOICE"), billTo: { ...newInvoice(user).billTo, ...bt } });
  } }), pg === "dashboard" && /* @__PURE__ */ React.createElement(Dashboard, { onClose: () => setPage("invoice"), onLoad: viewInvoice, inline: true }), pg === "settings" && /* @__PURE__ */ React.createElement(SettingsPage, { user, theme, setTheme, go: setPage, logout }), pg === "company" && /* @__PURE__ */ React.createElement(CompanyModal, { onClose: () => setPage("invoice"), currentUser: user, inline: true }), pg === "products" && /* @__PURE__ */ React.createElement(ProductMasterModal, { onClose: () => setPage("invoice"), inline: true, currentUser: user }), pg === "hsn" && /* @__PURE__ */ React.createElement(HSNModal, { onClose: () => setPage("invoice"), inline: true, searchQuery, currentUser: user }), pg === "terms" && canSee(user.role, "terms") && /* @__PURE__ */ React.createElement(TermsModal, { onClose: () => setPage("invoice"), inline: true, currentUser: user }), pg === "inventory" && canSee(user.role, "inventory") && /* @__PURE__ */ React.createElement(InventoryPage, { currentUser: user, initialTab: invView }), pg === "aging" && canSee(user.role, "aging") && /* @__PURE__ */ React.createElement(AgingReportPage, { initialTab: agingView }), pg === "bankrecon" && canSee(user.role, "bankrecon") && /* @__PURE__ */ React.createElement(BankReconPage, { currentUser: user }), pg === "salesview" && canSee(user.role, "salesview") && /* @__PURE__ */ React.createElement(SalesPage, { currentUser: user }), pg === "reports" && canSee(user.role, "reports") && /* @__PURE__ */ React.createElement(ReportsPage, { currentUser: user }), pg === "coa" && canSee(user.role, "reports") && /* @__PURE__ */ React.createElement(ChartOfAccountsPage, { isAdmin, currentUser: user }), pg === "journal" && canSee(user.role, "reports") && /* @__PURE__ */ React.createElement(JournalVouchersPage, { currentUser: user }), pg === "ledger" && canSee(user.role, "reports") && /* @__PURE__ */ React.createElement(GeneralLedgerPage, null), pg === "trialbalance" && canSee(user.role, "reports") && /* @__PURE__ */ React.createElement(TrialBalancePage, null), pg === "cashflow" && canSee(user.role, "reports") && /* @__PURE__ */ React.createElement(CashFlowRatiosPage, { currentUser: user }), pg === "pr_dashboard" && canSee(user.role, "reports") && /* @__PURE__ */ React.createElement(PayrollDashboard, { go: (p) => {
    setModal(null);
    setSearchQuery("");
    setPage(p);
  } }), pg === "pr_employees" && canSee(user.role, "reports") && /* @__PURE__ */ React.createElement(PayrollEmployees, { currentUser: user }), pg === "pr_payruns" && canSee(user.role, "reports") && /* @__PURE__ */ React.createElement(PayrollRuns, { currentUser: user }), pg === "pr_loans" && canSee(user.role, "reports") && /* @__PURE__ */ React.createElement(PayrollLoans, { currentUser: user }), pg === "pr_form16" && canSee(user.role, "reports") && /* @__PURE__ */ React.createElement(PayrollForm16, { currentUser: user }), pg === "pr_docs" && canSee(user.role, "reports") && /* @__PURE__ */ React.createElement(PayrollDocs, { currentUser: user }), pg === "pr_reports" && canSee(user.role, "reports") && /* @__PURE__ */ React.createElement(PayrollReports, { currentUser: user }), pg === "pr_settings" && canSee(user.role, "reports") && /* @__PURE__ */ React.createElement(PayrollSettings, { currentUser: user }), pg === "payrecv" && canSee(user.role, "reports") && /* @__PURE__ */ React.createElement(PaymentsRegisterPage, { kind: "recv" }), pg === "paymade" && canSee(user.role, "reports") && /* @__PURE__ */ React.createElement(PaymentsRegisterPage, { kind: "made" }), pg === "vendors" && canSee(user.role, "reports") && /* @__PURE__ */ React.createElement(VendorsMasterPage, { user, go: (p) => {
    setModal(null);
    setSearchQuery("");
    setPage(p);
  } }), pg === "statements" && canSee(user.role, "reports") && /* @__PURE__ */ React.createElement(StatementsPage, { currentUser: user }), pg === "gstfiling" && canSee(user.role, "reports") && /* @__PURE__ */ React.createElement(GstFilingPage, { go: (p) => {
    setModal(null);
    setSearchQuery("");
    setPage(p);
  } }), pg === "reportscenter" && canSee(user.role, "reports") && /* @__PURE__ */ React.createElement(ReportsCenterPage, { go: (p) => {
    setModal(null);
    setSearchQuery("");
    setPage(p);
  } }), pg === "salesorders" && canSee(user.role, "quotations") && /* @__PURE__ */ React.createElement(SalesOrdersPage, { currentUser: user }), pg === "vendorcredits" && canSee(user.role, "reports") && /* @__PURE__ */ React.createElement(VendorCreditsPage, { currentUser: user }), pg === "recbills" && canSee(user.role, "reports") && /* @__PURE__ */ React.createElement(RecurringBillsPage, { currentUser: user }), pg === "bankcard" && canSee(user.role, "reports") && /* @__PURE__ */ React.createElement(BankCardPage, { user, go: (p) => {
    setModal(null);
    setSearchQuery("");
    setPage(p);
  } }), pg === "bankoverview" && canSee(user.role, "reports") && /* @__PURE__ */ React.createElement(BankingOverviewPage, { go: (p) => {
    setModal(null);
    setSearchQuery("");
    setPage(p);
  } }), pg === "txnlock" && canSee(user.role, "reports") && /* @__PURE__ */ React.createElement(TransactionLockPage, { currentUser: user }), pg === "morereports" && canSee(user.role, "reports") && /* @__PURE__ */ React.createElement(MoreReportsPage, { go: (p) => {
    setModal(null);
    setSearchQuery("");
    setPage(p);
  } }), pg === "overview" && canSee(user.role, "reports") && /* @__PURE__ */ React.createElement(BusinessOverviewPage, { go: (p) => {
    setModal(null);
    setSearchQuery("");
    setPage(p);
  } }), pg === "ewaybill" && canSee(user.role, "reports") && /* @__PURE__ */ React.createElement(EwayBillPage, { currentUser: user }), pg === "timetrack" && canSee(user.role, "reports") && /* @__PURE__ */ React.createElement(TimeTrackingPage, { currentUser: user }), pg === "budget" && canSee(user.role, "reports") && /* @__PURE__ */ React.createElement(BudgetPage, { currentUser: user }), pg === "fixedassets" && canSee(user.role, "reports") && /* @__PURE__ */ React.createElement(FixedAssetsPage, { currentUser: user }), pg === "recjournal" && canSee(user.role, "reports") && /* @__PURE__ */ React.createElement(RecurringJournalsPage, { currentUser: user }), pg === "advances" && canSee(user.role, "reports") && /* @__PURE__ */ React.createElement(AdvanceApplicationPage, { currentUser: user }), pg === "fxpage" && canSee(user.role, "reports") && /* @__PURE__ */ React.createElement(FxPage, { currentUser: user }), pg === "quotations" && canSee(user.role, "quotations") && /* @__PURE__ */ React.createElement(QuotationsPage, { currentUser: user }), pg === "dc" && canSee(user.role, "dc") && /* @__PURE__ */ React.createElement(DeliveryChallanPage, { currentUser: user }), pg === "recurring" && canSee(user.role, "recurring") && /* @__PURE__ */ React.createElement(RecurringInvoicesPage, { currentUser: user }), pg === "reminders" && canSee(user.role, "reminders") && /* @__PURE__ */ React.createElement(RemindersPage, { currentUser: user }), pg === "admin" && isAdmin && /* @__PURE__ */ React.createElement(AdminPanel, { currentUser: user, onClose: () => setPage("invoice"), inline: true }))), modal === "po" && /* @__PURE__ */ React.createElement("div", { className: "overlay", onClick: (e) => e.target === e.currentTarget && setModal(null) }, /* @__PURE__ */ React.createElement("div", { className: "modal", style: { maxWidth: "min(1100px, 95vw)", width: "100%" } }, /* @__PURE__ */ React.createElement("div", { className: "modal-hdr" }, /* @__PURE__ */ React.createElement("span", { className: "modal-title" }, /* @__PURE__ */ React.createElement(Ic, { n: "cart", s: 20 }), " New Purchase Order"), /* @__PURE__ */ React.createElement("button", { className: "close-btn", onClick: () => setModal(null) }, /* @__PURE__ */ React.createElement(Ic, { n: "x" }))), /* @__PURE__ */ React.createElement("div", { className: "modal-body" }, /* @__PURE__ */ React.createElement(POForm, { key: poKey, currentUser: user, initial: loadedPO, onSave: () => {
    setModal(null);
    setLoadedPO(null);
  } })))), modal === "products" && /* @__PURE__ */ React.createElement(ProductMasterModal, { onClose: () => {
    setModal(null);
    setFormKey((k) => k + 1);
  }, currentUser: user })));
};
ReactDOM.createRoot(document.getElementById("root")).render(/* @__PURE__ */ React.createElement(App, null));
