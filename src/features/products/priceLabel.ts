const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});
export function priceLabel(min: number | null, max: number | null) {
  if (min == null || max == null) return "Belum ada harga";
  return min === max
    ? rupiah.format(min)
    : rupiah.format(min) + " – " + rupiah.format(max);
}
