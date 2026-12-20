import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnSelectImports } from '../index';
import { accessible, get, settle, until } from './brn-select-testing.test';

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="padding-top: 200px; min-height: 600px">
			<div brnSelect [modal]="modal()">
				<button brnSelectTrigger data-testid="trigger">Open</button>
				<div brnSelectPopup *brnSelectPortal data-testid="popup">
					<div brnSelectItem value="1">1</div>
				</div>
			</div>
			<button>Outside</button>
		</div>
	`,
})
class ModalHost {
	public readonly modal = signal(true);
}

async function opened(modal: boolean): Promise<ComponentFixture<ModalHost>> {
	const fixture = TestBed.createComponent(ModalHost);
	fixture.componentInstance.modal.set(modal);
	await settle(fixture);
	await userEvent.click(get('trigger'));
	await until(fixture, () => {
		expect(accessible('listbox')).not.toBe(null);
	});
	return fixture;
}

function positioner(): Element {
	const element = get('popup').closest('[data-brn-popover-positioner]');
	if (element === null) throw new Error('Select modal spec: the popup has no positioner.');
	return element;
}

describe('<Select.Root /> prop: modal', () => {
	it('should render an internal backdrop when `true` [sel-221]', async () => {
		await opened(true);
		expect(positioner().previousElementSibling?.getAttribute('role')).toBe('presentation');
		expect(positioner().previousElementSibling?.hasAttribute('data-brn-popover-backdrop')).toBe(true);
	});

	it('should not render an internal backdrop when `false` [sel-222]', async () => {
		await opened(false);
		expect(document.querySelector('[data-brn-popover-backdrop]')).toBe(null);
		expect(positioner().previousElementSibling?.getAttribute('role') ?? null).not.toBe('presentation');
	});
});
