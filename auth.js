/* Ethereal AQ — account service. Only public configuration belongs here. */
(() => {
  'use strict';
  const URL = 'https://zoqmttmlyabtqeaenaeo.supabase.co';
  const KEY = 'sb_publishable_ShOLbEOEiMCM6oWu7HvRzg_yK5bC77e';
  const LOGIN = 'https://tana-ethereal.github.io/ethereal-aq/Login.html';
  const client = window.supabase?.createClient(URL, KEY, {
    auth: { storageKey: 'ethereal-auth', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });
  function ready() {
    if (!client) throw new Error('Authentication service unavailable. Reload the page.');
    return client.auth;
  }
  async function unwrap(promise) {
    const {data, error} = await promise;
    if (error) throw error;
    return data;
  }
  async function register(email, password, username) {
    username = username.trim();
    if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) throw new Error('Use 3–20 letters, numbers or underscores for your player name.');
    if (password.length < 12) throw new Error('Use at least 12 characters for your password.');
    return unwrap(ready().signUp({email: email.trim(), password, options: {
      emailRedirectTo: LOGIN, data: {ign: username}
    }}));
  }
  async function signIn(email, password) {
    return unwrap(ready().signInWithPassword({email: email.trim(), password}));
  }
  async function user() {
    return (await unwrap(ready().getUser())).user;
  }
  async function session() {
    return (await unwrap(ready().getSession())).session;
  }
  async function connectDiscord() {
    const current = await user();
    if (!current) throw new Error('Sign in before connecting Discord.');
    if (current.identities?.some(identity => identity.provider === 'discord')) {
      throw new Error('Discord is already connected to this account.');
    }
    return unwrap(ready().linkIdentity({
      provider: 'discord',
      options: {redirectTo: LOGIN, scopes: 'identify email'}
    }));
  }
  async function role() {
    const current = await user();
    if (!current) throw new Error('Sign in to check your account role.');
    const data = await unwrap(client.from('ethereal_roles')
      .select('role').eq('user_id', current.id).maybeSingle());
    const value = data?.role ?? 'player';
    if (!['owner', 'staff', 'support', 'player'].includes(value)) {
      throw new Error('Unknown account role.');
    }
    return value;
  }
  async function admin(action, payload = {}) {
    if (!(await session())) throw new Error('Sign in first.');
    if (action==='save_item_v6') return unwrap(client.rpc('ethereal_save_item_v6',{p:payload}));
    return unwrap(client.rpc('ethereal_admin_v4', { action, payload }));
  }
  async function catalog() {
    return unwrap(client.rpc('ethereal_catalog_v6'));
  }
  async function createOrder(item, requestId) {
    if (!(await session())) throw new Error('Sign in first.');
    return unwrap(client.rpc('ethereal_order_v5', {
      p_item: item.id, p_request: requestId,
      p_price: item.price, p_currency: item.currency
    }));
  }
  async function checkout(lines) {
    if (!(await session())) throw new Error('Sign in first.');
    return unwrap(client.rpc('ethereal_cart_v6', {p_items:lines}));
  }
  async function myOrders() {
    if (!(await session())) throw new Error('Sign in first.');
    return unwrap(client.rpc('ethereal_my_orders_v5'));
  }
  async function logout() {
    await unwrap(ready().signOut());
  }
  window.ETH = Object.freeze({register, signIn, user, session, role, connectDiscord, admin, catalog, createOrder, checkout, myOrders, logout});
})();
