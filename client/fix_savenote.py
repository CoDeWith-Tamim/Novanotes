import re

with open('app.js', 'r') as f:
    content = f.read()

old_save = """function saveNote(silent = true) {
  if (saveInFlight) return null;   // ✅ prevent concurrent saves
  const title   = DOM.titleInput.value.trim();
  const content = DOM.contentInput.value;
  const tag     = DOM.tagSelect.value;
  const now     = Date.now();
  if (!title && !content.trim()) {
    if (!silent) setStatus('Nothing to save', false);
    return null;
  }
  saveInFlight = true;
  const resolvedTitle = title ||
    content.trim().split('\\n')[0].replace(/[#*`]/g,'').trim().slice(0,60) ||
    'Untitled';
  if (activeId) {
    const idx = notes.findIndex(n => n.id === activeId);
    if (idx !== -1) {
      notes[idx] = { ...notes[idx], title: resolvedTitle, content, tag,
        color: editorColor, pinned: editorPinned, attachment: editorAttach, updated: now };
    }
  } else {
    const note = { id: String(now), title: resolvedTitle, content, tag,
      color: editorColor, pinned: editorPinned, attachment: editorAttach, created: now, updated: now };
    notes.unshift(note);
    activeId = note.id;
  }
  persist();
  saveInFlight = false;   // ✅ release lock
  renderSidebar();
  renderTagFilters();
  setStatus('Auto Saved ✓', true);
  DOM.lastSaved.textContent = 'Saved ' + fmtTime(now);
  return activeId;
}"""

new_save = """async function saveNote(silent = true) {
  if (saveInFlight) return null;
  const title   = DOM.titleInput.value.trim();
  const content = DOM.contentInput.value;
  const tag     = DOM.tagSelect.value;
  const now     = Date.now();
  if (!title && !content.trim()) {
    if (!silent) setStatus('Nothing to save', false);
    return null;
  }
  saveInFlight = true;
  const resolvedTitle = title ||
    content.trim().split('\\n')[0].replace(/[#*`]/g,'').trim().slice(0,60) ||
    'Untitled';

  const payload = { title: resolvedTitle, content, tag,
    color: editorColor, pinned: editorPinned, attachment: editorAttach };

  try {
    let saved;
    if (activeId) {
      const res = await fetch(`${NOTES_URL}/${activeId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error('Update failed');
      saved = await res.json();
      const idx = notes.findIndex(n => n.id === activeId);
      if (idx !== -1) notes[idx] = normalizeNote(saved);
    } else {
      const res = await fetch(NOTES_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error('Create failed');
      saved = await res.json();
      notes.unshift(normalizeNote(saved));
      activeId = saved.id;
    }
    saveInFlight = false;
    renderSidebar();
    renderTagFilters();
    setStatus('Auto Saved ✓', true);
    DOM.lastSaved.textContent = 'Saved ' + fmtTime(now);
    return activeId;
  } catch (err) {
    saveInFlight = false;
    console.error('Save failed:', err);
    setStatus('Save failed — check connection', false);
    toast('Failed to save note — server unreachable?', 'error');
    return null;
  }
}"""

if old_save not in content:
    print("MISMATCH: old saveNote text not found exactly - no changes made.")
else:
    content = content.replace(old_save, new_save)
    with open('app.js', 'w') as f:
        f.write(content)
    print("SUCCESS: saveNote() replaced.")
