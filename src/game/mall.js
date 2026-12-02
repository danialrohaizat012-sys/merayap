import catalog from '../data/kb-mall.json';

export function showMall(container, products = catalog.produk) {
  const anchors = [];
  for (const product of products) {
    if (!product.nama?.trim()) continue;
    let url;
    try { url = new URL(product.pautan); } catch { continue; }
    if (url.protocol !== 'https:' || url.username || url.password) continue;
    const link = document.createElement('a');
    link.className = 'btn line';
    link.href = url.href;
    link.target = '_blank';
    link.rel = 'sponsored noopener noreferrer';
    link.textContent = product.nama + ' · ' + (product.kedai || url.hostname);
    anchors.push(link);
  }
  const info = document.createElement('p');
  info.textContent = anchors.length
    ? 'Pautan affiliate Merayap. Pembelian dibuat di laman penjual dan Merayap mungkin menerima komisen.'
    : 'Rak KB Mall belum diisi. Singgah lagi nanti.';
  container.replaceChildren(info, ...anchors);
}
