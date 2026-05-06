import { supabase } from './supabase.js'

// LOGIN
export async function login(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password
  })

  if (error) throw error
  return data
}

// REGISTER
export async function register(email, password) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password
  })

  if (error) throw error
  return data
}

// LOGOUT
export async function logout() {
  await supabase.auth.signOut()
}

// GET USER
export async function getUser() {
  const { data } = await supabase.auth.getUser()
  return data.user
}