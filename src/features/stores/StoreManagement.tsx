import { useEffect, useState } from "react";
import {
  Alert,
  Button,
  Card,
  Checkbox,
  Empty,
  Form,
  Input,
  Modal,
  Popconfirm,
  Select,
  Space,
  Spin,
  Table,
  Tag,
  Typography,
} from "antd";
import { storeApi } from "./storeApi";
import type { Access, Invitation, Member, Page, Store } from "./storeApi";

export default function StoreManagement({ onBack }: { onBack: () => void }) {
  const [stores, setStores] = useState<Store[]>([]);
  const [store, setStore] = useState(
    () => new URLSearchParams(location.search).get("store") ?? "",
  );
  const [access, setAccess] = useState<Access>();
  const [members, setMembers] = useState<Page<Member>>({ items: [], total: 0 });
  const [invitations, setInvitations] = useState<Page<Invitation>>({
    items: [],
    total: 0,
  });
  const [page, setPage] = useState(1);
  const [invitePage, setInvitePage] = useState(1);
  const [refresh, setRefresh] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [editing, setEditing] = useState<Member | "invite" | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [form] = Form.useForm();
  const [createForm] = Form.useForm();
  useEffect(() => {
    let active = true;
    storeApi<Store[]>("stores")
      .then((rows) => {
        if (!active) return;
        setStores(rows);
        setStore((current) =>
          rows.some((s) => s.id === current) ? current : (rows[0]?.id ?? ""),
        );
      })
      .catch((e: Error) => {
        if (active) setError(e.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [refresh]);
  useEffect(() => {
    if (!store) return;
    let active = true;
    // Clear the previous store while synchronizing a new authorized server scope.
    // oxlint-disable-next-line react/set-state-in-effect
    setLoading(true);
    setAccess(undefined);
    setMembers({ items: [], total: 0 });
    setInvitations({ items: [], total: 0 });
    (async () => {
      const rights = await storeApi<Access>(`stores/${store}/access`);
      if (!active) return;
      if (rights.roleCode === "owner") {
        const [m, i] = await Promise.all([
          storeApi<Page<Member>>(`stores/${store}/memberships?page=${page}`),
          storeApi<Page<Invitation>>(
            `stores/${store}/invitations?page=${invitePage}`,
          ),
        ]);
        if (!active) return;
        setMembers(m);
        setInvitations(i);
      }
      setAccess(rights);
    })()
      .catch((e: Error) => {
        if (active) setError(e.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [store, page, invitePage, refresh]);
  const reload = () => setRefresh((r) => r + 1);
  async function mutate(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await action();
      reload();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  function open(member: Member | "invite") {
    form.resetFields();
    form.setFieldsValue(
      member === "invite"
        ? {
            roleCode: "staff",
            permissionCodes: access?.catalog
              .filter((p) => p.staffDefault)
              .map((p) => p.code),
          }
        : member,
    );
    setEditing(member);
  }
  async function save(values: {
    email?: string;
    roleCode: string;
    permissionCodes: string[];
  }) {
    await mutate(async () => {
      if (editing === "invite") {
        const result = await storeApi<{ deliveryStatus: string }>(
          `stores/${store}/invitations`,
          "POST",
          values,
        );
        setNotice(
          result.deliveryStatus === "sent"
            ? "Undangan dikirim. Berlaku 24 jam."
            : "Undangan tersimpan, tetapi email gagal dikirim. Periksa SMTP lalu kirim ulang.",
        );
      } else if (editing) {
        await storeApi(`stores/${store}/memberships/${editing.id}`, "PATCH", {
          roleCode: values.roleCode,
          permissionCodes: values.permissionCodes,
          version: editing.version,
        });
        setNotice(
          "Akses pegawai diperbarui dan berlaku pada request berikutnya.",
        );
      }
      setEditing(null);
    });
  }
  return (
    <main style={{ padding: 24, maxWidth: 1200, margin: "auto" }}>
      <Space wrap>
        <Button onClick={onBack}>Kembali ke ringkasan</Button>
        <Typography.Title level={2}>Pegawai &amp; Hak Akses</Typography.Title>
      </Space>
      {error && (
        <Alert
          type="error"
          title={error}
          showIcon
          closable
          onClose={() => setError("")}
        />
      )}
      {notice && <Alert type="info" title={notice} showIcon />}
      <Space wrap style={{ margin: "16px 0" }}>
        <Select
          aria-label="Pilih toko"
          placeholder="Pilih toko"
          style={{ minWidth: 240 }}
          value={store || undefined}
          disabled={busy}
          options={stores.map((s) => ({
            value: s.id,
            label: `${s.name} (${s.roleCode})`,
          }))}
          onChange={(id) => {
            setStore(id);
            setPage(1);
            setInvitePage(1);
            setEditing(null);
            setError("");
          }}
        />
        <Button onClick={() => setCreateOpen(true)} disabled={busy}>
          Buat toko
        </Button>
        <Button onClick={reload} disabled={busy}>
          Muat ulang
        </Button>
      </Space>
      {loading ? (
        <Spin />
      ) : !store ? (
        <Empty description="Belum ada membership. Buat toko sebagai Owner atau buka tautan undangan dari email." />
      ) : (
        access && (
          <>
            <Alert
              type="info"
              title={`Peran Anda: ${access.roleCode}`}
              description="Hanya Owner mengelola pegawai dan izin. Rekening, konfigurasi gateway, refund dan kepemilikan tetap khusus Owner."
            />
            {access.roleCode !== "owner" ? (
              <Card title="Izin operasional Anda" style={{ marginTop: 16 }}>
                {access.permissionCodes.length ? (
                  access.permissionCodes.map((code) => (
                    <Tag key={code}>
                      {access.catalog.find((p) => p.code === code)?.label ??
                        code}
                    </Tag>
                  ))
                ) : (
                  <Empty description="Belum ada izin operasional." />
                )}
              </Card>
            ) : (
              <>
                <Card
                  title="Pegawai toko"
                  extra={
                    <Button
                      type="primary"
                      onClick={() => open("invite")}
                      disabled={busy}
                    >
                      Undang pegawai
                    </Button>
                  }
                  style={{ marginTop: 16 }}
                >
                  <Table<Member>
                    rowKey="id"
                    dataSource={members.items}
                    scroll={{ x: 700 }}
                    pagination={{
                      current: page,
                      pageSize: 50,
                      total: members.total,
                      showSizeChanger: false,
                      onChange: setPage,
                    }}
                    columns={[
                      { title: "Email", dataIndex: "email" },
                      { title: "Role", dataIndex: "roleCode" },
                      {
                        title: "Izin",
                        render: (_, m) =>
                          m.roleCode === "owner"
                            ? "Seluruh kewenangan toko"
                            : m.permissionCodes
                                .map(
                                  (c) =>
                                    access.catalog.find((p) => p.code === c)
                                      ?.label ?? c,
                                )
                                .join(", ") || "Tidak ada",
                      },
                      {
                        title: "Tindakan",
                        render: (_, m) =>
                          m.roleCode === "owner" ? (
                            <Tag>Owner tetap</Tag>
                          ) : (
                            <Space>
                              <Button onClick={() => open(m)} disabled={busy}>
                                Atur akses
                              </Button>
                              <Popconfirm
                                title="Cabut akses pegawai dari toko ini?"
                                onConfirm={() =>
                                  mutate(async () => {
                                    await storeApi(
                                      `stores/${store}/memberships/${m.id}?version=${m.version}`,
                                      "DELETE",
                                    );
                                  })
                                }
                              >
                                <Button danger disabled={busy}>
                                  Cabut
                                </Button>
                              </Popconfirm>
                            </Space>
                          ),
                      },
                    ]}
                  />
                </Card>
                <Card title="Undangan" style={{ marginTop: 16 }}>
                  <Table<Invitation>
                    rowKey="id"
                    dataSource={invitations.items}
                    scroll={{ x: 700 }}
                    pagination={{
                      current: invitePage,
                      pageSize: 50,
                      total: invitations.total,
                      showSizeChanger: false,
                      onChange: setInvitePage,
                    }}
                    columns={[
                      { title: "Email", dataIndex: "email" },
                      { title: "Role", dataIndex: "roleCode" },
                      { title: "Status", dataIndex: "status" },
                      {
                        title: "Berlaku sampai",
                        render: (_, i) =>
                          new Date(i.expiresUtc + "Z").toLocaleString(),
                      },
                      {
                        title: "Tindakan",
                        render: (_, i) =>
                          ["pending", "expired"].includes(i.status) && (
                            <Space>
                              <Button
                                disabled={busy}
                                onClick={() =>
                                  mutate(async () => {
                                    const result = await storeApi<{
                                      deliveryStatus: string;
                                    }>(
                                      `stores/${store}/invitations/${i.id}/resends?version=${i.version}`,
                                      "POST",
                                    );
                                    setNotice(
                                      result.deliveryStatus === "sent"
                                        ? "Undangan dikirim ulang. Tautan lama batal."
                                        : "Email gagal dikirim. Periksa SMTP lalu coba kembali.",
                                    );
                                  })
                                }
                              >
                                Kirim ulang
                              </Button>
                              <Popconfirm
                                title="Batalkan undangan ini?"
                                onConfirm={() =>
                                  mutate(async () => {
                                    await storeApi(
                                      `stores/${store}/invitations/${i.id}?version=${i.version}`,
                                      "DELETE",
                                    );
                                  })
                                }
                              >
                                <Button danger disabled={busy}>
                                  Batalkan
                                </Button>
                              </Popconfirm>
                            </Space>
                          ),
                      },
                    ]}
                  />
                </Card>
              </>
            )}
          </>
        )
      )}
      <Modal
        title={
          editing === "invite" ? "Undang pegawai" : "Atur role dan izin pegawai"
        }
        open={editing !== null}
        onCancel={() => !busy && setEditing(null)}
        footer={null}
        destroyOnHidden
      >
        <Form form={form} layout="vertical" onFinish={save}>
          {editing === "invite" && (
            <Form.Item
              name="email"
              label="Email pegawai"
              rules={[{ required: true, type: "email" }]}
            >
              <Input maxLength={254} />
            </Form.Item>
          )}
          <Form.Item name="roleCode" label="Role" rules={[{ required: true }]}>
            <Select
              options={[
                { value: "staff", label: "Staff" },
                { value: "manager", label: "Manager" },
              ]}
            />
          </Form.Item>
          <Button
            onClick={() =>
              form.setFieldValue(
                "permissionCodes",
                access?.catalog
                  .filter((p) =>
                    form.getFieldValue("roleCode") === "manager"
                      ? p.managerDefault
                      : p.staffDefault,
                  )
                  .map((p) => p.code),
              )
            }
          >
            Gunakan izin awal role
          </Button>
          <Form.Item
            name="permissionCodes"
            label="Izin operasional efektif"
            initialValue={[]}
          >
            <Checkbox.Group
              options={access?.catalog.map((p) => ({
                label: p.label,
                value: p.code,
              }))}
            />
          </Form.Item>
          <p>
            Periksa izin sebelum menyimpan. Mengganti role tidak otomatis
            menambah izin. Daftar kosong berarti tanpa izin operasional.
          </p>
          <Button type="primary" htmlType="submit" loading={busy}>
            Simpan
          </Button>
        </Form>
      </Modal>
      <Modal
        title="Buat toko"
        open={createOpen}
        onCancel={() => !busy && setCreateOpen(false)}
        footer={null}
      >
        <Form
          form={createForm}
          layout="vertical"
          onFinish={(values: { name: string }) =>
            mutate(async () => {
              const created = await storeApi<Store>("stores", "POST", values);
              setStore(created.id);
              setCreateOpen(false);
              createForm.resetFields();
            })
          }
        >
          <Form.Item
            name="name"
            label="Nama toko"
            rules={[{ required: true, whitespace: true, max: 120 }]}
          >
            <Input maxLength={120} />
          </Form.Item>
          <p>Anda menjadi Owner toko ini.</p>
          <Button htmlType="submit" type="primary" loading={busy}>
            Buat toko
          </Button>
        </Form>
      </Modal>
    </main>
  );
}
