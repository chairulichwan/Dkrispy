/**
 * Dkrispy APP - Full Fixed Version
 * Responsive + PWA Ready + Supabase Ready
 */

class DkrispyApp {

    constructor() {

        if (!window.SupabaseDkrispy) {
            throw new Error('SupabaseDkrispy not loaded');
        }

        this.api = window.SupabaseDkrispy;

        this.transactions = [];
        this.wallets = [];
        this.currentUser = null;

        this.currentPage = 'home';
        this.historyFilter = 'Semua';

        this.subscription = null;

        this.init();
    }

    // =========================
    // INIT
    // =========================

    async init() {

        this.setupEventListeners();

        await this.onLoad();

    }

    async onLoad() {

        try {

            this.showLoader(true, 'Memuat aplikasi...');

            const user = await this.api.getCurrentUser();

            if (user) {

                this.currentUser = user;

                await this.loadData();

            }

        } catch (err) {

            console.error(err);

        } finally {

            this.showLoader(false);

        }

    }

    setupEventListeners() {

        const txForm = document.getElementById('txForm');

        if (txForm) {

            txForm.addEventListener('submit', (e) =>
                this.handleTxSubmit(e)
            );

        }

        const txType = document.getElementById('txType');

        if (txType) {

            txType.addEventListener('change', () =>
                this.updateCategories()
            );

        }

    }

    // =========================
    // LOADER
    // =========================

    showLoader(show = true, text = 'Loading...') {

        let loader = document.getElementById('globalLoader');

        if (!loader) {

            loader = document.createElement('div');

            loader.id = 'globalLoader';

            loader.innerHTML = `
                <div class="loader-box">
                    <div class="spinner-border text-light mb-3"></div>
                    <div id="loaderText">${text}</div>
                </div>
            `;

            loader.style.cssText = `
                position:fixed;
                inset:0;
                background:rgba(0,0,0,.65);
                z-index:99999;
                display:none;
                align-items:center;
                justify-content:center;
                backdrop-filter:blur(4px);
            `;

            document.body.appendChild(loader);

        }

        const textEl = document.getElementById('loaderText');

        if (textEl) {
            textEl.textContent = text;
        }

        loader.style.display = show ? 'flex' : 'none';

    }

    // =========================
    // ALERT
    // =========================

    showAlert(title, text, icon = 'success') {

        if (window.Swal) {

            return Swal.fire({
                title,
                text,
                icon,
                confirmButtonColor: '#0d6efd'
            });

        }

        alert(text);

    }

    // =========================
    // AUTH
    // =========================

    async handleLogin() {

        try {

            const email = document.getElementById('email')?.value?.trim();

            const password = document.getElementById('password')?.value;

            if (!email || !password) {

                return this.showAlert(
                    'Error',
                    'Email & password wajib diisi',
                    'error'
                );

            }

            this.showLoader(true, 'Login...');

            const result = await this.api.login(email, password);

            if (result.error) {

                throw new Error(result.error);

            }

            await this.onAuthSuccess();

        } catch (err) {

            console.error(err);

            this.showAlert(
                'Login Gagal',
                err.message,
                'error'
            );

        } finally {

            this.showLoader(false);

        }

    }

    async handleRegister() {

        try {

            const email = document.getElementById('email')?.value?.trim();

            const password = document.getElementById('password')?.value;

            if (!email || !password) {

                return this.showAlert(
                    'Error',
                    'Email & password wajib diisi',
                    'error'
                );

            }

            if (password.length < 6) {

                return this.showAlert(
                    'Error',
                    'Password minimal 6 karakter',
                    'error'
                );

            }

            this.showLoader(true, 'Membuat akun...');

            const result = await this.api.register(email, password);

            if (result.error) {

                throw new Error(result.error);

            }

            this.showAlert(
                'Berhasil',
                'Cek email konfirmasi Anda',
                'success'
            );

        } catch (err) {

            console.error(err);

            this.showAlert(
                'Register Gagal',
                err.message,
                'error'
            );

        } finally {

            this.showLoader(false);

        }

    }

    async logout() {

        try {

            const confirm = await Swal.fire({
                title: 'Logout?',
                text: 'Yakin ingin keluar?',
                icon: 'question',
                showCancelButton: true
            });

            if (!confirm.isConfirmed) return;

            this.showLoader(true, 'Logout...');

            const result = await this.api.logout();

            if (result.error) {

                throw new Error(result.error);

            }

            location.reload();

        } catch (err) {

            console.error(err);

            this.showAlert(
                'Logout gagal',
                err.message,
                'error'
            );

        } finally {

            this.showLoader(false);

        }

    }

    async onAuthSuccess() {

        const user = await this.api.getCurrentUser();

        this.currentUser = user;

        await this.loadData();

    }

    // =========================
    // DATA
    // =========================

    async loadData() {

        try {

            this.showLoader(true, 'Loading data...');

            const [
                walletsResult,
                txResult
            ] = await Promise.all([

                this.api.listWallets(this.currentUser.id),

                this.api.listTransactions(this.currentUser.id)

            ]);

            this.wallets = walletsResult?.data || [];

            this.transactions = txResult?.data || [];

            this.updateUI();

            this.setupRealtime();

        } catch (err) {

            console.error(err);

            this.showAlert(
                'Error',
                'Gagal memuat data',
                'error'
            );

        } finally {

            this.showLoader(false);

        }

    }

