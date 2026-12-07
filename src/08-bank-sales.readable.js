const xlsxDownload = (sheets, filename, fmt2 = "xlsx", meta = {}) => {
  proExport(fmt2, {
    title: sheets[0][0],
    period: meta.period || "",
    sheets: sheets.map(([name, aoa, cols]) => ({ name, aoa, cols, h0: true }))
  }, filename);
};
const TabBar = ({ tabs, value, onChange }) => /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 7, marginBottom: 16, flexWrap: "wrap" } }, tabs.map(([k, l, icon]) => /* @__PURE__ */ React.createElement(
  "button",
  {
    key: k,
    onClick: () => onChange(k),
    style: {
      padding: "7px 14px",
      borderRadius: 8,
      fontSize: 12,
      fontWeight: value === k ? 700 : 500,
      cursor: "pointer",
      display: "flex",
      alignItems: "center",
      gap: 6,
      border: `2px solid ${value === k ? "var(--primary)" : "var(--border2)"}`,
      background: value === k ? "var(--primary-bg)" : "transparent",
      color: value === k ? "var(--primary2)" : "var(--text2)"
    }
  },
  icon ? /* @__PURE__ */ React.createElement(Ic, { n: icon, s: 13 }) : null,
  l
)));
const Empty = ({ text }) => /* @__PURE__ */ React.createElement("div", { style: { textAlign: "center", padding: "44px", color: "var(--text3)" } }, text);
const th = { textAlign: "left", padding: "9px 12px", fontSize: 10, fontWeight: 700, color: "var(--text3)", textTransform: "uppercase", letterSpacing: "0.5px" };
const thR = { ...th, textAlign: "right" };
const thC = { ...th, textAlign: "center" };
const td = { padding: "9px 12px", fontSize: 12 };
const tdR = { ...td, textAlign: "right" };
const tdC = { ...td, textAlign: "center" };
const Wrap = ({ children, min }) => /* @__PURE__ */ React.createElement("div", { style: { border: "1px solid var(--border)", borderRadius: 10, overflow: "auto", maxHeight: "calc(100vh - 230px)" } }, /* @__PURE__ */ React.createElement("table", { style: { width: "100%", borderCollapse: "collapse", minWidth: min || 760 } }, children));
const HeadRow = ({ children }) => /* @__PURE__ */ React.createElement("thead", null, /* @__PURE__ */ React.createElement("tr", { style: { background: "var(--card2)", borderBottom: "2px solid var(--border2)", position: "sticky", top: 0, zIndex: 2 } }, children));
const InventoryPage = ({ inline = true, onClose, currentUser, initialTab }) => {
  const [products, setProducts] = useState(() => S.get(SK.PRODUCTS, []));
  const [log, setLog] = useState(() => S.get(SK.STOCK, []));
  const [tab, setTab] = useState(initialTab || "summary");
  useEffect(() => {
    if (initialTab && initialTab !== tab) setTab(initialTab);
  }, [initialTab]);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [q, setQ] = useState("");
  const [selProduct, setSelProduct] = useState("");
  const [adjFor, setAdjFor] = useState(null);
  const [adjQty, setAdjQty] = useState("");
  const [adjReason, setAdjReason] = useState("");
  const [expandedDoc, setExpandedDoc] = useState(null);
  const refresh = () => {
    setProducts(S.get(SK.PRODUCTS, []));
    setLog(S.get(SK.STOCK, []));
  };
  const tracked = products.filter((p) => p.trackStock);
  const inRange = (l) => (!from || (l.date || "") >= from) && (!to || (l.date || "") <= to);
  const moves = useMemo(() => [...log].filter(inRange).sort((a, b) => String((b.date || "") + (b.time || "")).localeCompare(String((a.date || "") + (a.time || "")))), [log, from, to]);
  const fifo = useMemo(() => buildFifoLayers(), [log, products]);
  const doAdjust = () => {
    const qv = parseFloat(adjQty);
    if (!adjFor || !qv) {
      toast.error("Enter a quantity (use a minus sign to reduce)");
      return;
    }
    adjustStock(adjFor, qv, adjReason || "Manual adjustment", "ADJ-" + today(), currentUser, { doc: "Adjustment" });
    rebuildStockBalances();
    refresh();
    setAdjFor(null);
    setAdjQty("");
    setAdjReason("");
    toast.success("Stock adjusted");
  };
  const rows = useMemo(() => tracked.map((p) => {
    const k = p.name.toLowerCase();
    const mine = log.filter((l) => String(l.product || "").toLowerCase() === k);
    const inP = mine.filter((l) => inRange(l) && l.qtyChange > 0);
    const outP = mine.filter((l) => inRange(l) && l.qtyChange < 0);
    const qtyIn = inP.reduce((t, l) => t + l.qtyChange, 0);
    const qtyOut = outP.reduce((t, l) => t - l.qtyChange, 0);
    const valIn = inP.reduce((t, l) => t + (Number(l.value) || 0), 0);
    const valOut = outP.reduce((t, l) => t + (Number(l.value) || 0), 0);
    const closing = Number(p.currentStock || 0);
    const after = log.filter((l) => String(l.product || "").toLowerCase() === k && to && (l.date || "") > to).reduce((t, l) => t + (Number(l.qtyChange) || 0), 0);
    const closingAt = closing - after;
    const opening = closingAt - qtyIn + qtyOut;
    const layers = fifo[p.name] && fifo[p.name].layers || [];
    const stockValue = layers.reduce((t, l) => t + l.qty * l.rate, 0);
    const avgRate = closing > 0 ? stockValue / closing : Number(p.rate) || 0;
    const lastMove = mine.length ? mine.map((l) => l.date).sort().slice(-1)[0] : "";
    return {
      p,
      opening,
      qtyIn,
      qtyOut,
      valIn,
      valOut,
      closing: closingAt,
      liveClosing: closing,
      stockValue,
      avgRate,
      lastMove,
      low: closing <= Number(p.reorderLevel || 0)
    };
  }).filter((r) => !q || r.p.name.toLowerCase().includes(q.toLowerCase())), [tracked, log, from, to, q, fifo]);
  const lowStock = rows.filter((r) => r.low);
  const totalStockValue = rows.reduce((t, r) => t + r.stockValue, 0);
  const totalUnits = rows.reduce((t, r) => t + r.liveClosing, 0);
  const byDoc = useMemo(() => {
    const m = {};
    moves.forEach((l) => {
      const key = (l.doc || "Other") + "||" + (l.ref || "\u2014");
      if (!m[key]) m[key] = {
        doc: l.doc || "Other",
        ref: l.ref || "\u2014",
        date: l.date,
        party: l.party || "",
        qtyIn: 0,
        qtyOut: 0,
        valIn: 0,
        valOut: 0,
        lines: []
      };
      const e = m[key];
      if (l.qtyChange > 0) {
        e.qtyIn += l.qtyChange;
        e.valIn += Number(l.value) || 0;
      } else {
        e.qtyOut += -l.qtyChange;
        e.valOut += Number(l.value) || 0;
      }
      if ((l.date || "") < (e.date || "zzzz")) e.date = l.date;
      if (!e.party && l.party) e.party = l.party;
      e.lines.push(l);
    });
    return Object.values(m).sort((a, b) => String(b.date).localeCompare(String(a.date))).filter((d) => !q || (d.ref + " " + d.party + " " + d.doc).toLowerCase().includes(q.toLowerCase()));
  }, [moves, q]);
  const salesDocs = byDoc.filter((d) => d.doc === "Sale" || d.doc === "Sales Return");
  const purchDocs = byDoc.filter((d) => d.doc === "Purchase" || d.doc === "Purchase Return");
  const ageRows = useMemo(() => {
    const td2 = today();
    return Object.entries(fifo).map(([name, { product, layers }]) => {
      const b = { a0: 0, a1: 0, a2: 0, a3: 0, a4: 0 }, bv = { a0: 0, a1: 0, a2: 0, a3: 0, a4: 0 };
      let oldest = null;
      layers.forEach((l) => {
        const age = l.date ? Math.max(0, daysBetween(l.date, td2)) : 0;
        const bk = INV_AGE_BUCKETS.find((x) => x.test(age)) || INV_AGE_BUCKETS[0];
        b[bk.key] += l.qty;
        bv[bk.key] += l.qty * l.rate;
        if (oldest === null || age > oldest) oldest = age;
      });
      const qty = layers.reduce((t, l) => t + l.qty, 0);
      const val = layers.reduce((t, l) => t + l.qty * l.rate, 0);
      return { name, product, layers, b, bv, qty, val, oldest: oldest || 0 };
    }).filter((r) => r.qty > 0).filter((r) => !q || r.name.toLowerCase().includes(q.toLowerCase())).sort((a, b) => b.oldest - a.oldest);
  }, [fifo, q]);
  const ageTotals = INV_AGE_BUCKETS.reduce((acc, bk) => {
    acc[bk.key] = { qty: ageRows.reduce((t, r) => t + r.b[bk.key], 0), val: ageRows.reduce((t, r) => t + r.bv[bk.key], 0) };
    return acc;
  }, {});
  const slow = rows.filter((r) => r.liveClosing > 0).map((r) => ({ ...r, idle: r.lastMove ? daysBetween(r.lastMove, today()) : 9999 })).filter((r) => r.idle >= 60).sort((a, b) => b.idle - a.idle);
  const expSummary = (fmt2 = "xlsx") => xlsxDownload(
    [[
      "Stock Summary",
      [
        ["Product", "Unit", "HSN", "Opening", "Qty In", "Qty Out", "Closing", "Avg Rate (Rs.)", "Stock Value (Rs.)", "Reorder Level", "Status"],
        ...rows.map((r) => [
          r.p.name,
          r.p.unit || "",
          r.p.hsnCode || "",
          r.opening,
          r.qtyIn,
          r.qtyOut,
          r.closing,
          r.avgRate.toFixed(2),
          r.stockValue.toFixed(2),
          r.p.reorderLevel || 0,
          r.low ? "LOW STOCK" : "OK"
        ]),
        ["TOTAL", "", "", "", "", "", "", "", totalStockValue.toFixed(2), "", ""]
      ],
      [{ wch: 30 }, { wch: 8 }, { wch: 12 }, { wch: 10 }, { wch: 10 }, { wch: 10 }, { wch: 10 }, { wch: 14 }, { wch: 16 }, { wch: 14 }, { wch: 12 }]
    ]],
    `Stock_Summary_${today()}.xlsx`,
    fmt2
  );
  const expLedger = (fmt2 = "xlsx") => xlsxDownload(
    [[
      "Stock Ledger",
      [
        ["Date", "Time", "Product", "Direction", "Document", "Ref No", "Party", "Qty", "Rate (Rs.)", "Value (Rs.)", "Balance", "Reason", "User"],
        ...moves.map((l) => [
          l.date,
          l.time || "",
          l.product,
          l.dir || (l.qtyChange > 0 ? "IN" : "OUT"),
          l.doc || "",
          l.ref || "",
          l.party || "",
          l.qtyChange,
          Number(l.rate || 0).toFixed(2),
          Number(l.value || 0).toFixed(2),
          l.balanceAfter,
          l.reason || "",
          l.user || ""
        ])
      ],
      [{ wch: 12 }, { wch: 9 }, { wch: 28 }, { wch: 9 }, { wch: 14 }, { wch: 16 }, { wch: 22 }, { wch: 9 }, { wch: 12 }, { wch: 14 }, { wch: 10 }, { wch: 24 }, { wch: 16 }]
    ]],
    `Stock_Ledger_${today()}.xlsx`,
    fmt2
  );
  const expAgeing = (fmt2 = "xlsx") => xlsxDownload(
    [[
      "Inventory Ageing",
      [
        [
          "Product",
          "Unit",
          "Qty on Hand",
          "Stock Value (Rs.)",
          "Oldest Stock (Days)",
          ...INV_AGE_BUCKETS.flatMap((b) => [b.label + " Qty", b.label + " Value (Rs.)"])
        ],
        ...ageRows.map((r) => [
          r.name,
          r.product.unit || "",
          r.qty,
          r.val.toFixed(2),
          r.oldest,
          ...INV_AGE_BUCKETS.flatMap((b) => [r.b[b.key], r.bv[b.key].toFixed(2)])
        ]),
        [
          "TOTAL",
          "",
          ageRows.reduce((t, r) => t + r.qty, 0),
          ageRows.reduce((t, r) => t + r.val, 0).toFixed(2),
          "",
          ...INV_AGE_BUCKETS.flatMap((b) => [ageTotals[b.key].qty, ageTotals[b.key].val.toFixed(2)])
        ]
      ]
    ]],
    `Inventory_Ageing_${today()}.xlsx`,
    fmt2
  );
  const expDocs = (list, label, fmt2 = "xlsx") => xlsxDownload(
    [
      [
        label,
        [
          ["Date", "Document Type", "Ref / Bill No", "Party", "Qty In", "Qty Out", "Net Qty", "Value In (Rs.)", "Value Out (Rs.)", "Line Items"],
          ...list.map((d) => [
            d.date,
            d.doc,
            d.ref,
            d.party,
            d.qtyIn,
            d.qtyOut,
            d.qtyIn - d.qtyOut,
            d.valIn.toFixed(2),
            d.valOut.toFixed(2),
            d.lines.length
          ])
        ],
        [{ wch: 12 }, { wch: 14 }, { wch: 20 }, { wch: 26 }, { wch: 9 }, { wch: 9 }, { wch: 9 }, { wch: 14 }, { wch: 14 }, { wch: 10 }]
      ],
      [
        "Line Detail",
        [
          ["Date", "Ref", "Document", "Party", "Product", "Qty", "Rate (Rs.)", "Value (Rs.)", "Balance After"],
          ...list.flatMap((d) => d.lines.map((l) => [
            l.date,
            d.ref,
            d.doc,
            d.party,
            l.product,
            l.qtyChange,
            Number(l.rate || 0).toFixed(2),
            Number(l.value || 0).toFixed(2),
            l.balanceAfter
          ]))
        ]
      ]
    ],
    `${label.replace(/ /g, "_")}_${today()}.xlsx`,
    fmt2
  );
  const renderFilters = (showProduct) => /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, marginBottom: 12, flexWrap: "wrap", alignItems: "flex-end" } }, /* @__PURE__ */ React.createElement("div", { style: { position: "relative", flex: 1, minWidth: 180 } }, /* @__PURE__ */ React.createElement("span", { style: { position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--text3)", zIndex: 1 } }, /* @__PURE__ */ React.createElement(Ic, { n: "search", s: 14 })), /* @__PURE__ */ React.createElement("input", { className: "field-input", value: q, onChange: (e) => setQ(e.target.value), placeholder: "Search...", style: { paddingLeft: 38, width: "100%" } })), showProduct && /* @__PURE__ */ React.createElement(SearchSelect, { value: selProduct, onChange: setSelProduct, style: { width: 240 }, placeholder: "\u2014 Select a product \u2014", options: [{ value: "", label: "\u2014 Select a product \u2014" }, ...tracked.map((p) => ({ value: p.name, label: p.name }))] }), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10, color: "var(--text3)", marginBottom: 3 } }, "From"), /* @__PURE__ */ React.createElement("input", { type: "date", className: "field-input", value: from, onChange: (e) => setFrom(e.target.value), style: { width: 150 } })), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10, color: "var(--text3)", marginBottom: 3 } }, "To"), /* @__PURE__ */ React.createElement("input", { type: "date", className: "field-input", value: to, onChange: (e) => setTo(e.target.value), style: { width: 150 } })), (from || to || q) && /* @__PURE__ */ React.createElement("button", { className: "btn btn-sm btn-outline", onClick: () => {
    setFrom("");
    setTo("");
    setQ("");
  } }, "Clear"));
  const TABS = [
    ["summary", "Stock Summary", "package"],
    ["ageing", "Inventory Ageing", "clock"],
    ["product", "Product-wise Movement", "chart"],
    ["purchdoc", "Bill-wise (Purchases)", "cart"],
    ["salesdoc", "Invoice-wise (Sales)", "receipt"],
    ["alldoc", "All Documents In / Out", "file"],
    ["valuation", "Valuation & Slow Moving", "dollar"],
    ["log", "Full Stock Ledger", "list"]
  ];
  return /* @__PURE__ */ React.createElement("div", { className: inline ? "inline-card" : "overlay" }, /* @__PURE__ */ React.createElement("div", { className: inline ? "inline-card-inner" : "modal" }, !inline && /* @__PURE__ */ React.createElement("div", { className: "modal-hdr" }, /* @__PURE__ */ React.createElement("span", { className: "modal-title" }, /* @__PURE__ */ React.createElement(Ic, { n: "package", s: 18 }), " Inventory"), /* @__PURE__ */ React.createElement("button", { className: "close-btn", onClick: onClose }, /* @__PURE__ */ React.createElement(Ic, { n: "x" }))), /* @__PURE__ */ React.createElement("div", { className: "modal-body" }, /* @__PURE__ */ React.createElement("div", { className: "g4", style: { marginBottom: 12 } }, /* @__PURE__ */ React.createElement("div", { className: "stat-card" }, /* @__PURE__ */ React.createElement("div", { className: "stat-val", style: { fontSize: 16 } }, tracked.length), /* @__PURE__ */ React.createElement("div", { className: "stat-lbl" }, "Tracked Items")), /* @__PURE__ */ React.createElement("div", { className: "stat-card" }, /* @__PURE__ */ React.createElement("div", { className: "stat-val", style: { fontSize: 16, color: "var(--blue)" } }, totalUnits.toLocaleString("en-IN")), /* @__PURE__ */ React.createElement("div", { className: "stat-lbl" }, "Units on Hand")), /* @__PURE__ */ React.createElement("div", { className: "stat-card" }, /* @__PURE__ */ React.createElement("div", { className: "stat-val", style: { fontSize: 16, color: "var(--green)" } }, fmt(totalStockValue)), /* @__PURE__ */ React.createElement("div", { className: "stat-lbl" }, "Stock Value (FIFO)")), /* @__PURE__ */ React.createElement("div", { className: "stat-card", style: { borderLeft: `3px solid ${lowStock.length ? "var(--red)" : "var(--green)"}` } }, /* @__PURE__ */ React.createElement("div", { className: "stat-val", style: { fontSize: 16, color: lowStock.length ? "var(--red)" : "var(--green)" } }, lowStock.length), /* @__PURE__ */ React.createElement("div", { className: "stat-lbl" }, "Below Reorder Level"))), lowStock.length > 0 && /* @__PURE__ */ React.createElement("div", { className: "card", style: { marginBottom: 12, borderColor: "var(--red)", background: "rgba(248,81,73,0.06)" } }, /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 700, color: "var(--red)", marginBottom: 5, fontSize: 13, display: "flex", alignItems: "center", gap: 6 } }, /* @__PURE__ */ React.createElement(Ic, { n: "alert", s: 13 }), " ", lowStock.length, " item", lowStock.length > 1 ? "s" : "", " at or below reorder level \u2014 time to raise a PO"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "var(--text2)" } }, lowStock.map((r) => `${r.p.name} (${r.liveClosing})`).join(" \xB7 "))), tab === "summary" && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 10, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("div", { style: { flex: 1, minWidth: 280 } }, renderFilters()), /* @__PURE__ */ React.createElement("div", { style: { marginBottom: 12 } }, /* @__PURE__ */ React.createElement(ExportMenu, { onExport: (f) => expSummary(f) }))), rows.length === 0 ? /* @__PURE__ */ React.createElement(Empty, { text: 'No stock-tracked items yet. Record a purchase, or tick "Track inventory" on a product in Product Master.' }) : /* @__PURE__ */ React.createElement(Wrap, { min: 920 }, /* @__PURE__ */ React.createElement(HeadRow, null, /* @__PURE__ */ React.createElement("th", { style: th }, "Product"), /* @__PURE__ */ React.createElement("th", { style: thC }, "Unit"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Opening"), /* @__PURE__ */ React.createElement("th", { style: thR }, "In"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Out"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Closing"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Avg Rate"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Stock Value"), /* @__PURE__ */ React.createElement("th", { style: thC }, "Reorder"), /* @__PURE__ */ React.createElement("th", { style: thC }, "Adjust")), /* @__PURE__ */ React.createElement("tbody", null, rows.map((r, i) => /* @__PURE__ */ React.createElement("tr", { key: i, style: { borderBottom: "1px solid var(--border)" } }, /* @__PURE__ */ React.createElement("td", { style: { ...td, fontWeight: 600 } }, r.p.name, r.p.autoCreated && /* @__PURE__ */ React.createElement("span", { style: { fontSize: 9, color: "var(--gold)", marginLeft: 6 } }, "auto")), /* @__PURE__ */ React.createElement("td", { style: { ...tdC, color: "var(--text3)" } }, r.p.unit || "\u2014"), /* @__PURE__ */ React.createElement("td", { style: tdR }, r.opening), /* @__PURE__ */ React.createElement("td", { style: { ...tdR, color: "var(--green)", fontWeight: 600 } }, r.qtyIn ? "+" + r.qtyIn : "\u2014"), /* @__PURE__ */ React.createElement("td", { style: { ...tdR, color: "var(--red)", fontWeight: 600 } }, r.qtyOut ? "-" + r.qtyOut : "\u2014"), /* @__PURE__ */ React.createElement("td", { style: tdR }, /* @__PURE__ */ React.createElement("span", { className: `badge ${r.low ? "badge-red" : "badge-green"}` }, r.closing)), /* @__PURE__ */ React.createElement("td", { style: { ...tdR, color: "var(--text2)" } }, fmt(r.avgRate)), /* @__PURE__ */ React.createElement("td", { style: { ...tdR, fontWeight: 700 } }, fmt(r.stockValue)), /* @__PURE__ */ React.createElement("td", { style: { ...tdC, color: "var(--text3)" } }, r.p.reorderLevel || 0), /* @__PURE__ */ React.createElement("td", { style: tdC }, adjFor === r.p.name ? /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 4, justifyContent: "center" } }, /* @__PURE__ */ React.createElement(
    "input",
    {
      type: "number",
      className: "field-input",
      style: { width: 64, padding: "4px 6px" },
      value: adjQty,
      onChange: (e) => setAdjQty(e.target.value),
      placeholder: "\xB1qty"
    }
  ), /* @__PURE__ */ React.createElement(
    "input",
    {
      className: "field-input",
      style: { width: 96, padding: "4px 6px" },
      value: adjReason,
      onChange: (e) => setAdjReason(e.target.value),
      placeholder: "reason"
    }
  ), /* @__PURE__ */ React.createElement("button", { className: "btn btn-sm btn-primary", onClick: doAdjust }, "OK")) : /* @__PURE__ */ React.createElement("button", { className: "btn btn-sm btn-outline", onClick: () => setAdjFor(r.p.name) }, "Adjust"))))), /* @__PURE__ */ React.createElement("tfoot", null, /* @__PURE__ */ React.createElement("tr", { style: { borderTop: "2px solid var(--border2)", fontWeight: 700, background: "var(--card2)" } }, /* @__PURE__ */ React.createElement("td", { style: td, colSpan: 3 }, "Total"), /* @__PURE__ */ React.createElement("td", { style: { ...tdR, color: "var(--green)" } }, "+", rows.reduce((t, r) => t + r.qtyIn, 0)), /* @__PURE__ */ React.createElement("td", { style: { ...tdR, color: "var(--red)" } }, "-", rows.reduce((t, r) => t + r.qtyOut, 0)), /* @__PURE__ */ React.createElement("td", { style: tdR }, rows.reduce((t, r) => t + r.closing, 0)), /* @__PURE__ */ React.createElement("td", { style: tdR }), /* @__PURE__ */ React.createElement("td", { style: { ...tdR, color: "var(--primary2)" } }, fmt(totalStockValue)), /* @__PURE__ */ React.createElement("td", { colSpan: 2 }))))), tab === "ageing" && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 12, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "var(--text2)", flex: 1, minWidth: 260 } }, "How long the stock you are still holding has been sitting there. Calculated FIFO \u2014 the oldest purchase layer is treated as the first one sold, so what remains is genuinely your slowest stock."), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement(ExportMenu, { onExport: (f) => expAgeing(f) }))), /* @__PURE__ */ React.createElement("div", { className: "g4", style: { marginBottom: 12, gridTemplateColumns: "repeat(5,1fr)" } }, INV_AGE_BUCKETS.map((b, i) => /* @__PURE__ */ React.createElement("div", { key: b.key, className: "stat-card", style: { borderLeft: `3px solid ${["var(--green)", "var(--blue)", "var(--gold)", "#FB923C", "var(--red)"][i]}` } }, /* @__PURE__ */ React.createElement("div", { className: "stat-val", style: { fontSize: 15 } }, fmt(ageTotals[b.key].val)), /* @__PURE__ */ React.createElement("div", { className: "stat-lbl" }, b.label, " \xB7 ", ageTotals[b.key].qty, " units")))), /* @__PURE__ */ React.createElement("input", { className: "field-input", value: q, onChange: (e) => setQ(e.target.value), placeholder: "Search product...", style: { marginBottom: 12, maxWidth: 280 } }), ageRows.length === 0 ? /* @__PURE__ */ React.createElement(Empty, { text: "Nothing in stock to age right now." }) : /* @__PURE__ */ React.createElement(Wrap, { min: 980 }, /* @__PURE__ */ React.createElement(HeadRow, null, /* @__PURE__ */ React.createElement("th", { style: th }, "Product"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Qty on Hand"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Value"), INV_AGE_BUCKETS.map((b) => /* @__PURE__ */ React.createElement("th", { key: b.key, style: thR }, b.label)), /* @__PURE__ */ React.createElement("th", { style: thC }, "Oldest")), /* @__PURE__ */ React.createElement("tbody", null, ageRows.map((r, i) => /* @__PURE__ */ React.createElement("tr", { key: i, style: { borderBottom: "1px solid var(--border)" } }, /* @__PURE__ */ React.createElement("td", { style: { ...td, fontWeight: 600 } }, r.name), /* @__PURE__ */ React.createElement("td", { style: tdR }, r.qty), /* @__PURE__ */ React.createElement("td", { style: { ...tdR, fontWeight: 700 } }, fmt(r.val)), INV_AGE_BUCKETS.map((b, bi) => /* @__PURE__ */ React.createElement("td", { key: b.key, style: { ...tdR, color: r.b[b.key] > 0 ? bi >= 3 ? "var(--red)" : "var(--text)" : "var(--text3)" } }, r.b[b.key] > 0 ? /* @__PURE__ */ React.createElement(React.Fragment, null, r.b[b.key], /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10, color: "var(--text3)" } }, fmt(r.bv[b.key]))) : "\u2014")), /* @__PURE__ */ React.createElement("td", { style: { ...tdC, fontWeight: 700, color: r.oldest > 180 ? "var(--red)" : r.oldest > 90 ? "var(--gold)" : "var(--text2)" } }, r.oldest, "d")))), /* @__PURE__ */ React.createElement("tfoot", null, /* @__PURE__ */ React.createElement("tr", { style: { borderTop: "2px solid var(--border2)", fontWeight: 700, background: "var(--card2)" } }, /* @__PURE__ */ React.createElement("td", { style: td }, "Grand Total"), /* @__PURE__ */ React.createElement("td", { style: tdR }, ageRows.reduce((t, r) => t + r.qty, 0)), /* @__PURE__ */ React.createElement("td", { style: { ...tdR, color: "var(--primary2)" } }, fmt(ageRows.reduce((t, r) => t + r.val, 0))), INV_AGE_BUCKETS.map((b) => /* @__PURE__ */ React.createElement("td", { key: b.key, style: tdR }, ageTotals[b.key].qty, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10, fontWeight: 400, color: "var(--text3)" } }, fmt(ageTotals[b.key].val)))), /* @__PURE__ */ React.createElement("td", null))))), tab === "product" && /* @__PURE__ */ React.createElement(React.Fragment, null, renderFilters(true), !selProduct ? /* @__PURE__ */ React.createElement(Empty, { text: "Pick a product above to see every movement in and out, with a running balance." }) : (() => {
    const lines = [...log].filter((l) => String(l.product || "").toLowerCase() === selProduct.toLowerCase() && inRange(l)).sort((a, b) => String((a.date || "") + (a.time || "")).localeCompare(String((b.date || "") + (b.time || ""))));
    const tin = lines.filter((l) => l.qtyChange > 0).reduce((t, l) => t + l.qtyChange, 0);
    const tout = lines.filter((l) => l.qtyChange < 0).reduce((t, l) => t - l.qtyChange, 0);
    const prod = tracked.find((p) => p.name === selProduct);
    const lay = fifo[selProduct] && fifo[selProduct].layers || [];
    return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: "g4", style: { marginBottom: 12 } }, /* @__PURE__ */ React.createElement("div", { className: "stat-card" }, /* @__PURE__ */ React.createElement("div", { className: "stat-val", style: { fontSize: 16, color: "var(--green)" } }, "+", tin), /* @__PURE__ */ React.createElement("div", { className: "stat-lbl" }, "Total In")), /* @__PURE__ */ React.createElement("div", { className: "stat-card" }, /* @__PURE__ */ React.createElement("div", { className: "stat-val", style: { fontSize: 16, color: "var(--red)" } }, "-", tout), /* @__PURE__ */ React.createElement("div", { className: "stat-lbl" }, "Total Out")), /* @__PURE__ */ React.createElement("div", { className: "stat-card" }, /* @__PURE__ */ React.createElement("div", { className: "stat-val", style: { fontSize: 16 } }, prod ? prod.currentStock || 0 : 0), /* @__PURE__ */ React.createElement("div", { className: "stat-lbl" }, "Stock on Hand")), /* @__PURE__ */ React.createElement("div", { className: "stat-card" }, /* @__PURE__ */ React.createElement("div", { className: "stat-val", style: { fontSize: 16, color: "var(--primary2)" } }, fmt(lay.reduce((t, l) => t + l.qty * l.rate, 0))), /* @__PURE__ */ React.createElement("div", { className: "stat-lbl" }, "Current Value"))), lines.length === 0 ? /* @__PURE__ */ React.createElement(Empty, { text: "No movements for this product in the selected period." }) : /* @__PURE__ */ React.createElement(Wrap, { min: 900 }, /* @__PURE__ */ React.createElement(HeadRow, null, /* @__PURE__ */ React.createElement("th", { style: th }, "Date"), /* @__PURE__ */ React.createElement("th", { style: thC }, "Type"), /* @__PURE__ */ React.createElement("th", { style: th }, "Document"), /* @__PURE__ */ React.createElement("th", { style: th }, "Ref No"), /* @__PURE__ */ React.createElement("th", { style: th }, "Party"), /* @__PURE__ */ React.createElement("th", { style: thR }, "In"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Out"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Rate"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Value"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Balance")), /* @__PURE__ */ React.createElement("tbody", null, lines.map((l, i) => /* @__PURE__ */ React.createElement("tr", { key: i, style: { borderBottom: "1px solid var(--border)" } }, /* @__PURE__ */ React.createElement("td", { style: { ...td, color: "var(--text2)" } }, fmtDate(l.date)), /* @__PURE__ */ React.createElement("td", { style: tdC }, /* @__PURE__ */ React.createElement("span", { className: `badge ${l.qtyChange > 0 ? "badge-green" : "badge-red"}` }, l.qtyChange > 0 ? "IN" : "OUT")), /* @__PURE__ */ React.createElement("td", { style: td }, l.doc || l.reason), /* @__PURE__ */ React.createElement("td", { style: { ...td, fontFamily: "monospace", color: "var(--text2)" } }, l.ref || "\u2014"), /* @__PURE__ */ React.createElement("td", { style: { ...td, color: "var(--text2)" } }, l.party || "\u2014"), /* @__PURE__ */ React.createElement("td", { style: { ...tdR, color: "var(--green)", fontWeight: 600 } }, l.qtyChange > 0 ? l.qtyChange : "\u2014"), /* @__PURE__ */ React.createElement("td", { style: { ...tdR, color: "var(--red)", fontWeight: 600 } }, l.qtyChange < 0 ? -l.qtyChange : "\u2014"), /* @__PURE__ */ React.createElement("td", { style: tdR }, fmt(l.rate)), /* @__PURE__ */ React.createElement("td", { style: tdR }, fmt(l.value)), /* @__PURE__ */ React.createElement("td", { style: { ...tdR, fontWeight: 700 } }, l.balanceAfter))))), lay.length > 0 && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, fontWeight: 700, margin: "16px 0 8px", display: "flex", alignItems: "center", gap: 6 } }, /* @__PURE__ */ React.createElement(Ic, { n: "clock", s: 13 }), " Stock still on hand, by purchase layer (FIFO)"), /* @__PURE__ */ React.createElement(Wrap, { min: 620 }, /* @__PURE__ */ React.createElement(HeadRow, null, /* @__PURE__ */ React.createElement("th", { style: th }, "Received On"), /* @__PURE__ */ React.createElement("th", { style: th }, "From Bill"), /* @__PURE__ */ React.createElement("th", { style: th }, "Vendor"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Qty Left"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Rate"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Value"), /* @__PURE__ */ React.createElement("th", { style: thC }, "Age")), /* @__PURE__ */ React.createElement("tbody", null, lay.map((l, i) => {
      const age = l.date ? Math.max(0, daysBetween(l.date, today())) : 0;
      return /* @__PURE__ */ React.createElement("tr", { key: i, style: { borderBottom: "1px solid var(--border)" } }, /* @__PURE__ */ React.createElement("td", { style: td }, fmtDate(l.date) || "\u2014"), /* @__PURE__ */ React.createElement("td", { style: { ...td, fontFamily: "monospace", color: "var(--text2)" } }, l.ref || "\u2014"), /* @__PURE__ */ React.createElement("td", { style: { ...td, color: "var(--text2)" } }, l.party || "\u2014"), /* @__PURE__ */ React.createElement("td", { style: { ...tdR, fontWeight: 700 } }, l.qty), /* @__PURE__ */ React.createElement("td", { style: tdR }, fmt(l.rate)), /* @__PURE__ */ React.createElement("td", { style: { ...tdR, fontWeight: 700 } }, fmt(l.qty * l.rate)), /* @__PURE__ */ React.createElement("td", { style: { ...tdC, color: age > 180 ? "var(--red)" : age > 90 ? "var(--gold)" : "var(--text2)", fontWeight: 700 } }, age, "d"));
    })))));
  })()), (tab === "purchdoc" || tab === "salesdoc" || tab === "alldoc") && (() => {
    const list = tab === "purchdoc" ? purchDocs : tab === "salesdoc" ? salesDocs : byDoc;
    const label = tab === "purchdoc" ? "Bill-wise Inventory In" : tab === "salesdoc" ? "Invoice-wise Inventory Out" : "Document-wise Inventory Movement";
    return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 10, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("div", { style: { flex: 1, minWidth: 280 } }, renderFilters()), /* @__PURE__ */ React.createElement("div", { style: { marginBottom: 12 } }, /* @__PURE__ */ React.createElement(ExportMenu, { onExport: (f) => expDocs(list, label, f) }))), list.length === 0 ? /* @__PURE__ */ React.createElement(Empty, { text: "No inventory movements found for this view." }) : /* @__PURE__ */ React.createElement(Wrap, { min: 900 }, /* @__PURE__ */ React.createElement(HeadRow, null, /* @__PURE__ */ React.createElement("th", { style: th }, "Date"), /* @__PURE__ */ React.createElement("th", { style: thC }, "Type"), /* @__PURE__ */ React.createElement("th", { style: th }, "Ref / Bill No"), /* @__PURE__ */ React.createElement("th", { style: th }, "Party"), /* @__PURE__ */ React.createElement("th", { style: thC }, "Lines"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Qty In"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Qty Out"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Value In"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Value Out")), /* @__PURE__ */ React.createElement("tbody", null, list.map((d, i) => {
      const key = d.doc + d.ref;
      const open = expandedDoc === key;
      return /* @__PURE__ */ React.createElement(React.Fragment, { key: i }, /* @__PURE__ */ React.createElement("tr", { style: { borderBottom: "1px solid var(--border)", cursor: "pointer" }, onClick: () => setExpandedDoc(open ? null : key) }, /* @__PURE__ */ React.createElement("td", { style: { ...td, color: "var(--text2)" } }, fmtDate(d.date)), /* @__PURE__ */ React.createElement("td", { style: tdC }, /* @__PURE__ */ React.createElement("span", { className: "badge", style: {
        background: d.qtyIn >= d.qtyOut ? "rgba(63,185,80,0.12)" : "rgba(248,81,73,0.12)",
        color: d.qtyIn >= d.qtyOut ? "var(--green)" : "var(--red)"
      } }, d.doc)), /* @__PURE__ */ React.createElement("td", { style: { ...td, fontFamily: "monospace", fontWeight: 600 } }, d.ref), /* @__PURE__ */ React.createElement("td", { style: { ...td, color: "var(--text2)" } }, d.party || "\u2014"), /* @__PURE__ */ React.createElement("td", { style: { ...tdC, color: "var(--text3)" } }, d.lines.length), /* @__PURE__ */ React.createElement("td", { style: { ...tdR, color: "var(--green)", fontWeight: 700 } }, d.qtyIn ? "+" + d.qtyIn : "\u2014"), /* @__PURE__ */ React.createElement("td", { style: { ...tdR, color: "var(--red)", fontWeight: 700 } }, d.qtyOut ? "-" + d.qtyOut : "\u2014"), /* @__PURE__ */ React.createElement("td", { style: tdR }, d.valIn ? fmt(d.valIn) : "\u2014"), /* @__PURE__ */ React.createElement("td", { style: tdR }, d.valOut ? fmt(d.valOut) : "\u2014")), open && /* @__PURE__ */ React.createElement("tr", null, /* @__PURE__ */ React.createElement("td", { colSpan: 9, style: { padding: 0, background: "var(--card2)" } }, /* @__PURE__ */ React.createElement("table", { style: { width: "100%", borderCollapse: "collapse" } }, /* @__PURE__ */ React.createElement("thead", null, /* @__PURE__ */ React.createElement("tr", null, /* @__PURE__ */ React.createElement("th", { style: th }, "Product"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Qty"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Rate"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Value"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Balance After"), /* @__PURE__ */ React.createElement("th", { style: th }, "Reason"))), /* @__PURE__ */ React.createElement("tbody", null, d.lines.map((l, k) => /* @__PURE__ */ React.createElement("tr", { key: k, style: { borderTop: "1px solid var(--border)" } }, /* @__PURE__ */ React.createElement("td", { style: { ...td, fontWeight: 600 } }, l.product), /* @__PURE__ */ React.createElement("td", { style: { ...tdR, color: l.qtyChange > 0 ? "var(--green)" : "var(--red)", fontWeight: 700 } }, l.qtyChange > 0 ? "+" : "", l.qtyChange), /* @__PURE__ */ React.createElement("td", { style: tdR }, fmt(l.rate)), /* @__PURE__ */ React.createElement("td", { style: tdR }, fmt(l.value)), /* @__PURE__ */ React.createElement("td", { style: tdR }, l.balanceAfter), /* @__PURE__ */ React.createElement("td", { style: { ...td, color: "var(--text3)" } }, l.reason || "\u2014"))))))));
    })), /* @__PURE__ */ React.createElement("tfoot", null, /* @__PURE__ */ React.createElement("tr", { style: { borderTop: "2px solid var(--border2)", fontWeight: 700, background: "var(--card2)" } }, /* @__PURE__ */ React.createElement("td", { style: td, colSpan: 5 }, "Total \u2014 ", list.length, " document(s)"), /* @__PURE__ */ React.createElement("td", { style: { ...tdR, color: "var(--green)" } }, "+", list.reduce((t, d) => t + d.qtyIn, 0)), /* @__PURE__ */ React.createElement("td", { style: { ...tdR, color: "var(--red)" } }, "-", list.reduce((t, d) => t + d.qtyOut, 0)), /* @__PURE__ */ React.createElement("td", { style: tdR }, fmt(list.reduce((t, d) => t + d.valIn, 0))), /* @__PURE__ */ React.createElement("td", { style: tdR }, fmt(list.reduce((t, d) => t + d.valOut, 0)))))));
  })(), tab === "valuation" && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, gap: 10, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "var(--text2)", flex: 1, minWidth: 260 } }, "Closing stock valued at FIFO cost, plus anything that has not moved in 60 days or more \u2014 money sitting on a shelf."), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement(ExportMenu, { onExport: (f) => expSummary(f) }))), /* @__PURE__ */ React.createElement(Wrap, { min: 720 }, /* @__PURE__ */ React.createElement(HeadRow, null, /* @__PURE__ */ React.createElement("th", { style: th }, "Product"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Qty"), /* @__PURE__ */ React.createElement("th", { style: thR }, "FIFO Value"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Avg Cost"), /* @__PURE__ */ React.createElement("th", { style: thR }, "% of Stock Value")), /* @__PURE__ */ React.createElement("tbody", null, rows.filter((r) => r.liveClosing > 0).sort((a, b) => b.stockValue - a.stockValue).map((r, i) => /* @__PURE__ */ React.createElement("tr", { key: i, style: { borderBottom: "1px solid var(--border)" } }, /* @__PURE__ */ React.createElement("td", { style: { ...td, fontWeight: 600 } }, r.p.name), /* @__PURE__ */ React.createElement("td", { style: tdR }, r.liveClosing), /* @__PURE__ */ React.createElement("td", { style: { ...tdR, fontWeight: 700 } }, fmt(r.stockValue)), /* @__PURE__ */ React.createElement("td", { style: { ...tdR, color: "var(--text2)" } }, fmt(r.avgRate)), /* @__PURE__ */ React.createElement("td", { style: tdR }, totalStockValue ? (r.stockValue / totalStockValue * 100).toFixed(1) : "0.0", "%")))), /* @__PURE__ */ React.createElement("tfoot", null, /* @__PURE__ */ React.createElement("tr", { style: { borderTop: "2px solid var(--border2)", fontWeight: 700, background: "var(--card2)" } }, /* @__PURE__ */ React.createElement("td", { style: td }, "Total Stock Value"), /* @__PURE__ */ React.createElement("td", { style: tdR }, totalUnits), /* @__PURE__ */ React.createElement("td", { style: { ...tdR, color: "var(--primary2)" } }, fmt(totalStockValue)), /* @__PURE__ */ React.createElement("td", { colSpan: 2 })))), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, fontWeight: 700, margin: "18px 0 8px", display: "flex", alignItems: "center", gap: 6 } }, /* @__PURE__ */ React.createElement(Ic, { n: "alert", s: 13 }), " Slow & non-moving stock (no movement in 60+ days)"), slow.length === 0 ? /* @__PURE__ */ React.createElement(Empty, { text: "Nothing is sitting idle \u2014 every item has moved in the last 60 days." }) : /* @__PURE__ */ React.createElement(Wrap, { min: 620 }, /* @__PURE__ */ React.createElement(HeadRow, null, /* @__PURE__ */ React.createElement("th", { style: th }, "Product"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Qty Idle"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Value Locked"), /* @__PURE__ */ React.createElement("th", { style: th }, "Last Movement"), /* @__PURE__ */ React.createElement("th", { style: thC }, "Days Idle")), /* @__PURE__ */ React.createElement("tbody", null, slow.map((r, i) => /* @__PURE__ */ React.createElement("tr", { key: i, style: { borderBottom: "1px solid var(--border)" } }, /* @__PURE__ */ React.createElement("td", { style: { ...td, fontWeight: 600 } }, r.p.name), /* @__PURE__ */ React.createElement("td", { style: tdR }, r.liveClosing), /* @__PURE__ */ React.createElement("td", { style: { ...tdR, fontWeight: 700, color: "var(--red)" } }, fmt(r.stockValue)), /* @__PURE__ */ React.createElement("td", { style: { ...td, color: "var(--text2)" } }, r.lastMove ? fmtDate(r.lastMove) : "Never moved"), /* @__PURE__ */ React.createElement("td", { style: { ...tdC, fontWeight: 700, color: "var(--red)" } }, r.idle > 9e3 ? "\u2014" : r.idle + "d")))))), tab === "log" && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 10, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("div", { style: { flex: 1, minWidth: 280 } }, renderFilters()), /* @__PURE__ */ React.createElement("div", { style: { marginBottom: 12 } }, /* @__PURE__ */ React.createElement(ExportMenu, { onExport: (f) => expLedger(f) }))), moves.length === 0 ? /* @__PURE__ */ React.createElement(Empty, { text: "No stock movements recorded yet." }) : /* @__PURE__ */ React.createElement(Wrap, { min: 1e3 }, /* @__PURE__ */ React.createElement(HeadRow, null, /* @__PURE__ */ React.createElement("th", { style: th }, "Date"), /* @__PURE__ */ React.createElement("th", { style: thC }, "In/Out"), /* @__PURE__ */ React.createElement("th", { style: th }, "Product"), /* @__PURE__ */ React.createElement("th", { style: th }, "Document"), /* @__PURE__ */ React.createElement("th", { style: th }, "Ref No"), /* @__PURE__ */ React.createElement("th", { style: th }, "Party"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Qty"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Rate"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Value"), /* @__PURE__ */ React.createElement("th", { style: thR }, "Balance"), /* @__PURE__ */ React.createElement("th", { style: th }, "By")), /* @__PURE__ */ React.createElement("tbody", null, moves.filter((l) => !q || (l.product + " " + (l.ref || "") + " " + (l.party || "") + " " + (l.doc || "")).toLowerCase().includes(q.toLowerCase())).map((l, i) => /* @__PURE__ */ React.createElement("tr", { key: i, style: { borderBottom: "1px solid var(--border)" } }, /* @__PURE__ */ React.createElement("td", { style: { ...td, color: "var(--text2)" } }, fmtDate(l.date), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10, color: "var(--text3)" } }, l.time || "")), /* @__PURE__ */ React.createElement("td", { style: tdC }, /* @__PURE__ */ React.createElement("span", { className: `badge ${l.qtyChange > 0 ? "badge-green" : "badge-red"}` }, l.qtyChange > 0 ? "IN" : "OUT")), /* @__PURE__ */ React.createElement("td", { style: { ...td, fontWeight: 600 } }, l.product), /* @__PURE__ */ React.createElement("td", { style: { ...td, color: "var(--text2)" } }, l.doc || "\u2014"), /* @__PURE__ */ React.createElement("td", { style: { ...td, fontFamily: "monospace", color: "var(--text2)" } }, l.ref || "\u2014"), /* @__PURE__ */ React.createElement("td", { style: { ...td, color: "var(--text2)" } }, l.party || "\u2014"), /* @__PURE__ */ React.createElement("td", { style: { ...tdR, fontWeight: 700, color: l.qtyChange < 0 ? "var(--red)" : "var(--green)" } }, l.qtyChange > 0 ? "+" : "", l.qtyChange), /* @__PURE__ */ React.createElement("td", { style: tdR }, fmt(l.rate)), /* @__PURE__ */ React.createElement("td", { style: tdR }, fmt(l.value)), /* @__PURE__ */ React.createElement("td", { style: { ...tdR, fontWeight: 600 } }, l.balanceAfter), /* @__PURE__ */ React.createElement("td", { style: { ...td, color: "var(--text3)", fontSize: 11 } }, l.user || "\u2014")))))))));
};
const AGING_BUCKETS = [
  { key: "current", label: "Not Yet Due", test: (d) => d <= 0 },
  { key: "b1", label: "1-30 Days", test: (d) => d > 0 && d <= 30 },
  { key: "b2", label: "31-60 Days", test: (d) => d > 30 && d <= 60 },
  { key: "b3", label: "61-90 Days", test: (d) => d > 60 && d <= 90 },
  { key: "b4", label: "90+ Days", test: (d) => d > 90 }
];
const emptyBuckets = () => AGING_BUCKETS.reduce((a, b) => {
  a[b.key] = 0;
  return a;
}, {});
