import { StockAttributes } from "./StockAttributes";
import { useEffect, useState } from "react";
import {
  Alert,
  Button,
  Card,
  Empty,
  Form,
  Input,
  Modal,
  Select,
  Space,
  Spin,
  Switch,
  Table,
  Tag,
  Typography,
} from "antd";
import { apiRequest } from "../../shared/api/client";
import type { Access, Store } from "../stores/storeApi";

import { priceLabel } from "./priceLabel";
import { PriceEditor } from "./PriceEditor";
type Product = {
  minPrice: number | null;
  maxPrice: number | null;
  id: string;
  categoryId?: string;
  storeId: string;
  name: string;
  sku: string | null;
  description: string;
  isActive: boolean;
  version: number;
};
type ProductPage = {
  items: Product[];
  totalCount: number;
  page: number;
  pageSize: number;
};
type Category = {
  id: string;
  name: string;
  isActive: boolean;
  version: number;
};
type Fields = {
  categoryId?: string;
  name: string;
  sku?: string;
  description?: string;
  isActive: boolean;
};

export default function ProductsPage({ onBack }: { onBack: () => void }) {
  const [stores, setStores] = useState<Store[]>();
  const [selected, setSelected] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    const abort = new AbortController();
    apiRequest<Store[]>("stores", "GET", undefined, abort.signal)
      .then((rows) => {
        setStores(rows);
        setSelected(rows[0]?.id ?? "");
      })
      .catch((e: Error) => {
        if (!abort.signal.aborted) setError(e.message);
      });
    return () => abort.abort();
  }, []);
  return (
    <main style={{ maxWidth: 1200, padding: 24, margin: "auto" }}>
      <Space wrap>
        <Button onClick={onBack}>Kembali ke ringkasan</Button>
        <Typography.Title level={2}>Produk</Typography.Title>
      </Space>
      {error && <Alert type="error" title={error} />}
      {!stores && !error ? (
        <Spin />
      ) : stores?.length === 0 ? (
        <Empty description="Belum ada toko. Buat toko atau terima undangan melalui menu Pegawai & Hak Akses." />
      ) : (
        <>
          <Select
            aria-label="Pilih toko produk"
            style={{ minWidth: 260, marginBottom: 16 }}
            value={selected || undefined}
            options={stores?.map((s) => ({ label: s.name, value: s.id }))}
            onChange={setSelected}
          />
          {selected && <Catalog key={selected} storeId={selected} />}
        </>
      )}
    </main>
  );
}