    async handleTxSubmit(e) {

        e.preventDefault();

        try {

            const formData = Object.fromEntries(
                new FormData(e.target)
            );

            formData.amount = parseInt(formData.amount);

            this.showLoader(true, 'Menyimpan transaksi...');

            const txResult = await this.api.createTransaction({

                ...formData,

                user_id: this.currentUser.id

            });

            if (txResult.error) {

                throw new Error(txResult.error);

            }

            const wallet = this.wallets.find(
                w => w.id == formData.wallet_id
            );

            if (wallet) {

                const newBalance =
                    formData.type === 'Pemasukan'
                        ? wallet.balance + formData.amount
                        : wallet.balance - formData.amount;

                await this.api.updateWalletBalance(
                    formData.wallet_id,
                    newBalance
                );

            }

            e.target.reset();

            this.setTxDateToday();

            const modalEl = e.target.closest('.modal');

            if (modalEl && window.bootstrap) {

                bootstrap.Modal
                    .getInstance(modalEl)
                    ?.hide();

            }

            this.showAlert(
                'Berhasil',
                'Transaksi berhasil disimpan',
                'success'
            );

            await this.loadData();

        } catch (err) {

            console.error(err);

            this.showAlert(
                'Error',
                err.message,
                'error'
            );

        } finally {

            this.showLoader(false);

        }

    }

    // =========================
    // UI
    // =========================

    updateUI() {

        this.updateTotals();

        this.updateWalletsDropdown();

        this.updateCategories();

        this.renderHistory();

        this.renderAssets();

    }

    updateTotals() {

        const total = this.wallets.reduce(
            (sum, w) => sum + Number(w.balance || 0),
            0
        );

        const totalEl =
            document.getElementById('homeTotalNet');

        const walletEl =
            document.getElementById('homeTotalWallet');

        if (totalEl) {
            totalEl.textContent =
                this.api.formatRupiah(total);
        }

        if (walletEl) {
            walletEl.textContent =
                this.api.formatRupiah(total);
        }

    }

    updateWalletsDropdown() {

        const select =
            document.getElementById('walletSelect');

        if (!select) return;

        select.innerHTML = '';

        this.wallets.forEach(wallet => {

            select.innerHTML += `
                <option value="${wallet.id}">
                    ${wallet.name}
                </option>
            `;

        });

    }

    updateCategories() {

        // Placeholder categories

    }

    renderHistory() {

        const container =
            document.getElementById('historyList');

        if (!container) return;

        container.innerHTML = '';

        this.transactions.forEach(tx => {

            container.innerHTML += `
                <div class="card mb-2 border-0 shadow-sm">
                    <div class="card-body">

                        <div class="d-flex justify-content-between">

                            <div>

                                <div class="fw-bold">
                                    ${tx.category || '-'}
                                </div>

                                <small class="text-muted">
                                    ${tx.note || ''}
                                </small>

                            </div>

                            <div class="
                                fw-bold
                                ${tx.type === 'Pemasukan'
                                    ? 'text-success'
                                    : 'text-danger'}
                            ">

                                ${tx.type === 'Pemasukan'
                                    ? '+'
                                    : '-'}
                                ${this.api.formatRupiah(tx.amount)}

                            </div>

                        </div>

                    </div>
                </div>
            `;

        });

    }

    renderAssets() {

        const container =
            document.getElementById('walletList');

        if (!container) return;

        container.innerHTML = '';

        this.wallets.forEach(wallet => {

            container.innerHTML += `
                <div class="card mb-2 shadow-sm border-0">
                    <div class="card-body d-flex justify-content-between">

                        <div>
                            <div class="fw-bold">
                                ${wallet.name}
                            </div>
                        </div>

                        <div class="fw-bold text-primary">
                            ${this.api.formatRupiah(wallet.balance)}
                        </div>

                    </div>
                </div>
            `;

        });

    }

    // =========================
    // HELPERS
    // =========================

    setTxDateToday() {

        const input = document.getElementById('txDate');

        if (!input) return;

        input.value = new Date()
            .toISOString()
            .split('T')[0];

    }

    openAddModal() {

        const modal =
            document.getElementById('addModal');

        if (!modal || !window.bootstrap) return;

        new bootstrap.Modal(modal).show();

    }

    showPage(page) {

        this.currentPage = page;

        document
            .querySelectorAll('.page')
            .forEach(el => el.classList.add('d-none'));

        const target =
            document.getElementById(page);

        if (target) {

            target.classList.remove('d-none');

        }

    }

    setupRealtime() {

        // Optional realtime Supabase

    }

}

// =========================
// INIT GLOBAL
// =========================

let app;

window.addEventListener('load', () => {

    app = new DkrispyApp();

    window.handleLogin = () =>
        app.handleLogin();

    window.handleRegister = () =>
        app.handleRegister();

    window.logout = () =>
        app.logout();

    window.openAddModal = () =>
        app.openAddModal();

    window.showPage = (page) =>
        app.showPage(page);

});

window.DkrispyApp = DkrispyApp;