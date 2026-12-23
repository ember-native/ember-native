import { normalizeElementName } from '../element-registry.ts';

/**
 * The property holding the user-editable value of each built-in view that has
 * one, keyed by normalized tag name (see `normalizeElementName`), so
 * `<text-field>`, `<TextField>` and `<textfield>` all resolve the same way.
 */
const VALUE_PROPERTY: Record<string, string> = {
  textfield: 'text',
  textview: 'text',
  searchbar: 'text',
  switch: 'checked',
  slider: 'value',
  datepicker: 'date',
  timepicker: 'time',
  listpicker: 'selectedIndex',
  segmentedbar: 'selectedIndex',
  tabview: 'selectedIndex',
};

/** The subset of a NativeScript `Observable` view that binding relies on. */
export interface BindableViewLike {
  on(event: string, handler: (data: { value?: unknown }) => void): void;
  off(event: string, handler: (data: { value?: unknown }) => void): void;
  [property: string]: unknown;
}

export type BindTarget = Record<string, unknown>;

export function valuePropertyFor(tagName: string): string | undefined {
  return VALUE_PROPERTY[normalizeElementName(tagName)];
}

// `Date`s (DatePicker's `date`, TimePicker's `time`) are compared by time, so
// re-rendering with an equal but different `Date` instance is not a change.
function sameValue(a: unknown, b: unknown): boolean {
  if (a instanceof Date && b instanceof Date) {
    return a.getTime() === b.getTime();
  }
  return Object.is(a, b);
}

/**
 * Keeps `view[property]` and `target[key]` in sync both ways: the view is set
 * from the field now, and the field is set from the view on every
 * `<property>Change` event (`textChange`, `checkedChange`, ...). Returns the
 * teardown that stops listening.
 *
 * The view is only written when its value differs, so re-rendering after the
 * user typed doesn't reassign a TextField's `text` (which moves the cursor).
 */
export function bindValue(
  view: BindableViewLike,
  tagName: string,
  target: BindTarget,
  key: string,
  property?: string,
): () => void {
  const name = property ?? valuePropertyFor(tagName);
  if (!name) {
    throw new Error(
      `[ember-native] {{bind}} doesn't know which property of <${tagName}> holds its value; pass property=.`,
    );
  }

  const value = target[key];
  if (!sameValue(view[name], value)) {
    view[name] = value;
  }

  const event = `${name}Change`;
  const changed = (data: { value?: unknown }) => {
    const next = data.value;
    if (!sameValue(target[key], next)) {
      target[key] = next;
    }
  };
  view.on(event, changed);
  return () => view.off(event, changed);
}
