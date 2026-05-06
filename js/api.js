import { supabase } from './supabase.js'

export async function addTransaction(payload) {

  const { data: userData } = await supabase.auth.getUser()

  payload.user_id = userData.user.id

  const { error } = await supabase
    .from('transactions')
    .insert([payload])

  if (error) throw error
}