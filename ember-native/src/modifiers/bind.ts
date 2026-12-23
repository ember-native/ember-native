import { modifier } from 'ember-modifier';
import {
  bindValue,
  type BindableViewLike,
  type BindTarget,
} from '../dom/native/two-way-binding.ts';

interface BindSignature {
  Element: Element;
  Args: {
    Positional: [target: object, key: string];
    Named: {
      property?: string;
    };
  };
}

/**
 * Two-way binding for the views that hold a value, like Vue's `v-model`:
 *
 * ```gts
 * <text-field {{bind this 'name'}} />
 * <switch {{bind this.settings 'notifications'}} />
 * <slider {{bind this 'volume'}} />
 * ```
 *
 * The view follows the (tracked) field, and the field follows the user. The
 * property depends on the tag (`text`, `checked`, `value`, `date`, `time`,
 * `selectedIndex`); `property=` picks another one, and is required on other
 * tags.
 */
export default modifier<BindSignature>(
  (element, [target, key], { property }) => {
    const node = element as unknown as {
      tagName: string;
      nativeView?: BindableViewLike;
    };
    if (!node.nativeView) {
      return;
    }

    return bindValue(
      node.nativeView,
      node.tagName,
      target as BindTarget,
      key,
      property,
    );
  },
);
