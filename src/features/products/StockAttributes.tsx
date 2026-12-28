import { InventoryEditor } from "./InventoryEditor";
import { useEffect, useState } from "react";
import { Alert, Button, Card, Input, Select, Space, Switch } from "antd";
import { apiRequest } from "../../shared/api/client";
type Attribute = {
  id: string;
  name: string;
  kind: string;
  choices: string[];
  active: boolean;
  enabled: boolean;
  version: number;
  value?: string;
};
type Product = { id: string; name: string };
const kinds: Record<string, string> = {
  text: "Teks",
  number: "Angka",
  date: "Tanggal",
  boolean: "Ya / tidak",
  choice: "Pilihan",
};
export function StockAttributes({
  store,
  owner = false,
}: {
  store?: string;
  owner?: boolean;
}) {
  const base = store ? "stores/" + store : "";
  const [products, setProducts] = useState<Product[]>([]);
  const [product, setProduct] = useState("");
  const [rows, setRows] = useState<Attribute[]>([]);
  const [error, setError] = useState("");
  const [revision, reload] = useState(0);
  const [busy, setBusy] = useState(false);
  const [selected, setSelected] = useState<Attribute>();
  const [name, setName] = useState("");
  const [kind, setKind] = useState("text");
  const [options, setOptions] = useState("");
  const [active, setActive] = useState(true);
  const path = !store
    ? "stock-attributes"
    : product
      ? base + "/products/" + product + "/stock-attributes"
      : base + "/stock-attributes";
  useEffect(() => {
    if (!store) return;
    const abort = new AbortController();
    apiRequest<Product[]>(
      base + "/inventory/products",
      "GET",
      undefined,
      abort.signal,
    )
      .then(setProducts)
      .catch((e) => {
        if (!abort.signal.aborted) setError(e.message);
      });
    return () => abort.abort();
  }, [store, base]);
  useEffect(() => {
    setRows([]);
    if (store && !owner && !product) return;
    const abort = new AbortController();
    apiRequest<Attribute[]>(path, "GET", undefined, abort.signal)
      .then((r) => {
        if (!abort.signal.aborted) setRows(r);
      })
      .catch((e) => {
        if (!abort.signal.aborted) setError(e.message);
      });
    return () => abort.abort();
  }, [path, revision, owner, product, store]);
  function edit(a?: Attribute) {
    setSelected(a);
    setName(a?.name ?? "");
    setKind(a?.kind ?? "text");
    setOptions(a?.choices.join("\n") ?? "");
    setActive(a?.active ?? true);
  }
  async function save(id: string | undefined, body: unknown) {
    setBusy(true);
    setError("");
    try {
      await apiRequest(path + (id ? "/" + id : ""), id ? "PUT" : "POST", body);
      edit();
      reload((r) => r + 1);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Card title={store ? "Atribut stok toko" : "Definisi atribut stok global"}>
      <Space orientation="vertical">
        {error && <Alert type="error" title={error} />}
        {!store && (
          <>
            <Input
              aria-label="Nama atribut"
              placeholder="Nama atribut"
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <Select
              aria-label="Tipe atribut"
              value={kind}
              options={Object.entries(kinds).map(([value, label]) => ({
                value,
                label,
              }))}
              onChange={setKind}
            />
            {kind === "choice" && (
              <Input.TextArea
                aria-label="Pilihan"
                placeholder="Satu pilihan per baris"
                value={options}
                onChange={(e) => setOptions(e.target.value)}
              />
            )}
            <Switch
              checkedChildren="Aktif"
              unCheckedChildren="Nonaktif"
              checked={active}
              onChange={setActive}
            />
            <Space>
              <Button
                disabled={busy || !name.trim()}
                onClick={() =>
                  save(selected?.id, {
                    name,
                    kind,
                    choices:
                      kind === "choice"
                        ? options
                            .split("\n")
                            .map((s) => s.trim())
                            .filter(Boolean)
                        : [],
                    active,
                    version: selected?.version,
                  })
                }
              >
                {selected ? "Simpan perubahan" : "Tambah atribut"}
              </Button>
              {selected && <Button onClick={() => edit()}>Batal</Button>}
            </Space>
          </>
        )}
        {store && (
          <Select
            allowClear
            disabled={busy}
            style={{ minWidth: 260 }}
            value={product || undefined}
            placeholder={
              owner
                ? "Konfigurasi toko · pilih produk untuk mengisi"
                : "Pilih produk"
            }
            options={products.map((p) => ({ label: p.name, value: p.id }))}
            onChange={(id) => {
              setRows([]);
              setSelected(undefined);
              setProduct(id ?? "");
            }}
          />
        )}
        {store && product && (
          <InventoryEditor
            key={product}
            path={base + "/products/" + product + "/inventory"}
          />
        )}
        {rows.map((a) => (
          <Space key={a.id} wrap>
            <strong>{a.name}</strong>
            {kinds[a.kind]} {!a.active && "Nonaktif"}
            {!store ? (
              <Button onClick={() => edit(a)}>Edit</Button>
            ) : !product ? (
              <Switch
                aria-label={"Gunakan " + a.name}
                checked={a.enabled}
                disabled={busy || (!a.active && !a.enabled)}
                onChange={(enabled) => save(a.id, { enabled })}
              />
            ) : (
              <>
                <span>{a.value ?? "Belum diisi"}</span>
                {a.active && a.enabled && (
                  <Button
                    disabled={busy}
                    onClick={() => {
                      setSelected(a);
                      setName(a.value ?? "");
                    }}
                  >
                    Isi nilai
                  </Button>
                )}
              </>
            )}
          </Space>
        ))}
        {product && selected && (
          <Space>
            <label>
              {selected.name}{" "}
              {selected.kind === "choice" || selected.kind === "boolean" ? (
                <Select
                  allowClear
                  style={{ minWidth: 140 }}
                  value={name || undefined}
                  options={(selected.kind === "choice"
                    ? selected.choices
                    : ["true", "false"]
                  ).map((value) => ({
                    value,
                    label:
                      selected.kind === "boolean"
                        ? value === "true"
                          ? "Ya"
                          : "Tidak"
                        : value,
                  }))}
                  onChange={(v) => setName(v ?? "")}
                />
              ) : (
                <Input
                  type={
                    selected.kind === "number"
                      ? "number"
                      : selected.kind === "date"
                        ? "date"
                        : "text"
                  }
                  value={name}
                  maxLength={500}
                  onChange={(e) => setName(e.target.value)}
                />
              )}
            </label>
            <Button
              disabled={busy}
              onClick={() => save(selected.id, { value: name.trim() || null })}
            >
              Simpan nilai
            </Button>
          </Space>
        )}
      </Space>
    </Card>
  );
}
