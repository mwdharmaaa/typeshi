import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_REFERENCE_WIDTH,
  MAX_REFERENCE_WIDTH,
  MIN_REFERENCE_WIDTH,
  clampReferenceWidth,
  closeReferenceItem,
  closeReferencePane,
  createReferenceState,
  openReferenceItem,
  selectReferenceItem,
  setReferenceWidth,
  toggleReferenceMaximized,
} from '../src/reference/reference-state.ts';

const FIRST = { kind: 'code' as const, path: 'src/a.ts', language: 'ts', code: 'const a = 1;\n' };
const SECOND = { kind: 'code' as const, path: 'src/b.ts', language: 'ts', code: 'const b = 2;\n' };

test('reference state starts closed with no tabs and default clamped width', () => {
  const state = createReferenceState();

  assert.equal(state.open, false);
  assert.equal(state.maximized, false);
  assert.deepEqual(state.items, []);
  assert.equal(state.activeId, null);
  assert.equal(state.width, DEFAULT_REFERENCE_WIDTH);
  assert.equal(createReferenceState(10).width, MIN_REFERENCE_WIDTH);
  assert.equal(createReferenceState(5000).width, MAX_REFERENCE_WIDTH);
});

test('opening a reference adds a tab, activates it, and opens the pane', () => {
  const state = openReferenceItem(createReferenceState(), 'm1:0', FIRST);

  assert.equal(state.open, true);
  assert.equal(state.activeId, 'm1:0');
  assert.deepEqual(state.items, [
    { id: 'm1:0', path: 'src/a.ts', language: 'ts', code: 'const a = 1;\n' },
  ]);
});

test('opening an existing reference updates its content in place', () => {
  const first = openReferenceItem(createReferenceState(), 'm1:0', FIRST);
  const second = openReferenceItem(first, 'm1:1', SECOND);
  const updated = openReferenceItem(second, 'm1:0', {
    ...FIRST,
    path: 'src/updated.ts',
    code: 'const a = 3;\n',
  });

  assert.deepEqual(
    updated.items.map((item) => item.id),
    ['m1:0', 'm1:1'],
  );
  assert.equal(updated.activeId, 'm1:0');
  assert.equal(updated.items[0].path, 'src/updated.ts');
  assert.equal(updated.items[0].code, 'const a = 3;\n');
});

test('selecting a tab ignores unknown ids and activates known tabs', () => {
  const first = openReferenceItem(createReferenceState(), 'm1:0', FIRST);
  const second = openReferenceItem(first, 'm1:1', SECOND);

  assert.equal(selectReferenceItem(second, 'missing'), second);
  const selected = selectReferenceItem(second, 'm1:0');
  assert.equal(selected.activeId, 'm1:0');
});

test('closing non-active and active tabs keeps a valid neighbor active', () => {
  const first = openReferenceItem(createReferenceState(), 'm1:0', FIRST);
  const second = openReferenceItem(first, 'm1:1', SECOND);
  const third = openReferenceItem(second, 'm1:2', {
    ...FIRST,
    path: 'src/c.ts',
    code: 'const c = 3;\n',
  });

  const closedInactive = closeReferenceItem(third, 'm1:1');
  assert.equal(closedInactive.activeId, 'm1:2');
  assert.deepEqual(
    closedInactive.items.map((item) => item.id),
    ['m1:0', 'm1:2'],
  );

  const closedActive = closeReferenceItem(closedInactive, 'm1:2');
  assert.equal(closedActive.activeId, 'm1:0');
  assert.equal(closedActive.open, true);
});

test('closing the last tab closes the pane and clears maximize state', () => {
  const opened = toggleReferenceMaximized(
    openReferenceItem(createReferenceState(), 'm1:0', FIRST),
  );
  const closed = closeReferenceItem(opened, 'm1:0');

  assert.deepEqual(closed.items, []);
  assert.equal(closed.activeId, null);
  assert.equal(closed.open, false);
  assert.equal(closed.maximized, false);
});

test('closing the pane hides it without dropping pinned tabs', () => {
  const opened = toggleReferenceMaximized(
    openReferenceItem(createReferenceState(), 'm1:0', FIRST),
  );
  const closed = closeReferencePane(opened);

  assert.equal(closed.open, false);
  assert.equal(closed.maximized, false);
  assert.equal(closed.items.length, 1);
  assert.equal(closed.activeId, 'm1:0');
});

test('reference width clamps to bounds and maximize only toggles while open', () => {
  assert.equal(clampReferenceWidth(Number.NaN), DEFAULT_REFERENCE_WIDTH);
  assert.equal(clampReferenceWidth(100), MIN_REFERENCE_WIDTH);
  assert.equal(clampReferenceWidth(2000), MAX_REFERENCE_WIDTH);
  assert.equal(setReferenceWidth(createReferenceState(), 720).width, 720);

  const closed = createReferenceState();
  assert.deepEqual(toggleReferenceMaximized(closed), closed);

  const opened = openReferenceItem(createReferenceState(), 'm1:0', FIRST);
  const maximized = toggleReferenceMaximized(opened);
  assert.equal(maximized.maximized, true);
  assert.equal(toggleReferenceMaximized(maximized).maximized, false);
});
