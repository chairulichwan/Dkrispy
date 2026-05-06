// /js/supabase.js

import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm'

// 🔐 GANTI
const SUPABASE_URL = 'https://ehjutuatmwbapiyjgohm.supabase.co'
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVoanV0dWF0bXdiYXBpeWpnb2htIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzc4NzM4NzUsImV4cCI6MjA5MzQ0OTg3NX0.3S9kcnOX-jwGNG4lwPdYBSDD7MqC4krdciDl2X6c2Wk'

// INIT
export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY)


// ================= FETCH =================
export async function fetchAppData(limit = 50) {

  const [txRes, assetRes] = await Promise.all([
    supabase
      .from('transactions')
      .select('*')
      .order('date', { ascending: false })
      .limit(limit),

    supabase
      .from('assets')
      .select('*')
  ])

  if (txRes.error || assetRes.error) {
    console.error(txRes.error || assetRes.error)
    return { transactions: [], assets: [] }
  }

  return {
    transactions: txRes.data || [],
    assets: assetRes.data || []
  }
}


// ================= SAVE =================
export async function saveTransaction(p, dbAssets) {

  const { error } = await supabase
    .from('transactions')
    .insert([p])

  if (error) throw error

  const asset = dbAssets.find(a => a.name === p.assetName)
  if (!asset) return

  let newValue = Number(asset.value || 0)

  if (p.type === 'Pengeluaran') newValue -= p.amount
  else newValue += p.amount

  const { error: err2 } = await supabase
    .from('assets')
    .update({ value: newValue })
    .eq('id', asset.id)

  if (err2) throw err2
}


// ================= DELETE =================
export async function deleteTransaction(t, dbAssets) {

  const { error } = await supabase
    .from('transactions')
    .delete()
    .eq('id', t.id)

  if (error) throw error

  const asset = dbAssets.find(a => a.name === t.assetName)
  if (!asset) return

  let newValue = Number(asset.value || 0)

  if (t.type === 'Pengeluaran') newValue += t.amount
  else newValue -= t.amount

  const { error: err2 } = await supabase
    .from('assets')
    .update({ value: newValue })
    .eq('id', asset.id)

  if (err2) throw err2
}


// ================= REALTIME =================
export function subscribeTransactions(callback) {

  return supabase
    .channel('realtime')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'transactions' },
      () => callback()
    )
    .subscribe()
}