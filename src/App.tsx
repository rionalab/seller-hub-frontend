import { StockAttributes } from "./features/products/StockAttributes";
import { useEffect, useState } from "react";
import { Alert, Button, Card, Form, Input, Spin } from "antd";
import Dashboard from "./features/dashboard/Dashboard";
import StoreManagement from "./features/stores/StoreManagement";
import InvitationAcceptance from "./features/stores/InvitationAcceptance";
import ProductsPage from "./features/products/ProductsPage";

type User = { email: string; isSuperadmin: boolean };
type Credentials = { email: string; password: string };

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [manage, setManage] = useState(location.pathname === "/stores");
  const [products, setProducts] = useState(location.pathname === "/products");
  const [inviteLogin, setInviteLogin] = useState(false);
  const invitation = location.pathname === "/invitations";
  const admin = location.pathname.startsWith("/admin");
  useEffect(() => {
    const expired = () => {
      setUser(null);
      setError("Sesi berakhir. Silakan masuk kembali.");
    };
    window.addEventListener("seller-session-expired", expired);
    return () => window.removeEventListener("seller-session-expired", expired);
  }, []);
  useEffect(() => {
    let active = true;
    fetch("/api/auth/me")
      .then(async (response) => {
        if (response.status === 401) return;
        if (!response.ok) throw Error();
        const result = await response.json();
        if (active) setUser(result.data);
      })
      .catch(() => {
        if (active) setError("Layanan login belum dapat dihubungi.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function submit(credentials?: Credentials) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(
        "/api/auth/" + (credentials ? "login" : "logout"),
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Seller-Request": "1",
          },
          body: credentials
            ? JSON.stringify({ ...credentials, admin })
            : undefined,
        },
      );
      if (!response.ok) {
        setError(
          response.status === 401
            ? "Email atau password tidak sesuai."
            : response.status === 429
              ? "Terlalu banyak percobaan. Coba lagi sebentar."
              : "Permintaan gagal. Coba kembali.",
        );
        return;
      }
      const result = await response.json();
      setUser(result.data);
      if (credentials) setInviteLogin(false);
    } catch {
      setError("Layanan login belum dapat dihubungi.");
    } finally {
      setBusy(false);
    }
  }
  if (loading) return <Spin fullscreen />;
  const acceptance = (
    <InvitationAcceptance
      email={user?.email}
      onLogin={() => setInviteLogin(true)}
      onAccepted={() => location.reload()}
    />
  );
  if (invitation && !user && !inviteLogin) return acceptance;
  if (user)
    return (
      <>
        <header
          style={{
            display: "flex",
            justifyContent: "flex-end",
            alignItems: "center",
            gap: 12,
            padding: "6px 16px",
          }}
        >
          {error && <Alert type="error" message={error} />}
          {user.email}
          <Button loading={busy} onClick={() => submit()}>
            Keluar
          </Button>
        </header>
        {invitation ? (
          acceptance
        ) : user.isSuperadmin ? (
          <StockAttributes />
        ) : products ? (
          <ProductsPage onBack={() => setProducts(false)} />
        ) : manage ? (
          <StoreManagement onBack={() => setManage(false)} />
        ) : (
          <Dashboard
            onManageAccess={() => setManage(true)}
            onProducts={() => setProducts(true)}
          />
        )}
      </>
    );
  return (
    <main
      style={{
        minHeight: "100dvh",
        display: "grid",
        placeItems: "center",
        background: "#f7f8fa",
        padding: 16,
      }}
    >
      <Card style={{ width: "100%", maxWidth: 390 }}>
        <small>Seller Hub</small>
        <h1>Masuk {admin ? "Superadmin" : "Seller"}</h1>
        {error && <Alert type="error" message={error} />}
        <Form layout="vertical" onFinish={submit}>
          <Form.Item
            label="Email"
            name="email"
            rules={[
              {
                required: true,
                type: "email",
                message: "Masukkan email yang valid.",
              },
            ]}
          >
            <Input autoComplete="username" maxLength={254} />
          </Form.Item>
          <Form.Item
            label="Password"
            name="password"
            rules={[{ required: true, message: "Masukkan password." }]}
          >
            <Input.Password autoComplete="current-password" maxLength={512} />
          </Form.Item>
          <Button block type="primary" htmlType="submit" loading={busy}>
            Masuk
          </Button>
        </Form>
        <p>
          <a href={admin ? "/login" : "/admin/login"}>
            Masuk sebagai {admin ? "Seller" : "Superadmin"}
          </a>
        </p>
      </Card>
    </main>
  );
}
