// Good / Not yet (or Yes / No) and a note, kept in the page's own storage. Only the owner can read or write them: see the rules in README.md. For anyone else the boxes never appear.
const KEY = 'dogwolf-verdicts', notes = new Map(), waiting = new Set(), shown = new Set(), $ = id => document.getElementById(id);
let db = null, ready = false, mine = false, sending = false, timer = 0;
const say = text => { $('saved').textContent = text; };
const drafts = () => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; } };
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(Object.fromEntries([...waiting].map(id => [id, notes.get(id)])))); } catch { /* it is still sent */ } };
const send = async () => {
  if (!ready || !mine || sending || !waiting.size) return;
  sending = true; say('Saving…');
  for (const id of [...waiting]) {
    const note = notes.get(id);
    try { await db.doc(`verdicts/${id}`).set(note); if (notes.get(id) === note) waiting.delete(id); } catch { sending = false; keep(); say('Not saved yet. Trying again. It is kept in this browser until then.'); clearTimeout(timer); timer = setTimeout(send, 6000); return; }
  }
  sending = false; keep(); if (waiting.size) send(); else say('Saved');
};
const write = (id, round, about, change, wait) => { notes.set(id, { pick: '', note: '', ...notes.get(id), ...change, round, about, at: new Date().toISOString() }); waiting.add(id); keep(); say('Saving…'); clearTimeout(timer); timer = setTimeout(send, wait); for (const f of listeners) f(); }; // the lists that count answers hear of one given here too
const refresh = () => { for (const each of [...shown]) if (each.box.isConnected) each.fill(); else shown.delete(each); };

export const ask = (id, round, about, answers = ['Good', 'Not yet']) => {
  const box = document.createElement('div'), area = document.createElement('textarea'), label = document.createElement('label');
  const buttons = answers.map(text => { const b = document.createElement('button'); b.textContent = text; b.dataset.answer = text; b.onclick = () => { write(id, round, about, { pick: notes.get(id)?.pick === text ? '' : text }, 0); fill(); }; return b; });
  const fill = () => { const { pick = '', note = '' } = notes.get(id) ?? {}; box.hidden = !mine; for (const b of buttons) b.setAttribute('aria-pressed', b.textContent === pick); if (area !== document.activeElement && area.value !== note) area.value = note; };
  box.className = 'ask'; area.rows = 1; label.append('Note', area); area.oninput = () => write(id, round, about, { note: area.value }, 700); area.onblur = send; box.append(...buttons, label); shown.add({ box, fill }); fill(); return box;
};
// For a button that answers several at once.
export const answer = (id, round, about, pick) => { write(id, round, about, { pick }, 0); refresh(); };
export const verdictOf = id => notes.get(id)?.pick ?? '';
export const noteOf = id => notes.get(id) ?? null;
export const everyNote = () => [...notes];
const listeners = []; export const onNotes = f => listeners.push(f);
const tell = () => { refresh(); for (const f of listeners) f(); };

const slow = setTimeout(() => { if (!ready) say('Notes are still loading.'); }, 10000);
(async () => {
  try { db = (await window.claude?.use?.('db')) ?? null; } catch { db = null; }
  if (!db) { clearTimeout(slow); say('Notes are not available here.'); return; }
  db.collection('verdicts').limit(1000).onSnapshot(snap => {
    for (const each of snap.docs) if (!waiting.has(each.id)) { const { pick, note, round, about, at } = each.data(); notes.set(each.id, { pick: String(pick ?? ''), note: String(note ?? ''), round: String(round ?? ''), about: String(about ?? ''), at }); }
    if (!ready) { for (const [id, note] of Object.entries(drafts())) { const old = notes.get(id); if (!old || !(old.at > note.at)) { notes.set(id, note); waiting.add(id); } } ready = true; mine = true; clearTimeout(slow); say(''); send(); }
    tell();
  }, () => { clearTimeout(slow); say(mine ? 'The connection to your notes was lost. Reload the page; what you typed is kept.' : 'Notes are not available here.'); }); // someone who may not read them sees no boxes
})();
