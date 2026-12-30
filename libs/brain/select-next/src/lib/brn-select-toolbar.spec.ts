import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnCompositeImports } from '@spartan-ng/brain/composite-next';
import { userEvent } from 'vitest/browser';
import { BrnSelectImports } from '../index';
import { get, settle, until } from './brn-select-testing.test';

@Component({
	imports: [BrnSelectImports, BrnCompositeImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div (keydown)="keys.push($event.key)">
			<div brnCompositeRoot role="toolbar" orientation="horizontal" data-testid="toolbar">
				<div brnSelect defaultValue="a">
					<button brnCompositeItem brnSelectTrigger data-testid="trigger"><brn-select-value /></button>
					<div brnSelectPopup *brnSelectPortal="let ctx; container: holder" data-testid="popup">
						@if (field()) {
							<input data-testid="field" value="x" />
						}
						<div brnSelectItem value="a" data-testid="a">a</div>
						<div brnSelectItem value="b" data-testid="b">b</div>
						<div brnSelectItem value="c" data-testid="c">c</div>
					</div>
				</div>
				<button brnCompositeItem data-testid="next">Next</button>
				<div #holder></div>
			</div>
		</div>
	`,
})
class ToolbarHost {
	public readonly field = signal(false);
	public readonly keys: string[] = [];
}

async function opened(field = false): Promise<ComponentFixture<ToolbarHost>> {
	const fixture = TestBed.createComponent(ToolbarHost);
	fixture.componentInstance.field.set(field);
	await settle(fixture);
	get('trigger').focus();
	await userEvent.keyboard('{Enter}');
	await until(fixture, () => {
		expect(get('a')).toHaveAttribute('data-highlighted');
		expect(get('popup').contains(document.activeElement)).toBe(true);
	});
	expect(get('toolbar').contains(get('popup'))).toBe(true);
	fixture.componentInstance.keys.length = 0;
	return fixture;
}

describe('a select in a toolbar', () => {
	it.each([
		{ key: 'ArrowRight', highlighted: 'a' },
		{ key: 'ArrowLeft', highlighted: 'a' },
		{ key: 'ArrowDown', highlighted: 'b' },
		{ key: 'End', highlighted: 'c' },
	])(
		'keeps arrow keys inside the popup when the trigger lives in a toolbar [sel-125]: $key',
		async ({ key, highlighted }) => {
			const fixture = await opened();
			await userEvent.keyboard(`{${key}}`);
			await settle(fixture);
			expect(fixture.componentInstance.keys).toEqual([]);
			expect(get('next')).not.toHaveFocus();
			expect(get('popup').contains(document.activeElement)).toBe(true);
			expect(get(highlighted)).toHaveAttribute('data-highlighted');
		},
	);

	it('lets the toolbar hear a key that neither of them uses', async () => {
		const fixture = await opened();
		await userEvent.keyboard('{F2}');
		await settle(fixture);
		expect(fixture.componentInstance.keys).toEqual(['F2']);
	});

	it('keeps the caret keys of a text field in the popup', async () => {
		const fixture = await opened(true);
		await userEvent.click(get('field'));
		await userEvent.keyboard('{End}{ArrowRight}');
		await settle(fixture);
		expect(fixture.componentInstance.keys).toEqual([]);
		expect(get('field')).toHaveFocus();
	});
});
