import { useEffect, useState } from "react";
import { Alert, Button, Input, InputNumber, Modal, Space, Switch } from "antd";
import { apiRequest } from "../../shared/api/client";

type Variant = { name: string; price: number | null; isActive: boolean };
type Pricing = { version: number; price: number | null; variants: Variant[] };
type Props = {
  path: string;
  name: string;
  editable: boolean;
  close: () => void;
  saved: () => void;
};
export function PriceEditor({ path, name, editable, close, saved }: Props) {
  const [data, setData] = useState<Pricing>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const abort = new AbortController();
    apiRequest<Pricing>(path, "GET", undefined, abort.signal)
      .then((d) => {
        if (!abort.signal.aborted) setData(d);
      })
      .catch((e) => {
        if (!abort.signal.aborted) setError(e.message);
      });
    return () => abort.abort();
  }, [path]);
  function update(index: number, patch: Partial<Variant>) {
    if (data)
      setData({
        ...data,
        variants: data.variants.map((v, i) =>
          i === index ? { ...v, ...patch } : v,
        ),
      });
  }
  async function save() {
    setBusy(true);
    setError("");
    try {
      await apiRequest(path, "PUT", data);
      saved();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const valid =
    data &&
    (data.variants.length
      ? data.variants.every((v) => v.name.trim() && v.price && v.price > 0)
      : data.price && data.price > 0);
  return (
    <Modal
      open
      title={"Harga dan varian · " + name}
      onCancel={() => {
        if (!busy) close();
      }}
      footer={
        editable ? (
          <Button
            type="primary"
            disabled={!valid}
            loading={busy}
            onClick={save}
          >
            Simpan harga
          </Button>
        ) : null
      }
    >
      {error && <Alert type="error" title={error} />}
      {data && (
        <Space orientation="vertical">
          {!data.variants.length && (
            <label>
              Harga jual (Rp){" "}
              <InputNumber
                min={1}
                max={2147483647}
                precision={0}
                disabled={!editable || busy}
                value={data.price}
                onChange={(price) => setData({ ...data, price })}
              />
            </label>
          )}
          {data.variants.map((v, i) => (
            <Space key={i} wrap>
              <Input
                aria-label="Nama varian"
                placeholder="Nama varian"
                maxLength={100}
                disabled={!editable || busy}
                value={v.name}
                onChange={(e) => update(i, { name: e.target.value })}
              />
              <InputNumber
                aria-label="Harga varian dalam rupiah"
                prefix="Rp"
                min={1}
                max={2147483647}
                precision={0}
                value={v.price}
                disabled={!editable || busy}
                onChange={(price) => update(i, { price })}
              />
              <Switch
                checkedChildren="Aktif"
                unCheckedChildren="Nonaktif"
                checked={v.isActive}
                disabled={!editable || busy}
                onChange={(isActive) => update(i, { isActive })}
              />
            </Space>
          ))}
          {editable && (
            <Button
              disabled={busy || data.variants.length >= 100}
              onClick={() =>
                setData({
                  ...data,
                  price: null,
                  variants: [
                    ...data.variants,
                    { name: "", price: data.price, isActive: true },
                  ],
                })
              }
            >
              Tambah varian
            </Button>
          )}
        </Space>
      )}
    </Modal>
  );
}
