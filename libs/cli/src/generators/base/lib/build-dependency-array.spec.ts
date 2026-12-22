import { type Tree, updateJson } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { valid } from 'semver';
import { getCliPackageVersion } from '../../../utils/version-utils';
import type { HlmBaseGeneratorSchema } from '../schema';
import { buildDependencyArray } from './build-dependency-array';

describe('buildDependencyArray', () => {
	let tree: Tree;

	const carouselOptions: HlmBaseGeneratorSchema = {
		name: 'carousel',
		directory: 'libs/ui',
		buildable: false,
		generateAs: 'library',
		importAlias: '@spartan-ng/helm',
		style: 'vega',
		peerDependencies: {
			'embla-carousel': '>=8.0.0 <9.0.0',
			'embla-carousel-angular': '>=21.0.0 <23.0.0',
		},
	};

	beforeEach(() => {
		tree = createTreeWithEmptyWorkspace();
	});

	function setAngularVersion(version: string | null) {
		updateJson(tree, 'package.json', (json) => {
			json.dependencies ??= {};
			if (version === null) {
				delete json.dependencies['@angular/core'];
			} else {
				json.dependencies['@angular/core'] = version;
			}
			return json;
		});
	}

	it('pins embla-carousel-angular to the installed Angular major', () => {
		setAngularVersion('^21.2.9');

		const deps = buildDependencyArray(tree, carouselOptions, '^21.0.0');

		expect(deps['embla-carousel-angular']).toBe('^21.0.0');
		// other peer deps are passed through untouched
		expect(deps['embla-carousel']).toBe('>=8.0.0 <9.0.0');
	});

	it('tracks whatever Angular major is installed', () => {
		setAngularVersion('^22.0.1');

		const deps = buildDependencyArray(tree, carouselOptions, '^22.0.0');

		expect(deps['embla-carousel-angular']).toBe('^22.0.0');
	});

	it('falls back to the declared range when Angular cannot be resolved', () => {
		setAngularVersion(null);

		const deps = buildDependencyArray(tree, carouselOptions, '^21.0.0');

		expect(deps['embla-carousel-angular']).toBe('>=21.0.0 <23.0.0');
	});

	it('does not introduce embla for primitives that do not declare it', () => {
		setAngularVersion('^21.2.9');

		const deps = buildDependencyArray(tree, { ...carouselOptions, name: 'button', peerDependencies: {} }, '^21.0.0');

		expect(deps).not.toHaveProperty('embla-carousel-angular');
	});

	// When the workspace doesn't pin @spartan-ng/cli, brain must fall back to the running cli version rather
	// than a null that crashes nx's catalog check (#1613).
	it('falls back to the running cli version for brain when the workspace has no cli', () => {
		const deps = buildDependencyArray(tree, { ...carouselOptions, name: 'button', peerDependencies: {} }, '^21.0.0');

		expect(deps['@spartan-ng/brain']).toBe(getCliPackageVersion());
		expect(valid(deps['@spartan-ng/brain'])).not.toBeNull();
	});

	it.each([
		['2.0.0', 'tooltip', true],
		['^2.1.0', 'dropdown-menu', true],
		['2.0.0', 'tabs', false],
		['1.11.3', 'tooltip', false],
	])('with the CLI on %s, adds floating-ui for %s: %s', (version, name, added) => {
		updateJson(tree, 'package.json', (json) => ({ ...json, devDependencies: { '@spartan-ng/cli': version } }));

		const deps = buildDependencyArray(tree, { ...carouselOptions, name }, '^21.0.0');

		expect('@floating-ui/dom' in deps).toBe(added);
	});

	it.each([
		['9999.0.0-smoke.1', true],
		['^2.0.0', true],
		['^1.11.3', false],
	])('goes by brain %s of the workspace, not by the one a library names: %s', (brain, added) => {
		updateJson(tree, 'package.json', (json) => ({ ...json, dependencies: { '@spartan-ng/brain': brain } }));
		const peerDependencies = { '@spartan-ng/brain': '1.11.3' };

		const deps = buildDependencyArray(tree, { ...carouselOptions, name: 'select', peerDependencies }, '^21.0.0');

		expect('@floating-ui/dom' in deps).toBe(added);
	});
});
