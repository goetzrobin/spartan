import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnTabsImports } from '../index';
import { BrnTabsList } from './brn-tabs-list';

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs defaultValue="a">
			<div brnTabsPaginatedList #list [loopFocus]="loop" [activateOnFocus]="activateOnFocus()">
				<button brnTabsPaginator="before">Previous</button>
				<div brnTabsPaginatedViewport>
					<div brnTabsPaginatedTrack>
						<div brnTabsPaginatedContent>
							<button brnTabsTrigger value="a">A</button>
							<button brnTabsTrigger value="b">B</button>
						</div>
					</div>
				</div>
				<button brnTabsPaginator="after">Next</button>
			</div>
		</div>
	`,
})
class LoopHost {
	public readonly loop = false;
	public readonly activateOnFocus = signal<boolean | null>(null);
	public readonly list = viewChild.required('list', { read: BrnTabsList });
}

describe('BrnTabsPaginatedList loopFocus', () => {
	it('forwards loopFocus to its tab list', async () => {
		const fixture = TestBed.createComponent(LoopHost);
		fixture.detectChanges();
		await fixture.whenStable();
		expect(fixture.componentInstance.list().loopFocus()).toBe(false);
		fixture.destroy();
	});
});

describe('BrnTabsPaginatedList activateOnFocus', () => {
	it('sets the input of its tab list, and follows a change', async () => {
		const fixture = TestBed.createComponent(LoopHost);
		const host = fixture.componentInstance;
		const label = (text: string): HTMLElement | undefined =>
			Array.from(fixture.nativeElement.querySelectorAll('[brnTabsTrigger]') as NodeListOf<HTMLElement>).find(
				(element) => element.textContent === text,
			);
		fixture.detectChanges();
		await fixture.whenStable();
		expect(host.list().activateOnFocus()).toBeUndefined();
		label('B')?.focus();
		await fixture.whenStable();
		expect(label('A')?.getAttribute('aria-selected')).toBe('true');

		label('A')?.focus();
		host.activateOnFocus.set(true);
		fixture.detectChanges();
		await fixture.whenStable();
		expect(host.list().activateOnFocus()).toBe(true);
		label('B')?.focus();
		await fixture.whenStable();
		expect(label('B')?.getAttribute('aria-selected')).toBe('true');
		fixture.destroy();
	});
});
