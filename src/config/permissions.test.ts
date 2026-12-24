import { describe, expect, it } from 'vitest';
import { NAVIGATION } from './navigation';
import { ALL_PERMISSIONS, canPerform, PERMISSION_GROUPS } from './permissions';
import { RESOURCES } from './resources';

describe('canPerform', () => {
  it('maps Refine actions to permissions', () => {
    const granted = ['users.view', 'users.update'];
    expect(canPerform(granted, 'users', 'list')).toBe(true);
    expect(canPerform(granted, 'users', 'show')).toBe(true);
    expect(canPerform(granted, 'users', 'edit')).toBe(true);
    expect(canPerform(granted, 'users', 'create')).toBe(false);
    expect(canPerform(granted, 'users', 'delete')).toBe(false);
  });

  it('denies unknown actions and resources, even for a wildcard on the action side', () => {
    expect(canPerform(['*'], 'users', 'explode')).toBe(false);
    expect(canPerform(['*'], undefined, 'list')).toBe(false);
    expect(canPerform([...ALL_PERMISSIONS], 'invoices', 'list')).toBe(false);
  });
});

it('keeps navigation, resources and permissions in sync', () => {
  const known = PERMISSION_GROUPS.map((group) => group.resource) as string[];
  expect(known).toEqual(expect.arrayContaining(RESOURCES.map((resource) => resource.name)));
  expect(known).toEqual(
    expect.arrayContaining(NAVIGATION.flatMap((group) => group.items.map((item) => item.resource))),
  );
});
