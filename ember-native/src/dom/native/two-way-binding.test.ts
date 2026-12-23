/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  bindValue,
  valuePropertyFor,
  type BindableViewLike,
} from './two-way-binding.ts';

type Handler = (data: { value?: unknown }) => void;

function createFakeView(props: Record<string, unknown> = {}) {
  const listeners = new Map<string, Set<Handler>>();
  const writes: string[] = [];
  const state: Record<string, unknown> = { ...props };
  const view = new Proxy(
    {
      on(event: string, handler: Handler) {
        if (!listeners.has(event)) listeners.set(event, new Set());
        listeners.get(event)!.add(handler);
      },
      off(event: string, handler: Handler) {
        listeners.get(event)?.delete(handler);
      },
    } as BindableViewLike,
    {
      get(obj, prop) {
        return prop in obj ? obj[prop as string] : state[prop as string];
      },
      set(_obj, prop, value) {
        writes.push(prop as string);
        state[prop as string] = value;
        return true;
      },
    },
  );
  const emit = (event: string, value: unknown) => {
    listeners.get(event)?.forEach((handler) => handler({ value }));
  };
  return { view, writes, listeners, emit };
}

test('resolves the value property from any spelling of the tag', () => {
  assert.equal(valuePropertyFor('text-field'), 'text');
  assert.equal(valuePropertyFor('TextField'), 'text');
  assert.equal(valuePropertyFor('switch'), 'checked');
  assert.equal(valuePropertyFor('date-picker'), 'date');
  assert.equal(valuePropertyFor('segmented-bar'), 'selectedIndex');
  assert.equal(valuePropertyFor('label'), undefined);
});

test('sets the view from the field initially', () => {
  const { view } = createFakeView({ text: '' });
  bindValue(view, 'text-field', { name: 'Ada' }, 'name');
  assert.equal(view['text'], 'Ada');
});

test('does not rewrite the view when the value is unchanged', () => {
  const { view, writes } = createFakeView({ text: 'Ada' });
  bindValue(view, 'text-field', { name: 'Ada' }, 'name');
  assert.deepEqual(writes, [], 'rewriting text would move the cursor');
});

test('compares dates by time, not identity', () => {
  const { view, writes } = createFakeView({ date: new Date(2026, 0, 1) });
  bindValue(view, 'date-picker', { when: new Date(2026, 0, 1) }, 'when');
  assert.deepEqual(writes, []);
});

test('a change event writes the new value back to the field', () => {
  const { view, emit } = createFakeView({ checked: false });
  const target = { on: false };
  bindValue(view, 'switch', target, 'on');
  emit('checkedChange', true);
  assert.equal(target.on, true);
});

test('property= overrides the default property', () => {
  const { view, emit } = createFakeView({ hint: '' });
  const target = { placeholder: 'Search' };
  bindValue(view, 'text-field', target, 'placeholder', 'hint');
  assert.equal(view['hint'], 'Search');
  emit('hintChange', 'Find');
  assert.equal(target.placeholder, 'Find');
});

test('throws for a tag without a known value property and no property=', () => {
  const { view } = createFakeView();
  assert.throws(
    () => bindValue(view, 'label', { text: '' }, 'text'),
    /doesn't know which property of <label>/,
  );
});

test('teardown stops listening', () => {
  const { view, emit, listeners } = createFakeView({ value: 0 });
  const target = { volume: 0 };
  const teardown = bindValue(view, 'slider', target, 'volume');
  teardown();
  emit('valueChange', 5);
  assert.equal(target.volume, 0);
  assert.equal(listeners.get('valueChange')?.size, 0);
});
