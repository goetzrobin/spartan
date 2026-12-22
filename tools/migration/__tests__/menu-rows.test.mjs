import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { menuMaps } from '../menu-rows.mjs';

const own = { id: 'own', from: 'a', to: 'b', by: 'notice', note: 'Own.' };
const menus = { 'dropdown-menu': { Name: 'DropdownMenu' }, menubar: { Name: 'Menubar' } };

describe('shared menu rows', () => {
	let root;

	const write = (file, value) => {
		mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
		writeFileSync(path.join(root, file), JSON.stringify(value));
	};
	const rowsOf = (menu) => menuMaps(root, 'maps')[`maps/${menu}-1x.json`].rows;

	beforeEach(() => {
		root = mkdtempSync(path.join(tmpdir(), 'menu-rows-'));
		for (const menu of Object.keys(menus)) write(`maps/${menu}-1x.json`, { rows: [{ id: 'part', note: 'Old.' }, own] });
	});

	afterEach(() => rmSync(root, { recursive: true }));

	it('does nothing in a root without shared rows', () => {
		assert.deepEqual(menuMaps(root, 'maps'), {});
	});

	it('writes the names of each menu, replaces a row by id, adds a new one and keeps the rest', () => {
		const part = { id: 'part', from: 'x', to: 'hlm%Name%', toAliases: ['hlm-%menu%'], by: 'agent', note: 'New.' };
		write('tools/migration/menu-rows.json', { menus, rows: [part, { ...part, id: 'more' }] });
		const filled = { ...part, to: 'hlmMenubar', toAliases: ['hlm-menubar'] };
		assert.deepEqual(rowsOf('menubar'), [filled, own, { ...filled, id: 'more' }]);
	});

	it('marks a part that keeps its name in one menu, and only there', () => {
		const part = { id: 'part', from: 'hlmDropdownMenuItem', to: 'hlm%Name%Item', by: 'agent', note: 'n', step: 's' };
		write('tools/migration/menu-rows.json', { menus, rows: [{ ...part, sameName: 'nothing' }] });
		const kept = { ...part };
		delete kept.step;
		assert.deepEqual(rowsOf('dropdown-menu')[0], { ...kept, to: part.from, by: 'nothing', note: 'Same name.' });
		assert.deepEqual(rowsOf('menubar')[0], { ...part, to: 'hlmMenubarItem' });

		const rows = [{ ...part, sameName: 'notice', sameNote: 'Same name, but look.' }];
		write('tools/migration/menu-rows.json', { menus, rows });
		const noticed = { ...kept, to: part.from, by: 'notice', note: 'Same name, but look.' };
		assert.deepEqual(rowsOf('dropdown-menu')[0], noticed);
		assert.deepEqual(rowsOf('menubar')[0], { ...part, to: 'hlmMenubarItem' });
	});

	it('names every menu value that the rows of this repo use', () => {
		const source = readFileSync(new URL('../menu-rows.json', import.meta.url), 'utf8');
		const known = JSON.parse(source).menus;
		const used = new Set([...source.matchAll(/%(\w+)%/g)].map(([, name]) => name));
		used.delete('menu');
		for (const names of Object.values(known)) assert.deepEqual(Object.keys(names).sort(), [...used].sort());
	});
});
