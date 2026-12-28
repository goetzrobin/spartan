import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compareShards, reportedFiles } from '../check-shards.mjs';

const XML = `<testsuites><testsuite name="a/x.spec.ts" tests="1"></testsuite><testsuite name="b/y.spec.ts" tests="2"></testsuite></testsuites>`;

test('reads the file of each test suite from a report', () => {
	assert.deepEqual(reportedFiles(XML), ['a/x.spec.ts', 'b/y.spec.ts']);
});

test('passes when each spec file ran one time', () => {
	assert.deepEqual(compareShards(['a/x.spec.ts', 'b/y.spec.ts'], ['b/y.spec.ts', 'a/x.spec.ts']), []);
});

test('names a spec file that ran in no shard', () => {
	const problems = compareShards(['a/x.spec.ts'], ['a/x.spec.ts', 'b/y.spec.ts']);
	assert.equal(problems.length, 1);
	assert.match(problems[0], /^b\/y\.spec\.ts ran in no shard\./);
});

test('names a spec file that ran in two shards', () => {
	const problems = compareShards(['a/x.spec.ts', 'a/x.spec.ts'], ['a/x.spec.ts']);
	assert.equal(problems.length, 1);
	assert.match(problems[0], /^a\/x\.spec\.ts ran in 2 shards\./);
});

test('names a reported file that is not on disk', () => {
	const problems = compareShards(['a/x.spec.ts', 'c/z.spec.ts'], ['a/x.spec.ts']);
	assert.equal(problems.length, 1);
	assert.match(problems[0], /^c\/z\.spec\.ts is in a report but not on disk\./);
});
