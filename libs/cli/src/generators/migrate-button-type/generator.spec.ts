import { logger, readJson, type Tree, writeJson } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { migrateButtonTypeGenerator } from './generator';

describe('migrate-button-type generator', () => {
	let tree: Tree;

	beforeEach(() => {
		tree = createTreeWithEmptyWorkspace();
		writeJson(tree, 'package.json', { dependencies: { '@spartan-ng/brain': '^2.0.0' } });
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	it('runs whatever components.json records', async () => {
		writeJson(tree, 'components.json', { appliedMigrations: ['button-type'] });
		tree.write('app/page.html', '<form><button hlmBtn>Save</button></form>');
		await migrateButtonTypeGenerator(tree, { skipFormat: true });

		expect(tree.read('app/page.html', 'utf-8')).toBe('<form><button type="submit" hlmBtn>Save</button></form>');
	});

	it('names the button it leaves and what it does not see, and records that a person took over', async () => {
		const warn = vi.spyOn(logger, 'warn').mockImplementation(() => undefined);
		const info = vi.spyOn(logger, 'info').mockImplementation(() => undefined);
		const template = '<form><button hlmBtn hlmDialogClose>Cancel</button></form>';
		tree.write('app/page.html', template);
		await migrateButtonTypeGenerator(tree, { skipFormat: true });

		expect(tree.read('app/page.html', 'utf-8')).toBe(template);
		expect(warn).toHaveBeenCalledWith(expect.stringContaining('app/page.html:1:7: <button hlmBtn>'));
		expect(info).toHaveBeenCalledWith(expect.stringContaining('is not seen'));
		expect(readJson(tree, 'components.json')).toEqual({ appliedMigrations: ['button-type'] });
	});
});
