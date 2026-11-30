/* Centralized browser storage for the CineScope demonstration app. */
(function (global) {
  'use strict';
  const PREFIX = 'cinescope_';
  const TABLES = new Set(['users', 'movies', 'reviews']);

  function key(table) {
    if (!TABLES.has(table)) throw new Error('Unknown table: ' + table);
    return PREFIX + table;
  }
  function read(table) {
    const raw = localStorage.getItem(key(table));
    if (raw === null) return [];
    let rows;
    try { rows = JSON.parse(raw); }
    catch (_) { throw new Error('Stored ' + table + ' data is corrupted. No changes were made.'); }
    if (!Array.isArray(rows)) throw new Error('Stored ' + table + ' data is invalid. No changes were made.');
    const ids = new Set();
    for (const row of rows) {
      if (!row || typeof row !== 'object' || !Number.isSafeInteger(row.id) || row.id < 1 || ids.has(row.id)) {
        throw new Error('Stored ' + table + ' records contain an invalid or duplicate ID.');
      }
      ids.add(row.id);
    }
    return rows;
  }
  function write(table, rows) {
    localStorage.setItem(key(table), JSON.stringify(rows));
  }
  function getAll(table) { return read(table); }
  function getById(table, id) {
    const n = Number(id);
    if (!Number.isSafeInteger(n) || n < 1) return null;
    return read(table).find(row => row.id === n) || null;
  }
  function nextId(table, rows) {
    const counterKey = key(table) + '_nextId';
    const stored = Number(localStorage.getItem(counterKey));
    const max = rows.reduce((m, row) => Math.max(m, row.id), 0);
    const id = Number.isSafeInteger(stored) && stored > max ? stored : max + 1;
    if (!Number.isSafeInteger(id) || id < 1) throw new Error('Unable to allocate a valid ID.');
    localStorage.setItem(counterKey, String(id + 1));
    return id;
  }
  function insert(table, record) {
    if (!record || typeof record !== 'object' || Array.isArray(record)) throw new TypeError('A record object is required.');
    const rows = read(table);
    const { id: ignored, ...fields } = record;
    const created = { ...fields, id: nextId(table, rows) };
    rows.push(created);
    write(table, rows);
    return created;
  }
  function update(table, id, changes) {
    if (!changes || typeof changes !== 'object' || Array.isArray(changes)) throw new TypeError('An update object is required.');
    const n = Number(id);
    if (!Number.isSafeInteger(n) || n < 1) return null;
    const rows = read(table);
    const i = rows.findIndex(row => row.id === n);
    if (i < 0) return null;
    const { id: ignored, ...safe } = changes;
    rows[i] = { ...rows[i], ...safe, id: n };
    write(table, rows);
    return rows[i];
  }
  function remove(table, id) {
    const n = Number(id);
    if (!Number.isSafeInteger(n) || n < 1) return false;
    const rows = read(table);
    const remaining = rows.filter(row => row.id !== n);
    if (remaining.length === rows.length) return false;
    write(table, remaining);
    return true;
  }
  function find(table, predicate) {
    if (typeof predicate !== 'function') throw new TypeError('find requires a predicate function.');
    return read(table).filter(predicate);
  }
  function initializeSharedMovies() {
    const movieKey = key('movies');
    if (localStorage.getItem(movieKey) !== null) return;
    const source = global.CINESCOPE_SHARED_MOVIES;
    if (!Array.isArray(source)) return;
    const seen = new Set();
    const rows = [];
    source.forEach(row => {
      if (!row || !Number.isSafeInteger(row.id) || row.id < 1 || seen.has(row.id) ||
          typeof row.title !== 'string' || !row.title.trim()) return;
      seen.add(row.id);
      rows.push({
        id: row.id, title: row.title.trim(), genre: String(row.genre || ''),
        releaseYear: Number(row.releaseYear) || 0, director: String(row.director || ''),
        description: String(row.description || ''), createdBy: Number(row.createdBy) || 0,
        poster: typeof row.poster === 'string' && /^data:image\/(?:jpeg|png|webp);base64,/.test(row.poster) ? row.poster : null
      });
    });
    try {
      write('movies', rows);
      localStorage.setItem(movieKey + '_nextId', String(rows.reduce((m, row) => Math.max(m, row.id), 0) + 1));
    } catch (error) { console.warn('Movie catalog initialization failed:', error); }
  }
  initializeSharedMovies();
  global.CineStorage = Object.freeze({ getAll, getById, insert, update, remove, find });
})(window);
