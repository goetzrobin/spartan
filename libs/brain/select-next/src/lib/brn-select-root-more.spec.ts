import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { userEvent } from 'vitest/browser';
import { BrnSelectImports } from '../index';
import { accessible, find, get, settle, until } from './brn-select-testing.test';

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="padding-top: 200px; min-height: 600px">
			<input data-testid="before" />
			<div
				brnSelect
				#select="brnSelect"
				[defaultValue]="initial()"
				[modal]="false"
				[readOnly]="readOnly()"
				(openChange)="openChanges.push($event)"
				(openChangeDetails)="changed($event)"
			>
				<button brnSelectTrigger data-testid="trigger">Open</button>
				<div brnSelectPopup *brnSelectPortal data-testid="popup">
					@if (withList()) {
						<div brnSelectList data-testid="list">
							<div brnSelectItem value="1" data-testid="one">1</div>
							<div brnSelectItem value="2" data-testid="two">2</div>
						</div>
					} @else {
						<div brnSelectItem value="1" data-testid="one">1</div>
						<div brnSelectItem value="2" data-testid="two">2</div>
					}
				</div>
			</div>
			<input data-testid="after" />
			<button data-testid="unmount" (click)="select.api.unmount()">Unmount</button>
		</div>
	`,
})
class MoreHost {
	public readonly initial = signal<string | null>(null);
	public readonly readOnly = signal(false);
	public readonly withList = signal(false);
	public readonly holds = signal(false);
	public readonly openChanges: boolean[] = [];

	public changed(details: BrnPopoverChangeDetails): void {
		if (this.holds()) details.preventUnmountOnClose();
	}
}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect keepMounted [open]="open()" [alignItemWithTrigger]="false">
			<button brnSelectTrigger data-testid="trigger">Open</button>
			<div brnSelectPopup *brnSelectPortal data-testid="popup">
				<div brnSelectScrollUpArrow keepMounted data-testid="up">▲</div>
				<div brnSelectList data-testid="list">
					<div brnSelectItem value="one">One</div>
					<div brnSelectItem value="two">Two</div>
					<div brnSelectItem value="three">Three</div>
				</div>
				<div brnSelectScrollDownArrow keepMounted data-testid="down">▼</div>
			</div>
		</div>
	`,
})
class FractionalScrollHost {
	public readonly open = signal(false);
}

async function render(setup: (host: MoreHost) => void = () => undefined): Promise<ComponentFixture<MoreHost>> {
	const fixture = TestBed.createComponent(MoreHost);
	setup(fixture.componentInstance);
	await settle(fixture);
	return fixture;
}

function listbox(): HTMLElement | null {
	return document.querySelector<HTMLElement>('[role="listbox"]');
}

describe('<Select.Root />', () => {
	describe('prop: actionsRef', () => {
		it('unmounts the select when the `unmount` method is called [sel-229]', async () => {
			const fixture = await render((host) => host.holds.set(true));
			const trigger = get('trigger');

			await userEvent.click(trigger);
			await until(fixture, () => {
				expect(listbox()).not.toBe(null);
			});

			await userEvent.click(trigger);
			await until(fixture, () => {
				expect(trigger.getAttribute('aria-expanded')).toBe('false');
			});
			await settle(fixture);
			expect(listbox()).not.toBe(null);

			get('unmount').click();

			await until(fixture, () => {
				expect(listbox()).toBe(null);
			});
		});

		it('does not leave a tabbable option while closed and kept mounted after tabbing out [sel-231]', async () => {
			const fixture = await render((host) => {
				host.initial.set('1');
				host.holds.set(true);
			});

			await userEvent.click(get('trigger'));
			await until(fixture, () => {
				expect(accessible('listbox')).not.toBe(null);
			});
			const option = get('one');
			option.focus();
			await until(fixture, () => {
				expect(document.activeElement).toBe(option);
			});
			expect(option.getAttribute('tabindex')).toBe('0');

			await userEvent.tab();

			await until(fixture, () => {
				expect(document.activeElement).toBe(get('after'));
			});
			expect(listbox()?.hasAttribute('data-open')).toBe(false);
			expect(option.getAttribute('tabindex')).toBe('-1');
		});
	});

	describe('prop: readOnly', () => {
		it('marks the listbox as readonly when rendered with Select.List [sel-244]', async () => {
			const fixture = await render((host) => {
				host.readOnly.set(true);
				host.withList.set(true);
			});

			await userEvent.click(get('trigger'));
			await until(fixture, () => {
				expect(accessible('listbox')).not.toBe(null);
			});

			expect(accessible('listbox')).toBe(get('list'));
			expect(get('list').getAttribute('aria-readonly')).toBe('true');
		});

		it.each([
			{ name: 'ArrowDown', key: '{ArrowDown}' },
			{ name: 'Enter', key: '{Enter}' },
			{ name: 'Space', key: '[Space]' },
		])('opens the popup with $name [sel-245]', async ({ key }) => {
			const fixture = await render((host) => host.readOnly.set(true));

			get('trigger').focus();
			await userEvent.keyboard(key);

			await until(fixture, () => {
				expect(accessible('listbox')).not.toBe(null);
			});
			expect(fixture.componentInstance.openChanges.length).toBe(1);
			expect(find('one')).not.toBe(null);
		});
	});

	describe('scroll arrows', () => {
		it('normalizes overlapping fractional scroll ranges when toggling scroll arrow visibility [sel-232]', async () => {
			const fixture = TestBed.createComponent(FractionalScrollHost);
			await settle(fixture);
			const list = get('list');
			const scroll = { top: 0.4 };
			const stubbed = ['scrollTop', 'scrollHeight', 'clientHeight'] as const;
			Object.defineProperty(list, 'scrollTop', {
				get: () => scroll.top,
				set: (value: number) => {
					scroll.top = value;
				},
				configurable: true,
			});
			Object.defineProperty(list, 'scrollHeight', { value: 60.6, configurable: true });
			Object.defineProperty(list, 'clientHeight', { value: 60, configurable: true });
			try {
				fixture.componentInstance.open.set(true);
				const upArrow = get('up');
				const downArrow = get('down');

				await until(fixture, () => {
					expect(upArrow.hasAttribute('data-visible')).toBe(true);
				});
				expect(downArrow.hasAttribute('data-visible')).toBe(false);

				scroll.top = 0.2;
				list.dispatchEvent(new Event('scroll'));

				await until(fixture, () => {
					expect(downArrow.hasAttribute('data-visible')).toBe(true);
				});
				expect(upArrow.hasAttribute('data-visible')).toBe(false);
			} finally {
				for (const property of stubbed) Reflect.deleteProperty(list, property);
			}
		});
	});
});
