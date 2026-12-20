import { ChangeDetectionStrategy, ChangeDetectorRef, Component, computed, inject, signal } from '@angular/core';
import { fireEvent, render, screen } from '@testing-library/angular';
import { BrnCheckboxImports } from '../index';

const imports = [...BrnCheckboxImports];
const allValues = ['a', 'b', 'c'];

function box(testId: string): HTMLElement {
	const button = screen.getByTestId(testId).querySelector<HTMLElement>('button[role="checkbox"]');
	if (button === null) throw new Error(`no checkbox in ${testId}`);
	return button;
}

function checkedValues(values: readonly string[] = allValues): readonly string[] {
	return values.filter((value) => box(value).getAttribute('aria-checked') === 'true');
}

function press(name: string): void {
	fireEvent.click(screen.getByRole('button', { name }));
}

type Mode = 'plain' | 'sync' | 'deferred';

@Component({
	selector: 'brn-test-parent-stored',
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button type="button" (click)="land()">land</button>
		<button type="button" (click)="value.set(['b'])">set outside</button>
		<button type="button" (click)="tick.set(tick() + 1)">rerender</button>
		<div brnCheckboxGroup [value]="shown()" (valueChange)="changed($event)" [allValues]="allValues">
			<brn-checkbox parent data-testid="parent" />
			<brn-checkbox value="a" data-testid="a" />
			<brn-checkbox value="b" data-testid="b" />
			<brn-checkbox value="c" data-testid="c" />
		</div>
	`,
})
class Stored {
	private readonly _changes = inject(ChangeDetectorRef);
	public readonly mode = signal<Mode>('plain');
	public readonly derived = signal(false);
	public readonly exclude = signal<string | null>(null);
	public readonly value = signal<readonly string[]>([]);
	public readonly deferred = signal<readonly (readonly string[])[]>([]);
	public readonly tick = signal(0);
	public readonly allValues = allValues;
	public readonly shown = computed(() => {
		this.tick();
		const value = this.value();
		return this.derived() ? [...value] : value;
	});

	public land(): void {
		const [first = [], ...rest] = this.deferred();
		this.deferred.set(rest);
		this.value.set(first);
	}

	public changed(value: readonly string[]): void {
		switch (this.mode()) {
			case 'deferred': {
				this.deferred.set([...this.deferred(), value]);
				return;
			}
			case 'sync': {
				this.value.set(value);
				this._changes.detectChanges();
				return;
			}
			case 'plain': {
				this.value.set(value.filter((v) => v !== this.exclude()));
				return;
			}
		}
	}
}

interface Props {
	readonly mode?: Mode;
	readonly derived?: boolean;
	readonly exclude?: string;
	readonly defaultValue?: readonly string[];
}

async function renderStored(props: Props = {}) {
	const view = await render(Stored);
	const app = view.fixture.componentInstance;
	app.mode.set(props.mode ?? 'plain');
	app.derived.set(props.derived ?? false);
	app.exclude.set(props.exclude ?? null);
	app.value.set(props.defaultValue ?? []);
	view.detectChanges();
	return view;
}

describe('BrnCheckboxGroup parent, value stored by valueChange, Base UI useCheckboxGroupParent', () => {
	it('keeps the cycle when a change is landed synchronously [cbg-113]', async () => {
		await renderStored({ mode: 'sync', defaultValue: ['a'] });
		fireEvent.click(box('parent'));
		expect(checkedValues()).toEqual(allValues);
		fireEvent.click(box('parent'));
		expect(checkedValues()).toEqual([]);
		fireEvent.click(box('parent'));
		expect(checkedValues()).toEqual(['a']);
	});

	it('keeps the cycle when the handler filters the value [cbg-114]', async () => {
		await renderStored({ exclude: 'c', defaultValue: ['a'] });
		fireEvent.click(box('parent'));
		expect(checkedValues()).toEqual(['a', 'b']);
		fireEvent.click(box('parent'));
		expect(checkedValues()).toEqual([]);
		fireEvent.click(box('parent'));
		expect(checkedValues()).toEqual(['a']);
	});

	it.each([
		{ name: 'an empty', value: [], requested: allValues },
		{ name: 'a full', value: allValues, requested: [] },
		{ name: 'a mixed', value: ['a'], requested: allValues },
	])(
		'retries a parent change when $name group keeps the same selection in a new array [cbg-115]',
		async ({ value, requested }) => {
			const asked = vi.fn();
			const selection = signal<readonly string[]>(value);
			const changed = (next: readonly string[]): void => {
				asked(next);
				selection.set(asked.mock.calls.length === 1 ? [...selection()] : next);
			};
			await render(
				`<div brnCheckboxGroup [value]="selection()" [allValues]="allValues" (valueChange)="changed($event)">
					<brn-checkbox parent data-testid="parent" />
					@for (v of allValues; track v) {
						<brn-checkbox [value]="v" [attr.data-testid]="v" />
					}
				</div>`,
				{ imports, componentProperties: { selection, changed, allValues } },
			);
			expect(checkedValues()).toEqual(value);
			fireEvent.click(box('parent'));
			expect(asked.mock.lastCall?.[0]).toEqual(requested);
			expect(checkedValues()).toEqual(value);
			fireEvent.click(box('parent'));
			expect(asked).toHaveBeenCalledTimes(2);
			expect(asked.mock.lastCall?.[0]).toEqual(requested);
			expect(checkedValues()).toEqual(requested);
		},
	);

	it('keeps a child change that lands after the parent was clicked [cbg-116]', async () => {
		await renderStored({ mode: 'deferred' });
		fireEvent.click(box('a'));
		fireEvent.click(box('parent'));
		expect(checkedValues()).toEqual([]);
		press('land');
		press('land');
		expect(checkedValues()).toEqual(allValues);
		fireEvent.click(box('parent'));
		press('land');
		expect(checkedValues()).toEqual([]);
		fireEvent.click(box('parent'));
		press('land');
		expect(checkedValues()).toEqual(['a']);
	});

	it('returns to a mixed value set from outside while changes are deferred [cbg-117]', async () => {
		await renderStored({ mode: 'deferred' });
		fireEvent.click(box('parent'));
		press('land');
		expect(checkedValues()).toEqual(allValues);
		press('set outside');
		expect(checkedValues()).toEqual(['b']);
		for (const checked of [allValues, [], ['b']]) {
			fireEvent.click(box('parent'));
			press('land');
			expect(checkedValues()).toEqual(checked);
		}
	});

	it('keeps the cycle when a derived value rerenders before a deferred change lands [cbg-118]', async () => {
		await renderStored({ mode: 'deferred', derived: true });
		fireEvent.click(box('a'));
		press('land');
		expect(checkedValues()).toEqual(['a']);
		for (const checked of [allValues, [], ['a']]) {
			fireEvent.click(box('parent'));
			press('rerender');
			press('land');
			expect(checkedValues()).toEqual(checked);
		}
	});
});
