const HOME_CATALOG_VER = "5";

const produk = [
  {
    id: 1,
    judul: "Nokos WA Indonesia",
    harga: 5000,
    status: "TERSEDIA",
    img: "logo-produk.jpg",
    deskripsi: "Bayar QRIS dulu. Setelah transfer, konfirmasi ke admin WhatsApp.",
    fitur: ["Harga Rp 5.000", "Bayar langsung QRIS", "Konfirmasi via WhatsApp"]
  },
  {
    id: 2,
    judul: "Murid Nokos",
    harga: 5000,
    status: "TERSEDIA",
    img: "logo-produk.jpg",
    deskripsi: "Bayar QRIS dulu. Setelah transfer, konfirmasi ke admin WhatsApp.",
    fitur: ["Harga Rp 5.000", "Bayar langsung QRIS", "Konfirmasi via WhatsApp"]
  },
  {
    id: 3,
    judul: "Murid Web ",
    harga: 5000,
    status: "TERSEDIA",
    img: "logo-produk.jpg",
    deskripsi: "Bayar QRIS dulu. Setelah transfer, konfirmasi ke admin WhatsApp.",
    fitur: ["Harga Rp 5.000", "Bayar langsung QRIS", "Konfirmasi via WhatsApp"]
  },
  {
    id: 4,
    judul: "Murid Logo",
    harga: 5000,
    status: "TERSEDIA",
    img: "logo-produk.jpg",
    deskripsi: "Bayar QRIS dulu. Setelah transfer, konfirmasi ke admin WhatsApp.",
    fitur: ["Harga Rp 5.000", "Bayar langsung QRIS", "Konfirmasi via WhatsApp"]
  },
  {
    id: 5,
    judul: "Murid Suntik",
    harga: 3000,
    status: "TERSEDIA",
    img: "logo-produk.jpg",
    deskripsi: "Bayar QRIS dulu. Setelah transfer, konfirmasi ke admin WhatsApp.",
    fitur: ["Harga Rp 3.000", "Bayar langsung QRIS", "Konfirmasi via WhatsApp"]
  },
  {
    id: 6,
    judul: "Apk Auto Sv",
    harga: 1000,
    status: "TERSEDIA",
    img: "logo-produk.jpg",
    deskripsi: "Bayar QRIS dulu. Setelah transfer, konfirmasi ke admin WhatsApp.",
    fitur: ["Harga Rp 1.000", "Bayar langsung QRIS", "Konfirmasi via WhatsApp"]
  },
  {
    id: 7,
    judul: "Web Suntik All Sosmed",
    harga: 3000,
    status: "TERSEDIA",
    img: "logo-produk.jpg",
    deskripsi: "Bayar QRIS dulu. Setelah transfer, konfirmasi ke admin WhatsApp.",
    fitur: ["Harga Rp 3.000", "Bayar langsung QRIS", "Konfirmasi via WhatsApp"]
  }
];

function formatRpProduk(n) {
  return "Rp " + Number(n).toLocaleString("id-ID");
}

function renderProduk() {
  const grid = document.getElementById("produkGrid");
  if (!grid) return;

  try {
    localStorage.setItem("voxyy_produk_ver", HOME_CATALOG_VER);
    const saved = localStorage.getItem("voxyy_produk");
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length) {
        produk.length = 0;
        parsed.forEach(p => produk.push(p));
      }
    }
  } catch (e) {}

  grid.innerHTML = produk.map(p => {
    // Harga produk Home diteruskan sebagai angka murni ke halaman pembayaran utama.
    // Jangan arahkan ke pembayaran-digital.html karena alur kode order utama ada di pembayaran.html.
    const hargaProduk = Number(String(p.harga ?? 0).replace(/[^0-9]/g, "")) || 0;
    const namaProduk = String(p.judul || "Produk Home").trim();
    const params = new URLSearchParams({
      paket: namaProduk,
      total: String(hargaProduk),
      digital: "1",
      source: "home"
    });
    const href = "pembayaran.html?" + params.toString();
    const tombol = hargaProduk > 0
      ? `<a href="${href}" class="btn">Bayar Sekarang</a>`
      : `<span class="btn" style="opacity:.55;cursor:not-allowed;">Harga belum tersedia</span>`;
    return `
    <div class="produk-card">
      <img src="${p.img || "logo.png"}" alt="${p.judul}" onerror="this.src='logo.png'">
      <div class="produk-info">
        <small style="color:#0d47a1;font-size:10px;">${p.status || "TERSEDIA"}</small>
        <h4>${p.judul}</h4>
        <div class="harga">${formatRpProduk(hargaProduk)}</div>
        ${tombol}
      </div>
    </div>`;
  }).join("");
}

function tambahProduk(data) {
  const id = produk.length ? Math.max(...produk.map(p => p.id)) + 1 : 1;
  produk.push({
    id,
    judul: data.judul || "Produk Baru",
    harga: data.harga || 10000,
    status: data.status || "TERSEDIA",
    img: data.img || "logo.png",
    deskripsi: data.deskripsi || "",
    fitur: data.fitur || ["Bayar langsung QRIS"]
  });
  localStorage.setItem("voxyy_produk", JSON.stringify(produk));
  renderProduk();
}


function loadPublicHomeProducts() {
  try {
    if (typeof firebase === "undefined") return;
    if (!firebase.apps.length && window.VoxyyOrders?.FIREBASE_CONFIG) firebase.initializeApp(window.VoxyyOrders.FIREBASE_CONFIG);
    if (!firebase.apps.length) return;
    firebase.database().ref("settings/products/home").on("value", snap => {
      const data = snap.val();
      if (!Array.isArray(data)) return;
      produk.length = 0;
      data.forEach(p => { if (p) produk.push(p); });
      localStorage.setItem("voxyy_produk", JSON.stringify(produk));
      renderProduk();
    }, err => console.error("Gagal memuat produk Home:", err));
  } catch (e) { console.error(e); }
}
document.addEventListener("DOMContentLoaded", () => { renderProduk(); loadPublicHomeProducts(); });
