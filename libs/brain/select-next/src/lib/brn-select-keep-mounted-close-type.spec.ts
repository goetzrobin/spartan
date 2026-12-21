import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnSelectImports } from '../index';
import { get, settle, until } from './brn-select-testing.test';

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnSelect
			[alignItemWithTrigger]="false"
			[keepMounted]="true"
			[open]="open()"
			(openChange)="open.set($event)"
			[finalFocus]="finalFocus"
		>
			<button brnSelectTrigger data-testid="trigger">Open</button>
			<div brnSelectPopup *brnSelectPortal data-testid="popup">
				<input data-testid="inside-1" />
				<div brnSelectItem value="close" data-testid="close">Close</div>
			</div>
		</div>
	`,
})
class KeepMountedHost {
	public readonly open = signal(false);
	public readonly closeTypes: string[] = [];
	public readonly finalFocus = (_reason: string, closeType: string): boolean => {
		this.closeTypes.push(closeType);
		return true;
	};
}

describe('SelectRoot.test.tsx › popupFocusConformanceTests, keepMounted close type, on the rewrite', () => {
	let fixture: ComponentFixture<KeepMountedHost>;

	beforeEach(() => {
		fixture = TestBed.createComponent(KeepMountedHost);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('clears the keyboard close type before a programmatic close in the next keepMounted session [sel-575]', async () => {
		const host = fixture.componentInstance;
		await settle(fixture);
		await userEvent.click(get('trigger'));
		await until(fixture, () => expect(get('close').checkVisibility()).toBe(true));
		await settle(fixture);
		const popup = get('popup');
		get('inside-1').focus();
		expect(document.activeElement).toBe(get('inside-1'));

		await userEvent.keyboard('{Escape}');
		await until(fixture, () => expect(document.activeElement).toBe(get('trigger')));
		expect(host.closeTypes.at(-1)).toBe('keyboard');
		expect(get('popup')).toBe(popup);
		await until(fixture, () => expect(popup.checkVisibility()).toBe(false));
		host.closeTypes.length = 0;

		host.open.set(true);
		await until(fixture, () => expect(get('close').checkVisibility()).toBe(true));
		await settle(fixture);
		get('inside-1').focus();
		expect(document.activeElement).toBe(get('inside-1'));
		host.open.set(false);

		await until(fixture, () => expect(document.activeElement).toBe(get('trigger')));
		expect(host.closeTypes.at(-1)).toBe('');
		expect(host.closeTypes).not.toContain('keyboard');
		expect(get('popup')).toBe(popup);
		await until(fixture, () => expect(popup.checkVisibility()).toBe(false));
	});
});
