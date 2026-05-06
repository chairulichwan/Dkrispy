let currentUser = null
let db = []

// INIT
window.onload = async () => {
  const { data } = await supabase.auth.getUser()
  if (data.user) {
    currentUser = data.user
    showApp()
    loadData()
  } else {
    showLogin()
  }
}


async function initApp() {
  try {
    const { data, error } = await supabase.auth.getUser()

    if (error) throw error

    const user = data.user

    if (!user) {
      showLogin()
    } else {
      currentUser = user
      showMainApp()
      loadData()
    }

  } catch (err) {
    console.error("INIT ERROR:", err)
    showLogin()
  }
}

// UI
function showLogin() {
  document.getElementById('loginPage').classList.remove('d-none')
  document.getElementById('mainApp').classList.add('d-none')
}

function showApp() {
  document.getElementById('loginPage').classList.add('d-none')
  document.getElementById('mainApp').classList.remove('d-none')
}

// AUTH
async function handleRegister() {
  const email = document.getElementById('email').value
  const password = document.getElementById('password').value

  const { error } = await supabase.auth.signUp({ email, password })

  if (error) return alert(error.message)
  alert('Cek email untuk verifikasi!')
}

async function handleLogin() {
  const email = document.getElementById('email').value
  const password = document.getElementById('password').value

  const { error } = await supabase.auth.signInWithPassword({ email, password })

  if (error) return alert(error.message)

  location.reload()
}

async function logout() {
  await supabase.auth.signOut()
  location.reload()
}

// DATA
async function loadData() {
  showSkeleton()

  const { data } = await supabase
    .from('transactions')
    .select('*')
    .order('created_at', { ascending: false })

  db = data || []

  renderHome()
  renderHistory()
}

// RENDER
function renderHome() {
  const total = db.reduce((a,b)=>a+b.amount,0)

  document.getElementById('homeContent').innerHTML = `
    <div class="card">
      <h5>Total</h5>
      <h2>Rp ${total}</h2>
    </div>
  `
}

function renderHistory(limit = 20) {
  const list = db.slice(0, limit)

  document.getElementById('historyContent').innerHTML =
    list.map(t => `
      <div class="card">
        <b>${t.type}</b><br>
        Rp ${t.amount}
      </div>
    `).join('')
}

// SKELETON (ANTI LAG)
function showSkeleton() {
  document.getElementById('homeContent').innerHTML =
    `<div class="card" style="height:80px;opacity:.3"></div>`
}

// ADD DATA
async function addDummy() {
  const { error } = await supabase.from('transactions').insert({
    user_id: currentUser.id,
    type: 'Pemasukan',
    amount: Math.floor(Math.random()*10000)
  })

  if (!error) loadData()
}