function Catalog({ storeId }: { storeId: string }) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [category, setCategory] = useState<Category | null>(null);
  const [categoryName, setCategoryName] = useState("");
  const [rights, setRights] = useState<Access>();
  const [data, setData] = useState<ProductPage>();
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<Product | "new" | null>(null);
  const [search, setSearch] = useState("");
  const [active, setActive] = useState("all");
  const [page, setPage] = useState(1);
  const [priced, setPriced] = useState<Product | null>(null);
  const [revision, setRevision] = useState(0);
  const [loaded, setLoaded] = useState("");
  const [form] = Form.useForm<Fields>();
  const scope = JSON.stringify([page, search, active, revision]);
  const canRead =
    rights?.roleCode === "owner" ||
    rights?.permissionCodes.includes("products.read");
  const canManage =
    rights?.roleCode === "owner" ||
    rights?.permissionCodes.includes("products.manage");
  useEffect(() => {
    const abort = new AbortController();
    (async () => {
      const access = await apiRequest<Access>(
        `stores/${storeId}/access`,
        "GET",
        undefined,
        abort.signal,
      );
      const read =
        access.roleCode === "owner" ||
        access.permissionCodes.includes("products.read");
      const query = new URLSearchParams({
        page: String(page),
        pageSize: "20",
        search,
      });
      if (active !== "all") query.set("active", active);
      const result = read
        ? await apiRequest<ProductPage>(
            `stores/${storeId}/products?${query}`,
            "GET",
            undefined,
            abort.signal,
          )
        : undefined;
      if (abort.signal.aborted) return;
      const options = read
        ? await apiRequest<Category[]>(
            `stores/${storeId}/categories`,
            "GET",
            undefined,
            abort.signal,
          )
        : [];
      if (abort.signal.aborted) return;
      setCategories(options);
      setRights(access);
      setData(result);
      setError("");
      setLoaded(scope);
    })().catch((e: Error) => {
      if (abort.signal.aborted) return;
      setRights(undefined);
      setData(undefined);
      setError(e.message);
      setLoaded(scope);
    });
    return () => abort.abort();
  }, [storeId, page, search, active, scope]);
  const loading = loaded !== scope;
  function open(product: Product | "new") {
    form.resetFields();
    form.setFieldsValue(
      product === "new"
        ? { name: "", sku: "", description: "", isActive: true }
        : { ...product, sku: product.sku ?? "" },
    );
    setEditing(product);
    setNotice("");
  }
  async function save(values: Fields) {
    setBusy(true);
    setError("");
    try {
      const id = editing && editing !== "new" ? editing.id : undefined;
      await apiRequest<Product>(
        `stores/${storeId}/products${id ? "/" + id : ""}`,
        id ? "PUT" : "POST",
        {
          ...values,
          setCategory: true,
          categoryId: values.categoryId || null,
          sku: values.sku || null,
          ...(editing && editing !== "new" ? { version: editing.version } : {}),
        },
      );
      setEditing(null);
      setNotice("Produk berhasil disimpan.");
      setRevision((r) => r + 1);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      {error && <Alert type="error" title={error} showIcon />}
      {rights &&
        (rights.roleCode === "owner" ||
          rights.permissionCodes.includes("inventory.manage")) && (
          <StockAttributes
            key={storeId}
            store={storeId}
            owner={rights.roleCode === "owner"}
          />
        )}
      {rights && (
        <Card title="Kategori produk">
          <Space wrap>
            {canRead && (
              <Select
                allowClear
                placeholder="Pilih kategori"
                style={{ width: 240 }}
                value={category?.id}
                options={categories.map((c) => ({
                  value: c.id,
                  label: c.name + (c.isActive ? "" : " (nonaktif)"),
                }))}
                onChange={(id) => {
                  const c = categories.find((x) => x.id === id) ?? null;
                  setCategory(c);
                  setCategoryName(c?.name ?? "");
                }}
              />
            )}
            {canManage && (
              <>
                <Input
                  aria-label="Nama kategori"
                  placeholder="Nama kategori"
                  maxLength={160}
                  value={categoryName}
                  onChange={(e) => setCategoryName(e.target.value)}
                />
                {(category
                  ? [
                      "Simpan nama",
                      category.isActive ? "Nonaktifkan" : "Aktifkan",
                    ]
                  : ["Tambah kategori"]
                ).map((label, i) => (
                  <Button
                    key={label}
                    loading={busy}
                    disabled={!categoryName.trim()}
                    onClick={async () => {
                      setBusy(true);
                      try {
                        await apiRequest(
                          `stores/${storeId}/categories${category ? "/" + category.id : ""}`,
                          category ? "PUT" : "POST",
                          {
                            name: categoryName,
                            isActive: i
                              ? !category?.isActive
                              : (category?.isActive ?? true),
                            version: category?.version,
                          },
                        );
                        setCategory(null);
                        setCategoryName("");
                        setRevision((r) => r + 1);
                      } catch (e) {
                        setError((e as Error).message);
                      } finally {
                        setBusy(false);
                      }
                    }}
                  >
                    {label}
                  </Button>
                ))}
              </>
            )}
          </Space>
        </Card>
      )}
      {notice && <Alert type="success" title={notice} showIcon />}
      <Card
        title="Katalog toko"
        extra={
          <Space>
            <Button
              disabled={busy || loading}
              onClick={() => setRevision((r) => r + 1)}
            >
              Muat ulang
            </Button>
            {canManage && (
              <Button
                type="primary"
                disabled={busy || loading}
                onClick={() => open("new")}
              >
                Tambah produk
              </Button>
            )}
          </Space>
        }
      >
        {!loading && !canRead && rights && (
          <Alert
            type="info"
            title="Anda tidak memiliki izin melihat produk."
            description={
              canManage
                ? "Izin kelola memungkinkan menambah produk. Minta products.read untuk melihat dan memilih produk yang akan diedit."
                : "Hubungi Owner untuk meminta akses."
            }
          />
        )}
        <Space wrap style={{ marginBottom: 16 }}>
          <Input.Search
            aria-label="Cari nama atau SKU"
            placeholder="Cari nama atau SKU"
            maxLength={160}
            allowClear
            disabled={!canRead || busy}
            onSearch={(value) => {
              setSearch(value);
              setPage(1);
            }}
          />
          <Select
            aria-label="Filter status produk"
            value={active}
            disabled={!canRead || busy}
            style={{ minWidth: 150 }}
            options={[
              { value: "all", label: "Semua status" },
              { value: "true", label: "Aktif" },
              { value: "false", label: "Nonaktif" },
            ]}
            onChange={(value) => {
              setActive(value);
              setPage(1);
            }}
          />
        </Space>
        <Table<Product>
          rowKey="id"
          loading={loading}
          dataSource={loading ? [] : (data?.items ?? [])}
          scroll={{ x: 650 }}
          pagination={{
            current: page,
            pageSize: 20,
            total: data?.totalCount ?? 0,
            showSizeChanger: false,
            onChange: setPage,
          }}
          columns={[
            {
              title: "Harga",
              render: (_, p) => priceLabel(p.minPrice, p.maxPrice),
            },
            { title: "Nama produk", dataIndex: "name" },
            {
              title: "SKU",
              dataIndex: "sku",
              render: (sku: string | null) => sku ?? "—",
            },
            { title: "Deskripsi", dataIndex: "description", ellipsis: true },
            {
              title: "Status",
              render: (_, p) => (
                <Tag color={p.isActive ? "green" : undefined}>
                  {p.isActive ? "Aktif" : "Nonaktif"}
                </Tag>
              ),
            },
            {
              title: "Tindakan",
              render: (_, p) => (
                <Space>
                  <Button
                    disabled={busy || loading}
                    onClick={() => setPriced(p)}
                  >
                    Harga dan varian
                  </Button>
                  <Button disabled={busy || loading} onClick={() => open(p)}>
                    {canManage ? "Edit produk" : "Lihat detail"}
                  </Button>
                </Space>
              ),
            },
          ]}
        />
      </Card>
      {priced && (
        <PriceEditor
          path={`stores/${storeId}/products/${priced.id}/prices`}
          name={priced.name}
          editable={!!canManage}
          close={() => setPriced(null)}
          saved={() => {
            setPriced(null);
            setRevision((r) => r + 1);
          }}
        />
      )}
      <Modal
        title={
          editing === "new"
            ? "Tambah produk"
            : canManage
              ? "Edit produk"
              : "Detail produk"
        }
        open={editing !== null}
        onCancel={() => !busy && setEditing(null)}
        footer={null}
        forceRender
      >
        {error && <Alert type="error" title={error} />}
        <Form<Fields>
          form={form}
          layout="vertical"
          onFinish={save}
          disabled={busy || !canManage}
        >
          <Form.Item name="categoryId" label="Kategori">
            <Select
              allowClear
              options={categories
                .filter(
                  (c) =>
                    c.isActive ||
                    (editing &&
                      editing !== "new" &&
                      editing.categoryId === c.id),
                )
                .map((c) => ({
                  value: c.id,
                  label: c.name,
                  disabled: !c.isActive,
                }))}
            />
          </Form.Item>
          <Form.Item
            name="name"
            label="Nama produk"
            rules={[{ required: true, whitespace: true, max: 160 }]}
          >
            <Input maxLength={160} />
          </Form.Item>
          <Form.Item
            name="sku"
            label="SKU (opsional)"
            rules={[
              {
                max: 64,
                pattern: /^[A-Za-z0-9._-]*$/,
                message:
                  "Gunakan huruf, angka, titik, garis bawah atau tanda minus.",
              },
            ]}
          >
            <Input maxLength={64} />
          </Form.Item>
          <Form.Item
            name="description"
            label="Deskripsi"
            rules={[{ max: 2000 }]}
          >
            <Input.TextArea rows={4} maxLength={2000} showCount />
          </Form.Item>
          <Form.Item
            name="isActive"
            label="Produk aktif"
            valuePropName="checked"
          >
            <Switch />
          </Form.Item>
          <p>
            SKU unik per toko, termasuk produk nonaktif. Menonaktifkan produk
            tetap menyimpan riwayatnya.
          </p>
          {canManage && (
            <Button htmlType="submit" type="primary" loading={busy}>
              Simpan produk
            </Button>
          )}
        </Form>
      </Modal>
    </>
  );
}
