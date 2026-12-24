/** `resetOptions` for `values`: fresh data must not overwrite what the user is typing. */
export const KEEP_EDITS = { keepDirtyValues: true, keepDirty: true };

/**
 * For `reset()` after saving: the submitted values become the new baseline, and
 * edits made while the request was running stay. `reset()` also applies the
 * form's `resetOptions`, so `KEEP_EDITS` has to be switched off here.
 */
export const MARK_SAVED = { keepValues: true, keepDirtyValues: false, keepDirty: false };
