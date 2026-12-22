import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

const ROWS_FILE = 'tools/migration/menu-rows.json';

const fill = (value, names) => {
	if (typeof value === 'string') return value.replace(/%(\w+)%/g, (_, name) => names[name]);
	return Array.isArray(value) ? value.map((item) => fill(item, names)) : value;
};

/**
 * A shared row with the names of one menu. `sameName` is its `by` in the menu that keeps the 1.x name, and `sameNote`
 * what that menu says in place of "Same name.".
 */
function rowFor({ sameName, sameNote = 'Same name.', ...shared }, names) {
	const row = Object.fromEntries(Object.entries(shared).map(([key, value]) => [key, fill(value, names)]));
	if (sameName === undefined || row.from !== row.to) return row;
	const kept = { ...row };
	delete kept.step;
	return { ...kept, by: sameName, note: sameNote };
}

/**
 * The maps of the dropdown menu, the context menu and the menubar, by path, with the rows they share.
 * The three had the same parts in 1.x, so the text of those rows is one time in `menu-rows.json`.
 * A shared row replaces the row of the map with its id, or comes at the end. The other rows stay.
 */
export function menuMaps(root, migrationsDir) {
	const source = path.join(root, ROWS_FILE);
	if (!existsSync(source)) return {};
	const { menus, rows } = JSON.parse(readFileSync(source, 'utf8'));
	return Object.fromEntries(
		Object.entries(menus).map(([menu, names]) => {
			const file = `${migrationsDir}/${menu}-1x.json`;
			const map = JSON.parse(readFileSync(path.join(root, file), 'utf8'));
			const shared = new Map(rows.map((row) => [row.id, rowFor(row, { ...names, menu })]));
			const kept = map.rows.map((row) => shared.get(row.id) ?? row);
			const ids = new Set(map.rows.map((row) => row.id));
			const added = [...shared.values()].filter((row) => !ids.has(row.id));
			return [file, { ...map, rows: [...kept, ...added] }];
		}),
	);
}
