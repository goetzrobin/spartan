import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnMenuImports } from '../index';
import { press } from './brn-menu-filter-testing.test';
import { find, focused, get, settle, until } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div [attr.dir]="dir()">
			<div brnMenu brnMenuFilterProvider [defaultOpen]="true" [modal]="false" [orientation]="orientation()">
				<button brnMenuTrigger data-testid="trigger">Actions</button>
				<div brnMenuPopup *brnMenuPortal data-testid="popup">
					<input brnMenuInput aria-label="Filter actions" data-testid="input" />
					<button data-testid="extra">Extra action</button>
					<input aria-label="Note" data-testid="note" />
					<div brnMenuList>
						<div brnMenuItem>Rename</div>
					</div>
				</div>
			</div>
		</div>
	`,
})
class ExtraControlHost {
	public readonly dir = signal<'ltr' | 'rtl'>('ltr');
	public readonly orientation = signal<'vertical' | 'horizontal'>('vertical');
}

async function render(setUp: (host: ExtraControlHost) => void): Promise<ComponentFixture<ExtraControlHost>> {
	const fixture = TestBed.createComponent(ExtraControlHost);
	setUp(fixture.componentInstance);
	await settle(fixture);
	await until(fixture, () => expect(focused()).toBe('input'));
	return fixture;
}

describe('the key that leaves a menu sideways, on another control of a filterable popup', () => {
	it.each([
		['vertical', 'ltr', 'ArrowLeft'],
		['vertical', 'rtl', 'ArrowRight'],
		['horizontal', 'ltr', 'ArrowUp'],
		['horizontal', 'rtl', 'ArrowUp'],
	] as const)('gives the focus back to the input: %s, %s, %s [menu-151, menu-276]', async (orientation, dir, key) => {
		const fixture = await render((host) => {
			host.orientation.set(orientation);
			host.dir.set(dir);
		});
		get('extra').focus();
		await press(fixture, `{${key}}`);
		expect(focused()).toBe('input');
		expect(find('popup')).not.toBeNull();
	});

	it('moves the caret in another text field', async () => {
		const fixture = await render(() => undefined);
		get('note').focus();
		await press(fixture, 'ab{ArrowLeft}');
		expect(focused()).toBe('note');
		expect((get('note') as HTMLInputElement).selectionStart).toBe(1);
	});
});
