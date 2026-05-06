// ================= FORMAT =================
export function formatIDR(n) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0
  }).format(n || 0)
}

// ================= HOME =================
export function renderHome(dbTx) {

  const container = document.getElementById('homeMainContent')

  const latest = dbTx.slice(0, 5)

  let html = ''

  for (let i = 0; i < latest.length; i++) {
    const t = latest[i]
    const isInc = t.type === 'Pemasukan'

    html += `
      <div class="tx-item">
        <div>${t.category}</div>
        <small>${t.note || '-'} • ${t.date}</small>
        <div class="${isInc ? 'text-emerald' : 'text-rose'}">
          ${isInc ? '+' : '-'} ${formatIDR(t.amount)}
        </div>
      </div>
    `
  }

  container.innerHTML = html || `<p>Belum ada data</p>`
}

// ================= HISTORY =================
export function renderHistory(dbTx, onClick) {

  const container = document.getElementById('historyContent')

  let html = ''

  const list = dbTx.slice(0, 100)

  for (let i = 0; i < list.length; i++) {
    const t = list[i]
    const isInc = t.type === 'Pemasukan'

    html += `
      <div class="tx-item" data-id="${t.id}">
        <div>${t.category}</div>
        <small>${t.note || '-'} • ${t.date}</small>
        <div class="${isInc ? 'text-emerald' : 'text-rose'}">
          ${isInc ? '+' : '-'} ${formatIDR(t.amount)}
        </div>
      </div>
    `
  }

  container.innerHTML = html

  // 🔥 event delegation (super ringan)
  container.onclick = (e) => {
    const item = e.target.closest('.tx-item')
    if (!item) return

    const id = item.dataset.id
    const t = dbTx.find(x => x.id == id)

    if (t) onClick(t)
  }
}