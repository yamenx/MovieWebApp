/* Client-side demo authentication only; not suitable for production security. */
(function (global) {
  'use strict';
  const db = global.CineStorage;
  if (!db) throw new Error('Load storage.js before auth.js');
  const SESSION_KEY = 'cinescope_session';
  const SESSION_TTL = 8 * 60 * 60 * 1000;
  const norm = value => String(value ?? '').trim().toLowerCase();

  function clearSession() { sessionStorage.removeItem(SESSION_KEY); }
  function currentUser() {
    let s;
    try { s = JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null'); }
    catch (_) { clearSession(); return null; }
    if (!s || !Number.isSafeInteger(Number(s.userId)) || !Number.isFinite(s.createdAt) ||
        Date.now() - s.createdAt > SESSION_TTL || s.createdAt > Date.now() + 60000) {
      clearSession(); return null;
    }
    const user = db.getById('users', Number(s.userId));
    if (!user || !['user', 'admin'].includes(user.role)) { clearSession(); return null; }
    return user;
  }
  function homeFor(role) { return role === 'admin' ? 'admin-dashboard.html' : 'movies.html'; }
  function register({ username, email, password, confirmPassword }) {
    username = String(username ?? '').trim();
    email = String(email ?? '').trim();
    password = String(password ?? '');
    confirmPassword = String(confirmPassword ?? '');
    if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) throw new Error('Username must be 3–20 characters: letters, numbers or underscores.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Enter a valid email address.');
    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9]).{8,}$/.test(password)) throw new Error('Password must have 8+ characters with uppercase, lowercase and a number.');
    if (password !== confirmPassword) throw new Error('Passwords do not match.');
    if (db.find('users', u => norm(u.username) === norm(username)).length) throw new Error('Username is already taken.');
    if (db.find('users', u => norm(u.email) === norm(email)).length) throw new Error('Email is already registered.');
    // Public signup can never assign administrator privileges.
    return db.insert('users', { username, email, password, role: 'user' });
  }
  function login(username, password) {
    const user = db.find('users', u => norm(u.username) === norm(username) && u.password === String(password ?? ''))[0];
    if (!user) throw new Error('Invalid username or password.');
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ userId: user.id, createdAt: Date.now() }));
    return user;
  }
  function logout() { clearSession(); location.replace('login.html'); }
  function guard(requiredRole) {
    const user = currentUser();
    if (!user) { location.replace('login.html'); return null; }
    if (requiredRole && requiredRole !== 'authenticated' && user.role !== requiredRole) {
      location.replace(homeFor(user.role)); return null;
    }
    return user;
  }
  function message(id, text, isError = true) {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = text; el.hidden = !text;
    el.setAttribute('role', isError ? 'alert' : 'status');
  }
  global.CineAuth = Object.freeze({ currentUser, homeFor, register, login, logout, guard, message });
})(window);
