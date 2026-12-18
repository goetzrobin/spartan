import { ChangeDetectionStrategy, Component, ErrorHandler } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnSelectImports } from '../index';
import { find, get, settle } from './brn-select-testing.test';

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect>
			<button brnSelectTrigger data-testid="trigger"><brn-select-value /></button>
			<div brnSelectPopup *brnSelectPortal><div brnSelectItemText>Fruits</div></div>
		</div>
	`,
})
class OrphanTextHost {}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect>
			<button brnSelectTrigger data-testid="trigger"><brn-select-value /></button>
			<div brnSelectPopup *brnSelectPortal>
				<div brnSelectItem value="apple"><span brnSelectItemText data-testid="text">Apple</span></div>
			</div>
		</div>
	`,
})
class PlacedTextHost {}

interface Opened {
	readonly errors: readonly string[];
	readonly text: string | null;
}

async function opened(host: typeof OrphanTextHost | typeof PlacedTextHost): Promise<Opened> {
	const errors: unknown[] = [];
	TestBed.configureTestingModule({
		providers: [{ provide: ErrorHandler, useValue: { handleError: (error: unknown) => errors.push(error) } }],
		rethrowApplicationErrors: false,
	});
	const fixture = TestBed.createComponent(host);
	await settle(fixture);
	await userEvent.click(get('trigger'));
	await settle(fixture);
	const text = find('text')?.textContent ?? null;
	fixture.destroy();
	return { errors: errors.map((error) => (error instanceof Error ? error.message : String(error))), text };
}

describe('<Select.ItemText />', () => {
	it('throws a descriptive error when rendered outside <Select.Item> [sel-90]', async () => {
		expect((await opened(OrphanTextHost)).errors).toEqual([
			'BrnSelect: brnSelectItemText must be placed inside an element with brnSelectItem. ' +
				'The text is the label of the item it is placed in. ' +
				'Fix: move it into an element with `brnSelectItem`.',
		]);
	});

	it('renders without an error inside an item', async () => {
		expect(await opened(PlacedTextHost)).toEqual({ errors: [], text: 'Apple' });
	});
});
