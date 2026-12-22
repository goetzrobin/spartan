import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { MESSAGES as HELM_BASELINE } from '../../helm-baseline/messages.mjs';
import { staleMessage } from '../../migration/migration-docs.mjs';
import { MESSAGES as PARITY } from '../../parity/parity.mjs';
import { MESSAGES as RATCHET } from '../../ratchet/lib/messages.mjs';
import { MESSAGES as STORY_PAGES } from '../../verify/story-to-test-pages.mjs';
import { fenceProblems } from '../fence-message.mjs';

// The refusals of the check tools, with sample values. Each tool's own tests check the messages it
// builds from real input; these cover what its command line prints.

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const entry = {
	section: 'lint',
	metric: '@typescript-eslint/no-explicit-any',
	library: 'brain',
	baseline: 1,
	current: 2,
};
const LIST = 'libs/cli/src/generators/healthcheck/helm/released-helm-files.json';

const messages = {
	'parity baseline down': PARITY.baseline('popover', 'libs/brain/popover-next/parity/baseline.json', 5, 4),
	'parity baseline up': PARITY.baseline('popover', 'libs/brain/popover-next/parity/baseline.json', 5, 6),
	'parity roadmap': PARITY.roadmap('is not a JSON list'),
	'parity unknown component': PARITY.unknownComponent('nope', ['popover', 'tooltip']),
	'migration-docs stale': staleMessage(),
	'ratchet unparsed': RATCHET.unparsed('parse', ['libs/brain/a.ts:3: Parsing error: x']),
	'ratchet ngc': RATCHET.ngc('brain', 'exit 134', ['FATAL ERROR: heap out of memory']),
	'ratchet style': RATCHET.style('vega', 'nova'),
	'ratchet unknown section': RATCHET.unknownSection('lnt', ['lint', 'types']),
	'ratchet raised': RATCHET.raised([entry]),
	'ratchet absent': RATCHET.absent([entry]),
	'shadcn-snapshot usage': RATCHET.snapshotUsage(),
	'shadcn-snapshot commit': RATCHET.snapshotCommit('/tmp/x', 'fatal: not a git repository'),
	'helm-baseline format': HELM_BASELINE.format(LIST, 2, 3),
	'helm-baseline missing': HELM_BASELINE.missing(LIST, ['accordion/lib/hlm-accordion.ts abc default']),
	'helm-baseline removed': HELM_BASELINE.removed(LIST, 'FETCH_HEAD', ['accordion/lib/hlm-accordion.ts abc default']),
	'helm-baseline base unreadable': HELM_BASELINE.baseUnreadable('origin/main'),
	'helm-baseline format changed': HELM_BASELINE.formatChanged(LIST, 'FETCH_HEAD', 2, 3),
	'helm-baseline prettier': HELM_BASELINE.noPrettierConfig(LIST),
	'story pages usage': STORY_PAGES.usage(),
	'story pages missing': STORY_PAGES.missing(['popovr', 'tabz']),
	'story pages untyped': STORY_PAGES.untyped(['apps/app/src/test-pages/x/x.page.ts:4: `any`']),
	'story pages out of date': STORY_PAGES.outOfDate(['apps/app/src/test-pages/x/a.page.ts'], ['apps/app/x/b.page.ts']),
	'story pages skipped': STORY_PAGES.skipped('apps/ui-stories/stories/x.stories.ts', 'Default', [
		'render is not an inline function',
	]),
	'story pages prettier': STORY_PAGES.noPrettierConfig('apps/app/src/test-pages/x/a.page.ts'),
};

describe('check tool refusals follow the fence-message grammar', () => {
	for (const [name, message] of Object.entries(messages)) {
		it(name, () => assert.deepEqual(fenceProblems(message), [], message));
	}
});

describe('git hook refusals follow the fence-message grammar', () => {
	it('commit-msg refuses a releasing type on a change outside the published libs', () => {
		const repo = mkdtempSync(path.join(tmpdir(), 'fence-hook-'));
		try {
			const bin = path.join(repo, 'bin');
			mkdirSync(bin);
			// The hook runs commitlint first; this test is about the hook's own message.
			writeFileSync(path.join(bin, 'pnpx'), '#!/bin/sh\nexit 0\n');
			chmodSync(path.join(bin, 'pnpx'), 0o755);
			const git = (...args) => execFileSync('git', args, { cwd: repo, stdio: 'pipe' });
			git('init', '-q');
			mkdirSync(path.join(repo, 'apps/app'), { recursive: true });
			writeFileSync(path.join(repo, 'apps/app/x.ts'), 'x\n');
			git('add', '.');
			writeFileSync(path.join(repo, 'msg'), 'feat: change the docs app\n');
			const result = spawnSync('sh', [path.join(ROOT, '.githooks/commit-msg'), 'msg'], {
				cwd: repo,
				encoding: 'utf8',
				env: { ...process.env, PATH: `${bin}:${process.env.PATH}` },
			});
			assert.equal(result.status, 1);
			assert.deepEqual(fenceProblems(result.stderr.trim()), [], result.stderr);
		} finally {
			rmSync(repo, { recursive: true, force: true });
		}
	});
});
