import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { find, get, input, settle, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox [items]="items" [filter]="startsWith">
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList>
					@for (item of items; track item) {
						<div brnComboboxItem [value]="item" [attr.data-testid]="item">{{ item }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class StartsWithHost {
	public readonly items = ['alpha', 'beta', 'alphabet', 'alpine'];
	public readonly startsWith = (item: string, query: string) => item.toLowerCase().startsWith(query);
}

interface Movie {
	readonly id: number;
	readonly english: string;
	readonly romaji: string;
}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox [items]="movies" [filter]="filter" [itemToStringLabel]="label">
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList data-testid="list">
					@for (movie of movies; track movie.id) {
						<div brnComboboxItem [value]="movie" [attr.data-testid]="'movie-' + movie.id">{{ movie.english }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class StringifierHost {
	public readonly movies: readonly Movie[] = [
		{ id: 1, english: 'Spirited Away', romaji: 'Sen to Chihiro no Kamikakushi' },
		{ id: 2, english: 'My Neighbor Totoro', romaji: 'Tonari no Totoro' },
		{ id: 3, english: 'Princess Mononoke', romaji: 'Mononoke Hime' },
	];
	public readonly label = (movie: Movie | null) => movie?.english ?? '';
	public readonly filter = (movie: Movie | null, query: string) =>
		movie !== null && `${movie.english} ${movie.romaji}`.toLowerCase().includes(query.toLowerCase());
}

function shown(id: string): boolean {
	const element = find(id);
	return element !== null && !element.hidden;
}

describe('ComboboxRoot.test.tsx › prop: filter on the rewrite', () => {
	let fixture: ComponentFixture<unknown>;

	afterEach(() => {
		fixture.destroy();
	});

	it('uses custom filter to narrow results [cbx-491]', async () => {
		fixture = TestBed.createComponent(StartsWithHost);
		await settle(fixture);
		await userEvent.type(input(), 'alp');
		await until(fixture, () => {
			expect(shown('beta')).toBe(false);
		});
		expect(shown('alpha')).toBe(true);
		expect(shown('alphabet')).toBe(true);
		expect(shown('alpine')).toBe(true);
	});

	it('resets filtered results after selecting when using a custom search stringifier [cbx-492]', async () => {
		fixture = TestBed.createComponent(StringifierHost);
		await settle(fixture);
		await userEvent.click(input());
		await until(fixture, () => {
			expect(find('list')).not.toBeNull();
		});
		await userEvent.type(input(), 'tonari');
		await until(fixture, () => {
			expect(shown('movie-1')).toBe(false);
		});
		await userEvent.click(get('movie-2'));
		await until(fixture, () => {
			expect(find('list')).toBeNull();
		});
		await userEvent.click(input());
		await until(fixture, () => {
			expect(shown('movie-1')).toBe(true);
		});
	});
});
