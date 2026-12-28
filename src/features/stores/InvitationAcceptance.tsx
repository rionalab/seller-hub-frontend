import { useEffect, useState } from "react";
import { Alert, Button, Card, Form, Input, Spin } from "antd";
import { storeApi } from "./storeApi";

type Preview = {
  email: string;
  storeName: string;
  roleCode: string;
  existingAccount: boolean;
};
export default function InvitationAcceptance({
  email,
  onAccepted,
  onLogin,
}: {
  email?: string;
  onAccepted: () => void;
  onLogin: () => void;
}) {
  const [token] = useState(() => location.hash.slice(1));
  const [preview, setPreview] = useState<Preview>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    storeApi<Preview>("invitations/previews", "POST", { token })
      .then((data) => {
        if (active) setPreview(data);
      })
      .catch((e: Error) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [token]);
  async function accept(values: { name?: string; password?: string }) {
    setBusy(true);
    setError("");
    try {
      const accepted = await storeApi<{ storeId: string }>(
        "invitations/acceptances",
        "POST",
        { token, ...values },
      );
      history.replaceState(
        null,
        "",
        "/stores?store=" + encodeURIComponent(accepted.storeId),
      );
      onAccepted();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main style={{ padding: 24, maxWidth: 520, margin: "auto" }}>
      <Card title="Terima undangan toko">
        {error && <Alert type="error" title={error} />}
        {!preview ? (
          !error && <Spin />
        ) : (
          <>
            <p>
              {preview.storeName} mengundang <strong>{preview.email}</strong>{" "}
              sebagai {preview.roleCode}.
            </p>
            {preview.existingAccount && !email ? (
              <Button type="primary" onClick={onLogin}>
                Masuk untuk menerima
              </Button>
            ) : email && email.toLowerCase() !== preview.email.toLowerCase() ? (
              <Alert
                type="warning"
                title="Keluar dahulu, lalu masuk dengan email penerima undangan."
              />
            ) : (
              <Form layout="vertical" onFinish={accept}>
                {!preview.existingAccount && (
                  <>
                    <Form.Item
                      name="name"
                      label="Nama lengkap"
                      rules={[{ required: true, whitespace: true, max: 120 }]}
                    >
                      <Input autoComplete="name" maxLength={120} />
                    </Form.Item>
                    <Form.Item
                      name="password"
                      label="Password baru"
                      rules={[{ required: true, min: 12, max: 128 }]}
                    >
                      <Input.Password
                        autoComplete="new-password"
                        maxLength={128}
                      />
                    </Form.Item>
                    <p>
                      Tautan email ini memverifikasi alamat penerima. Gunakan
                      password minimal 12 karakter.
                    </p>
                  </>
                )}
                <Button type="primary" htmlType="submit" loading={busy}>
                  Terima undangan
                </Button>
              </Form>
            )}
          </>
        )}
      </Card>
    </main>
  );
}
