import { useEffect, useRef, useState } from "react";
import { Alert, Button, Card, Input, Select, Space, Table } from "antd";
import { apiRequest } from "../../shared/api/client";
type Variant = {
  id: string;
  name: string;
  balance: number | null;
  factor: number | null;
};
type Entry = {
  seq: number;
  actor: string;
  createdUtc: string;
  baseChange: number;
  command: { reason: string; action: string };
};
type State = {
  revision: number;
  unit: string | null;
  digits: number | null;
  mode: string | null;
  balance: number | null;
  variants: Variant[];
  history: Entry[];
};
const labels: Record<string, string> = {
  open: "Saldo awal",
  in: "Stok masuk",
  out: "Stok keluar",
  separate: "Bagi saldo terpisah",
  shared: "Atur faktor stok bersama",
};
export function InventoryEditor({ path }: { path: string }) {
  const [stock, setStock] = useState<State>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [action, setAction] = useState("open");
  const [qty, setQty] = useState("");
  const [unit, setUnit] = useState("unit");
  const [digits, setDigits] = useState("0");
  const [reason, setReason] = useState("");
  const [variant, setVariant] = useState("");
  const [amounts, setAmounts] = useState<Record<string, string>>({});
  const [refresh, setRefresh] = useState(0);
  const pending = useRef({ signature: "", key: "" });
  function show(s: State) {
    setStock(s);
    setQty("");
    setReason("");
    setVariant(s.variants[0]?.id ?? "");
    setAction(
      !s.revision
        ? "open"
        : s.variants.some((v) => v.factor === null)
          ? s.mode === "shared"
            ? "shared"
            : "separate"
          : "in",
    );
    setAmounts({});
  }
  useEffect(() => {
    const abort = new AbortController();
    apiRequest<State>(path, "GET", undefined, abort.signal)
      .then((s) => {
        if (!abort.signal.aborted) show(s);
      })
      .catch((e) => {
        if (!abort.signal.aborted) setError(e.message);
      });
    return () => abort.abort();
  }, [path, refresh]);
  const config = action === "separate" || action === "shared";
  const defaultAmount = (v: Variant) =>
    String((action === "shared" ? v.factor : v.balance) ?? "");
  async function save() {
    if (!stock) return;
    const data = {
      action,
      revision: stock.revision,
      reason,
      quantity: config ? null : qty,
      variantId:
        !config && action !== "open" && stock.mode !== "simple"
          ? variant
          : null,
      unit: action === "open" ? unit : null,
      digits: action === "open" ? Number(digits) : null,
      lines: config
        ? stock.variants.map((v) => ({
            id: v.id,
            amount: amounts[v.id] ?? defaultAmount(v),
          }))
        : null,
    };
    const signature = JSON.stringify(data);
    if (pending.current.signature !== signature)
      pending.current = { signature, key: crypto.randomUUID() };
    setBusy(true);
    setError("");
    try {
      const s = await apiRequest<State>(path, "POST", {
        ...data,
        requestId: pending.current.key,
      });
      show(s);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const actions = !stock?.revision
    ? ["open"]
    : [
        "in",
        "out",
        ...(stock.variants.length
          ? stock.mode === "simple"
            ? ["shared", "separate"]
            : [stock.mode!]
          : []),
      ];
  return (
    <Card title="Saldo dan mutasi stok">
      <Space orientation="vertical">
        {error && <Alert type="error" title={error} />}
        <Button
          disabled={busy}
          onClick={() => {
            setError("");
            setRefresh((n) => n + 1);
          }}
        >
          Muat ulang saldo
        </Button>
        {stock && (
          <>
            <strong>
              {stock.balance === null
                ? "Saldo belum diisi"
                : stock.balance + " " + stock.unit}
            </strong>
            {stock.mode === "separate" &&
              stock.variants.map((v) => (
                <span key={v.id}>
                  {v.name}: {v.balance ?? "Belum dibagi"} {stock.unit}
                </span>
              ))}
            <Select
              aria-label="Jenis mutasi"
              value={action}
              options={actions.map((value) => ({
                value,
                label: labels[value],
              }))}
              onChange={(v) => {
                setAction(v);
                setAmounts({});
              }}
            />
            {action === "open" && (
              <Space>
                <label>
                  Satuan dasar
                  <Input
                    value={unit}
                    maxLength={30}
                    onChange={(e) => setUnit(e.target.value)}
                  />
                </label>
                <label>
                  Angka desimal
                  <Input
                    type="number"
                    min={0}
                    max={6}
                    value={digits}
                    onChange={(e) => setDigits(e.target.value)}
                  />
                </label>
              </Space>
            )}
            {config ? (
              stock.variants.map((v) => (
                <label key={v.id}>
                  {v.name} ·{" "}
                  {action === "shared"
                    ? "satuan dasar per pilihan"
                    : "alokasi saldo"}
                  <Input
                    type="number"
                    min={0}
                    value={amounts[v.id] ?? defaultAmount(v)}
                    onChange={(e) =>
                      setAmounts({ ...amounts, [v.id]: e.target.value })
                    }
                  />
                </label>
              ))
            ) : (
              <>
                {action !== "open" && stock.mode !== "simple" && (
                  <Select
                    aria-label="Varian"
                    value={variant}
                    onChange={setVariant}
                    options={stock.variants.map((v) => ({
                      value: v.id,
                      label:
                        v.name +
                        (stock.mode === "shared"
                          ? " × " + v.factor + " " + stock.unit
                          : ""),
                    }))}
                  />
                )}
                <label>
                  Jumlah
                  <Input
                    type="number"
                    value={qty}
                    onChange={(e) => setQty(e.target.value)}
                  />
                </label>
              </>
            )}
            <label>
              Alasan
              <Input
                maxLength={300}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </label>
            <Button
              loading={busy}
              disabled={!reason.trim() || (!config && !qty)}
              onClick={save}
            >
              Simpan mutasi
            </Button>
            <Table
              rowKey="seq"
              size="small"
              dataSource={stock.history}
              columns={[
                { title: "Waktu UTC", dataIndex: "createdUtc" },
                { title: "Mutasi", render: (_, r) => labels[r.command.action] },
                { title: "Perubahan saldo", dataIndex: "baseChange" },
                { title: "Alasan", render: (_, r) => r.command.reason },
                { title: "ID pelaku", dataIndex: "actor" },
              ]}
            />
          </>
        )}
      </Space>
    </Card>
  );
}
