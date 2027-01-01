import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveDomainSync, touchDomainTimestamps } from '../../src/services/domain-sync.js';

test('touches only domains changed since the previous saved snapshot', () => {
  const previous = {
    at: 100,
    lists: { daily: [{ id: 'walk', text: 'Walk' }] },
    logs: { journal: [] }
  };
  const current = {
    ...previous,
    lists: { daily: [{ id: 'walk', text: 'Walk outside' }] }
  };

  const result = touchDomainTimestamps(previous, current, 200);

  assert.deepEqual(result.changedDomains, ['routines']);
  assert.equal(result.state.domainAt.routines, 200);
  assert.equal(result.state.domainAt.journals, 100);
});

test('merges newer edits from independent domains instead of replacing the full profile', () => {
  const local = {
    at: 300,
    domainAt: { psyche: 100, routines: 300, journals: 100, finance: 100, kitchen: 100, workspace: 100, other: 100 },
    lists: { daily: ['local routine'] },
    logs: { journal: ['base'] }
  };
  const cloud = {
    at: 250,
    domainAt: { psyche: 100, routines: 100, journals: 250, finance: 100, kitchen: 100, workspace: 100, other: 100 },
    lists: { daily: ['base routine'] },
    logs: { journal: ['cloud journal'] }
  };

  const result = resolveDomainSync(local, cloud);

  assert.equal(result.action, 'merged');
  assert.deepEqual(result.state.lists, local.lists);
  assert.deepEqual(result.state.logs, cloud.logs);
  assert.deepEqual(result.localDomains, ['routines']);
  assert.deepEqual(result.cloudDomains, ['journals']);
  assert.equal(result.shouldWriteCloud, true);
});

test('pauses on divergent edits in the same domain with equal timestamps', () => {
  const local = { at: 100, domainAt: { finance: 100 }, tx: [{ id: 'a', amount: 10 }] };
  const cloud = { at: 100, domainAt: { finance: 100 }, tx: [{ id: 'a', amount: 20 }] };

  const result = resolveDomainSync(local, cloud);

  assert.equal(result.action, 'conflict');
  assert.deepEqual(result.conflicts, ['finance']);
  assert.equal(result.state, null);
});

test('resolves only explicitly selected domain conflicts and advances their timestamps', () => {
  const local = {
    at: 30, domainAt: { finance: 20, kitchen: 30 },
    tx: [{ id: 'local' }], grocery: [{ id: 'local-food' }]
  };
  const cloud = {
    at: 30, domainAt: { finance: 20, kitchen: 30 },
    tx: [{ id: 'cloud' }], grocery: [{ id: 'cloud-food' }]
  };

  const unresolved = resolveDomainSync(local, cloud, { conflictChoices: { finance: 'local' } });
  assert.equal(unresolved.action, 'conflict');
  assert.deepEqual(unresolved.conflicts, ['kitchen']);

  const resolved = resolveDomainSync(local, cloud, {
    conflictChoices: { finance: 'local', kitchen: 'cloud' }
  });
  assert.deepEqual(resolved.resolvedConflicts, ['finance', 'kitchen']);
  assert.deepEqual(resolved.state.tx, [{ id: 'local' }]);
  assert.deepEqual(resolved.state.grocery, [{ id: 'cloud-food' }]);
  assert.equal(resolved.state.domainAt.finance, 21);
  assert.equal(resolved.state.domainAt.kitchen, 31);
  assert.equal(resolved.shouldWriteCloud, true);
  assert.equal(resolved.shouldUpdateLocal, true);
});

test('rejects invalid domain conflict choices', () => {
  const local = { at: 1 };
  const cloud = { at: 1 };
  assert.throws(() => resolveDomainSync(local, cloud, {
    conflictChoices: { finance: 'both' }
  }), /must select local or cloud/);
});

test('retains the established first-sync cloud preference and preserves the local copy', () => {
  const local = { at: 200, lists: { daily: ['local'] } };
  const cloud = { at: 100, lists: { daily: ['cloud'] } };

  const result = resolveDomainSync(local, cloud, { firstSync: true });

  assert.equal(result.action, 'cloud');
  assert.equal(result.preserveLocal, true);
  assert.deepEqual(result.state, cloud);
});

test('rejects invalid profile values and timestamps', () => {
  assert.throws(() => resolveDomainSync(null, null), /Local profile state/);
  assert.throws(() => resolveDomainSync({}, []), /Cloud profile state/);
  assert.throws(() => touchDomainTimestamps({}, {}, -1), /Domain timestamp/);
  assert.throws(() => resolveDomainSync({ domainAt: [] }, null), /Domain timestamps/);
});

test('preserves unknown app fields while merging known domains', () => {
  const local = {
    at: 300,
    domainAt: { routines: 300, other: 300, futureDomain: 150 },
    lists: { daily: ['new'] },
    futureFeature: { keep: 'local' }
  };
  const cloud = {
    at: 200,
    domainAt: { routines: 100, other: 200, futureDomain: 250 },
    lists: { daily: ['old'] },
    futureFeature: { keep: 'cloud' }
  };

  const result = resolveDomainSync(local, cloud);

  assert.equal(result.action, 'local');
  assert.deepEqual(result.state.futureFeature, local.futureFeature);
  assert.equal(result.state.domainAt.futureDomain, 250);
});
