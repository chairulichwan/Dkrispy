/**
 * Dkrispy APP - Main Application
 * Uses global SupabaseDkrispy API
 */

class DkrispyApp {
    constructor() {
        if (!window.SupabaseDkrispy) {
            throw new Error('SupabaseDkrispy not loaded. Check js/supabase.js');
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
    
    async init() {
        document.addEventListener('DOMContentLoaded', () => this.onLoad());
        this.setupEventListeners();
    }
    
    setupEventListeners() {
        const txForm = document.getElementById('txForm');
        if (txForm) {
            txForm.addEventListener('submit', (e) => this.handleTxSubmit(e));
            document.getElementById('txType').addEventListener('change', () => this.updateCategories());
        }
    }
    
    // === AUTH - FIXED ✅ ===
    async handleLogin() {
        const email = document.getElementById('email').value?.trim();
        const password = document.getElementById('password').value;
        
        if (!email || !password) {
            return this.showAlert('Error', 'Email & password wajib diisi', 'error');
        }
        
        this.showLoader(true);
        
        const result = await this.api.login(email, password);
        if (result.error) {
            this.showAlert('Login Gagal', result.error, 'error');
        } else {
            await this.onAuthSuccess();
        }
        
        this.showLoader(false);
    }
    
    async handleRegister() {
        const email = document.getElementById('email').value?.trim();
        const password = document.getElementById('password').value;
        
        if (!email || !password || password.length < 6) {
            return this.showAlert('Error', 'Password minimal 6 karakter', 'error');
        }
        
        this.showLoader(true, 'Membuat akun...');
        
        const result = await this.api.register(email, password);
        if (result.error) {
            this.showAlert('Gagal Daftar', result.error, 'error');
        } else {
            this.showAlert('Success!', 'Cek email konfirmasi Anda!', 'success');
        }
        
        this.showLoader(false);
    }
    
    async logout() {
        const result = await Swal.fire({
            title: 'Logout?',
            text: 'Data aman di cloud',
            icon: 'question',
            showCancelButton: true
        });
        
        if (result.isConfirmed) {
            const logoutResult = await this.api.logout();
            if (logoutResult.error) {
                this.showAlert('Error', logoutResult.error, 'error');
            }
        }
    }
    
    // === DATA OPERATIONS ===
    async loadData() {
        this.showLoader(true, 'Loading data...');
        
        const [userResult, walletsResult, txResult] = await Promise.all([
            this.api.getCurrentUser(),
            this.api.listWallets(this.currentUser.id),
            this.api.listTransactions(this.currentUser.id)
        ]);
        
        this.currentUser = userResult;
        this.wallets = walletsResult.data;
        this.transactions = txResult.data;
        
        this.updateUI();
        this.setupRealtime();
        
        this.showLoader(false);
    }
    
    async handleTxSubmit(e) {
        e.preventDefault();
        const formData = Object.fromEntries(new FormData(e.target));
        formData.amount = parseInt(formData.amount);
        
        this.showLoader(true);
        
        try {
            // Create transaction
            const txResult = await this.api.createTransaction({
                ...formData,
                user_id: this.currentUser.id
            });
            
            if (txResult.error) throw new Error(txResult.error);
            
            // Update wallet balance
            const walletResult = await this.api.updateWalletBalance(
                formData.wallet_id, 
                this.wallets.find(w => w.id == formData.wallet_id).balance + 
                (formData.type === 'Pemasukan' ? formData.amount : -formData.amount)
            );
            
            if (walletResult.error) throw new Error(walletResult.error);
            
            // Reset form
            e.target.reset();
            this.setTxDateToday();
            bootstrap.Modal.getInstance(e.target.closest('.modal')).hide();
            
            this.showAlert('✅ Berhasil', 'Transaksi tersimpan!', 'success');
            await this.loadData(); // Refresh
            
        } catch (error) {
            this.showAlert('❌ Error', error.message, 'error');
        } finally {
            this.showLoader(false);
        }
    }
    
    // === UI ===
    updateUI() {
        this.updateTotals();
        this.updateWalletsDropdown();
        this.updateCategories();
        this.renderHistory();
        this.renderAssets();
    }
    
    updateTotals() {
        const total = this.wallets.reduce((sum, w) => sum + w.balance, 0);
        document.getElementById('homeTotalNet').textContent = this.api.formatRupiah(total);
        document.getElementById('homeTotalWallet').textContent = this.api.formatRupiah(total);
    }
    
    // ... [sisa method sama seperti sebelumnya]
}

// Initialize globally
let app;
window.addEventListener('load', () => {
    app = new DkrispyApp();
    
    // Global onclick handlers
    window.handleLogin = () => app.handleLogin();
    window.handleRegister = () => app.handleRegister();
    window.logout = () => app.logout();
    window.openAddModal = () => app.openAddModal();
    window.showPage = (page, el, title) => app.showPage(page, el, title);
});

// Export untuk debugging
window.DkrispyApp = DkrispyApp;