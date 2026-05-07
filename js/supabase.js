

/**
 * Dkrispy APP - Supabase Client (Browser Compatible)
 * No ESM issues, works everywhere
 */

(function(global) {
    'use strict';
    
    // Konfigurasi - GANTI INI DENGAN SUPABASE ANDA!
    const CONFIG = {
        URL: 'https://ehjutuatmwbapiyjgohm.supabase.co',           // ← GANTI
        ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVoanV0dWF0bXdiYXBpeWpnb2htIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzc4NzM4NzUsImV4cCI6MjA5MzQ0OTg3NX0.3S9kcnOX-jwGNG4lwPdYBSDD7MqC4krdciDl2X6c2Wk',                // ← GANTI
        SERVICE_KEY: null                                     // Opsional
    };
    
    // Load Supabase dynamically
    function loadSupabase() {
        return new Promise((resolve, reject) => {
            if (global.supabase) {
                resolve(global.supabase);
                return;
            }
            
            const script = document.createElement('script');
            script.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
            script.onload = () => {
                import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm')
                    .then(({ createClient }) => {
                        global.supabase = createClient(CONFIG.URL, CONFIG.ANON_KEY, {
                            auth: {
                                autoRefreshToken: true,
                                persistSession: true,
                                detectSessionInUrl: true
                            },
                            realtime: {
                                params: { eventsPerSecond: 10 }
                            }
                        });
                        resolve(global.supabase);
                    })
                    .catch(reject);
            };
            script.onerror = reject;
            document.head.appendChild(script);
        });
    }
    
    // Initialize
    let supabasePromise = loadSupabase();
    
    // Export ke global scope (untuk app.js)
    global.SupabaseDkrispy = {
        // Client getter
        getClient: () => supabasePromise.then(client => client),
        
        // Auth Utilities - FIXED ✅
        login: async (email, password) => {
            const supabase = await supabasePromise;
            const { data, error } = await supabase.auth.signInWithPassword({
                email: email.toLowerCase().trim(),
                password
            });
            return {
                data,
                error: error ? formatError(error) : null
            };
        },
        
        register: async (email, password) => {
            const supabase = await supabasePromise;
            const { data, error } = await supabase.auth.signUp({
                email: email.toLowerCase().trim(),
                password,
                options: { data: { name: email.split('@')[0] } }
            });
            return {
                data,
                error: error ? formatError(error) : null
            };
        },
        
        logout: async () => {
            const supabase = await supabasePromise;
            const { error } = await supabase.auth.signOut();
            return { error: error ? formatError(error) : null };
        },
        
        getCurrentUser: async () => {
            const supabase = await supabasePromise;
            const { data: { session } } = await supabase.auth.getSession();
            return session?.user || null;
        },
        
        // Wallet API
        listWallets: async (userId) => {
            const supabase = await supabasePromise;
            const { data, error } = await supabase
                .from('wallets')
                .select('*')
                .eq('user_id', userId)
                .order('name');
            return { data: data || [], error: error ? formatError(error) : null };
        },
        
        createWallet: async (userId, name, balance = 0) => {
            const supabase = await supabasePromise;
            const { data, error } = await supabase
                .from('wallets')
                .insert([{ user_id: userId, name, balance, icon: 'fa-wallet' }])
                .select()
                .single();
            return { data, error: error ? formatError(error) : null };
        },
        
        updateWalletBalance: async (walletId, balance) => {
            const supabase = await supabasePromise;
            const { data, error } = await supabase
                .from('wallets')
                .update({ balance })
                .eq('id', walletId)
                .select()
                .single();
            return { data, error: error ? formatError(error) : null };
        },
        
        // Transaction API
        listTransactions: async (userId, filters = {}) => {
            const supabase = await supabasePromise;
            let query = supabase
                .from('transactions')
                .select('*, wallets(name, balance)')
                .eq('user_id', userId)
                .order('created_at', { ascending: false });
            
            if (filters.type) query = query.eq('type', filters.type);
            
            const { data, error } = await query;
            return { data: data || [], error: error ? formatError(error) : null };
        },
        
        createTransaction: async (txData) => {
            const supabase = await supabasePromise;
            const { data, error } = await supabase
                .from('transactions')
                .insert([txData])
                .select()
                .single();
            return { data, error: error ? formatError(error) : null };
        },
        
        // Realtime
        subscribeTransactions: (userId, callback) => {
            return supabasePromise.then(supabase => 
                supabase.channel('transactions')
                    .on('postgres_changes', 
                        { 
                            event: '*', 
                            schema: 'public', 
                            table: 'transactions',
                            filter: `user_id=eq.${userId}`
                        },
                        callback
                    )
                    .subscribe()
            );
        },
        
        // Utils
        formatError,
        formatRupiah,
        formatDate
    };
    
    // Helper functions
    function formatError(error) {
        if (!error) return null;
        if (error.message.includes('duplicate key')) return 'Data sudah ada';
        if (error.message.includes('invalid')) return 'Format data salah';
        if (error.message.includes('unauthorized')) return 'Akses ditolak';
        if (error.message.includes('email')) return 'Email tidak valid';
        if (error.message.includes('password')) return 'Password salah';
        return error.message || 'Koneksi bermasalah';
    }
    
    function formatRupiah(amount) {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0
        }).format(amount);
    }
    
    function formatDate(dateStr) {
        return new Date(dateStr).toLocaleDateString('id-ID', {
            day: 'numeric', month: 'short', year: 'numeric'
        });
    }
    
})(window);

// Global ready check
window.addEventListener('load', () => {
    console.log('✅ Supabase Dkrispy loaded');
});