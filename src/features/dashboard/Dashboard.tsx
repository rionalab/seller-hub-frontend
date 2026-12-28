import { useState } from "react";
import {
  Avatar,
  Button,
  ConfigProvider,
  Drawer,
  Empty,
  Input,
  Select,
  Table,
  Tag,
} from "antd";
import {
  AppstoreOutlined,
  BellOutlined,
  DownloadOutlined,
  InboxOutlined,
  MenuOutlined,
  RightOutlined,
  SearchOutlined,
  SettingOutlined,
  ShoppingOutlined,
  ShoppingCartOutlined,
  TeamOutlined,
} from "@ant-design/icons";
import { OverlayScrollbarsComponent } from "overlayscrollbars-react";
import type { ColumnsType } from "antd/es/table";
import styles from "./Dashboard.module.scss";

type Order = {
  id: string;
  customer: string;
  product: string;
  total: number;
  status: string;
  channel: string;
  time: string;
};
const orders: Order[] = [
  {
    id: "SH-1082",
    customer: "Alya Putri",
    product: "Everyday Tote · Sand",
    total: 378000,
    status: "Perlu diproses",
    channel: "WhatsApp",
    time: "14.32",
  },
  {
    id: "SH-1081",
    customer: "Rizky Pratama",
    product: "Classic Tee · White",
    total: 447000,
    status: "Dikirim",
    channel: "Storefront",
    time: "13.48",
  },
  {
    id: "SH-1080",
    customer: "Nadia Safitri",
    product: "Everyday Tote · Black",
    total: 189000,
    status: "Selesai",
    channel: "WhatsApp",
    time: "12.15",
  },
  {
    id: "SH-1079",
    customer: "Bima Aditya",
    product: "Linen Shirt · Olive",
    total: 329000,
    status: "Perlu diproses",
    channel: "WhatsApp",
    time: "11.56",
  },
  {
    id: "SH-1078",
    customer: "Citra Maharani",
    product: "Classic Tee · Charcoal",
    total: 298000,
    status: "Menunggu bayar",
    channel: "Storefront",
    time: "11.24",
  },
  {
    id: "SH-1077",
    customer: "Dimas Saputra",
    product: "Linen Shirt · Cream",
    total: 658000,
    status: "Selesai",
    channel: "WhatsApp",
    time: "10.42",
  },
  {
    id: "SH-1076",
    customer: "Salsabila Zahra",
    product: "Everyday Tote · Sand",
    total: 189000,
    status: "Dikirim",
    channel: "Storefront",
    time: "09.18",
  },
  {
    id: "SH-1075",
    customer: "Fajar Ramadhan",
    product: "Classic Tee · White",
    total: 149000,
    status: "Selesai",
    channel: "WhatsApp",
    time: "08.50",
  },
];
const money = (value: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
const scrollOptions = {
  scrollbars: { autoHide: "leave" as const, autoHideDelay: 500 },
};
const colors: Record<string, string> = {
  "Perlu diproses": "gold",
  Dikirim: "blue",
  Selesai: "green",
  "Menunggu bayar": "default",
};
const metrics = [
  {
    label: "Total penjualan",
    value: "Rp 12.840.000",
    change: "12,8%",
    color: "#587cce",
    line: "0,36 18,29 36,31 54,19 72,23 90,14 108,16 126,4",
  },
  {
    label: "Pesanan",
    value: "84",
    change: "8,2%",
    color: "#9b82c4",
    line: "0,35 18,36 36,23 54,29 72,18 90,22 108,10 126,6",
  },
  {
    label: "Pelanggan baru",
    value: "28",
    change: "6,4%",
    color: "#69a08d",
    line: "0,38 18,29 36,32 54,20 72,24 90,13 108,16 126,4",
  },
  {
    label: "Rata-rata pesanan",
    value: "Rp 152.857",
    change: "4,3%",
    color: "#c3a566",
    line: "0,36 18,31 36,34 54,27 72,21 90,24 108,13 126,9",
  },
];

export default function Dashboard({
  onManageAccess,
  onProducts,
}: {
  onManageAccess: () => void;
  onProducts: () => void;
}) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("Semua status");
  const [channel, setChannel] = useState("Semua kanal");
  const [selected, setSelected] = useState<Order | null>(null);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [tab, setTab] = useState("Semua pesanan");
  const filtered = orders.filter(
    (order) =>
      (order.id + order.customer + order.product)
        .toLowerCase()
        .includes(search.toLowerCase()) &&
      (status === "Semua status" || order.status === status) &&
      (channel === "Semua kanal" || order.channel === channel) &&
      (tab !== "Perlu diproses" || order.status === "Perlu diproses"),
  );
  const columns: ColumnsType<Order> = [
    {
      title: "Pesanan",
      dataIndex: "id",
      render: (_, row) => (
        <Button
          type="link"
          className={styles.orderLink}
          onClick={() => setSelected(row)}
        >
          #{row.id}
        </Button>
      ),
    },
    {
      title: "Pelanggan",
      dataIndex: "customer",
      render: (value: string, row) => (
        <div className={styles.customer}>
          <Avatar size={30}>
            {value
              .split(" ")
              .map((part) => part[0])
              .slice(0, 2)
              .join("")}
          </Avatar>
          <div>
            <strong>{value}</strong>
            <small>{row.product}</small>
          </div>
        </div>
      ),
    },
    {
      title: "Kanal",
      dataIndex: "channel",
      render: (value: string) => (
        <span className={styles.channel}>
          <i
            className={value === "WhatsApp" ? styles.greenDot : styles.blueDot}
          />
          {value}
        </span>
      ),
    },
    {
      title: "Total",
      dataIndex: "total",
      render: money,
      sorter: (a, b) => a.total - b.total,
    },
    {
      title: "Status",
      dataIndex: "status",
      render: (value: string) => <Tag color={colors[value]}>{value}</Tag>,
    },
    { title: "Waktu", dataIndex: "time" },
  ];
  function showOrders(pending = false) {
    setTab(pending ? "Perlu diproses" : "Semua pesanan");
    setMobileMenu(false);
    document.getElementById("orders")?.scrollIntoView({ behavior: "smooth" });
  }
  function exportOrders() {
    const rows = [
      ["Pesanan", "Pelanggan", "Kanal", "Total", "Status"],
      ...filtered.map((order) => [
        order.id,
        order.customer,
        order.channel,
        String(order.total),
        order.status,
      ]),
    ];
    const url = URL.createObjectURL(
      new Blob(["\uFEFF" + rows.map((row) => row.join(",")).join("\r\n")], {
        type: "text/csv;charset=utf-8;",
      }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "seller-hub-pesanan-demo.csv";
    link.click();
    URL.revokeObjectURL(url);
  }
  const sidebar = (
    <div className={styles.sidebarInner}>
      <a className={styles.brand} href="/">
        <span className={styles.brandMark}>
          <ShoppingOutlined />
        </span>
        seller<span>hub</span>
      </a>
      <div className={styles.workspace}>
        <Avatar shape="square" size={32}>
          S
        </Avatar>
        <div>
          <strong>Studio Store</strong>
          <small>Seller workspace</small>
        </div>
        <Tag>DEMO</Tag>
      </div>
      <OverlayScrollbarsComponent
        className={styles.navScroll}
        options={scrollOptions}
        defer
      >
        <nav aria-label="Navigasi utama">
          <p className={styles.navLabel}>WORKSPACE</p>
          <button
            className={styles.activeNav}
            onClick={() => {
              setMobileMenu(false);
              document
                .getElementById("overview")
                ?.scrollIntoView({ behavior: "smooth" });
            }}
          >
            <AppstoreOutlined />
            Ringkasan
          </button>
          <button onClick={() => showOrders()}>
            <ShoppingCartOutlined />
            Pesanan<span className={styles.navCount}>8</span>
          </button>
          <button onClick={onManageAccess}>
            <TeamOutlined />
            Pegawai &amp; Hak Akses
          </button>
          <button onClick={onProducts}>
            <InboxOutlined />
            Produk
          </button>
          <p className={styles.navLabel}>SEGERA HADIR</p>
          <span className={styles.inactiveNav}>
            <TeamOutlined />
            Pelanggan
          </span>
          <span className={styles.inactiveNav}>
            <SettingOutlined />
            Pengaturan
          </span>
        </nav>
      </OverlayScrollbarsComponent>
      <div className={styles.sidebarFooter}>
        <i className={styles.greenDot} />
        Mode demo<span>v0.1</span>
      </div>
      <div className={styles.profile}>
        <Avatar>AD</Avatar>
        <div>
          <strong>Admin Demo</strong>
          <small>Studio Store</small>
        </div>
      </div>
    </div>
  );
  return (
    <ConfigProvider
      theme={{
        token: {
          colorPrimary: "#426bce",
          fontFamily:
            "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
          fontSize: 13,
          borderRadius: 6,
          colorBorder: "#e6e8ec",
          colorText: "#28303d",
          controlHeight: 34,
        },
        components: {
          Table: {
            headerBg: "#fafbfc",
            headerColor: "#7b8390",
            rowHoverBg: "#fafbfe",
            cellPaddingBlock: 16,
          },
          Button: { defaultShadow: "none", primaryShadow: "none" },
        },
      }}
    >
      <div className={styles.shell}>
        <aside className={styles.sidebar}>{sidebar}</aside>
        <Drawer
          placement="left"
          width={248}
          open={mobileMenu}
          onClose={() => setMobileMenu(false)}
          styles={{ body: { padding: 0 } }}
          title="Navigasi"
        >
          {sidebar}
        </Drawer>
        <div className={styles.main}>
          <header className={styles.topbar}>
            <div className={styles.breadcrumb}>
              <Button
                className={styles.mobileToggle}
                type="text"
                aria-label="Buka navigasi"
                icon={<MenuOutlined />}
                onClick={() => setMobileMenu(true)}
              />
              <span>Workspace</span>
              <RightOutlined />
              <strong>Ringkasan</strong>
            </div>
            <div className={styles.topActions}>
              <span className={styles.demoLabel}>Data contoh</span>
              <Button
                type="text"
                aria-label="Lihat pesanan perlu diproses"
                icon={<BellOutlined />}
                onClick={() => showOrders(true)}
              />
              <Avatar size={29}>AD</Avatar>
            </div>
          </header>
          <OverlayScrollbarsComponent
            className={styles.contentScroll}
            options={scrollOptions}
            defer
          >
            <main className={styles.content} id="overview">
              <div className={styles.pageHeading}>
                <div>
                  <div className={styles.eyebrow}>STUDIO STORE</div>
                  <h1>Ringkasan</h1>
                  <p>
                    Pantau penjualan dan aktivitas tokomu dalam satu tempat.
                  </p>
                </div>
                <Tag className={styles.dateLabel}>Hari ini · Data demo</Tag>
              </div>
              <div className={styles.notice}>
                <span>
                  <i className={styles.blueDot} />
                  Pratinjau dashboard
                </span>
                <span>Data contoh untuk mengenal workspace Seller Hub.</span>
              </div>
              <section className={styles.metrics} aria-label="Statistik toko">
                {metrics.map((metric) => (
                  <article key={metric.label} className={styles.metric}>
                    <p>{metric.label}</p>
                    <h2>{metric.value}</h2>
                    <div className={styles.metricBottom}>
                      <div>
                        <span className={styles.growth}>↗ {metric.change}</span>
                        <small>vs periode sebelumnya</small>
                      </div>
                      <svg viewBox="0 0 128 44" aria-hidden="true">
                        <polyline
                          points={metric.line}
                          fill="none"
                          stroke={metric.color}
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </div>
                  </article>
                ))}
              </section>
              <section className={styles.orders} id="orders">
                <div className={styles.sectionHeading}>
                  <div>
                    <h2>
                      Pesanan terbaru <span>8</span>
                    </h2>
                    <p>Kelola dan pantau pesanan yang masuk ke tokomu.</p>
                  </div>
                  <Button icon={<DownloadOutlined />} onClick={exportOrders}>
                    Ekspor
                  </Button>
                </div>
                <div className={styles.tabs}>
                  {["Semua pesanan", "Perlu diproses"].map((value) => (
                    <button
                      key={value}
                      className={tab === value ? styles.activeTab : ""}
                      onClick={() => setTab(value)}
                    >
                      {value}
                      {value === "Perlu diproses" && <span>2</span>}
                    </button>
                  ))}
                </div>
                <div className={styles.filters}>
                  <Input
                    prefix={<SearchOutlined />}
                    placeholder="Cari pesanan atau pelanggan…"
                    aria-label="Cari pesanan atau pelanggan"
                    allowClear
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                  />
                  <Select
                    aria-label="Filter status"
                    value={status}
                    onChange={setStatus}
                    options={["Semua status", ...Object.keys(colors)].map(
                      (value) => ({ value, label: value }),
                    )}
                  />
                  <Select
                    aria-label="Filter kanal"
                    value={channel}
                    onChange={setChannel}
                    options={["Semua kanal", "WhatsApp", "Storefront"].map(
                      (value) => ({ value, label: value }),
                    )}
                  />
                </div>
                <OverlayScrollbarsComponent
                  options={scrollOptions}
                  defer
                  className={styles.tableScroll}
                >
                  <Table<Order>
                    rowKey="id"
                    columns={columns}
                    dataSource={filtered}
                    pagination={false}
                    locale={{
                      emptyText: (
                        <Empty
                          image={Empty.PRESENTED_IMAGE_SIMPLE}
                          description="Tidak ada pesanan yang cocok"
                        />
                      ),
                    }}
                  />
                </OverlayScrollbarsComponent>
                <div className={styles.tableFooter}>
                  <span>
                    Menampilkan <strong>{filtered.length}</strong> dari{" "}
                    {orders.length} pesanan demo
                  </span>
                  <span>
                    Klik nomor pesanan untuk detail <RightOutlined />
                  </span>
                </div>
              </section>
              <footer className={styles.pageFooter}>
                <span>Seller Hub</span>
                <span>Ruang untuk bisnismu bertumbuh.</span>
              </footer>
            </main>
          </OverlayScrollbarsComponent>
        </div>
        <Drawer
          title="Detail pesanan demo"
          open={!!selected}
          onClose={() => setSelected(null)}
        >
          {selected && (
            <div className={styles.details}>
              <Tag color={colors[selected.status]}>{selected.status}</Tag>
              <h2>#{selected.id}</h2>
              <p>{selected.customer}</p>
              <hr />
              <p>{selected.product}</p>
              <p>Melalui {selected.channel}</p>
              <h3>{money(selected.total)}</h3>
              <p>Data contoh untuk pratinjau dashboard.</p>
            </div>
          )}
        </Drawer>
      </div>
    </ConfigProvider>
  );
}
