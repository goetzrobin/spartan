import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { fireEvent, render } from '@testing-library/angular';
import { BrnSliderImports } from '../index';
import { byTestId, pointer, thumbInput } from './brn-slider-testing.test';

describe('BrnSlider when its form throws', () => {
	async function renderFailing() {
		const control = new FormControl(10, { nonNullable: true });
		control.setValidators(({ value }) => {
			if (value === 30) throw new Error('validator failed');
			return null;
		});
		const changes: number[] = [];
		const commits: number[] = [];
		await render(
			`<div brnSliderRoot [formControl]="control" (valueChange)="changed($event)" (valueCommitted)="committed($event)">
				<div brnSliderControl data-testid="control" style="display: block; width: 200px; height: 10px">
					<div brnSliderThumb></div>
				</div>
			</div>`,
			{
				imports: [...BrnSliderImports, ReactiveFormsModule],
				componentProperties: {
					control,
					changed: (value: number) => changes.push(value),
					committed: (value: number) => commits.push(value),
				},
			},
		);
		const track = byTestId('control');
		const at = (value: number) => {
			const box = track.getBoundingClientRect();
			return { x: box.left + (box.width * value) / 100, y: box.top + box.height / 2 };
		};
		return { control, changes, commits, track, at };
	}

	async function withErrors(run: () => void): Promise<string[]> {
		const messages: string[] = [];
		const failed = (event: ErrorEvent): void => {
			event.preventDefault();
			event.stopImmediatePropagation();
			messages.push(event.message);
		};
		window.addEventListener('error', failed, { capture: true });
		try {
			run();
		} finally {
			window.removeEventListener('error', failed, { capture: true });
		}
		return [...new Set(messages)];
	}

	it('commits the value it has when the drag ends', async () => {
		const { control, changes, commits, track, at } = await renderFailing();
		const errors = await withErrors(() => {
			pointer('pointerdown', track, at(20));
			pointer('pointermove', document, at(30));
			pointer('pointerup', document, at(30), { buttons: 0 });
		});
		expect(errors).toEqual([expect.stringContaining('validator failed')]);
		expect(control.value).toBe(30);
		expect(changes).toEqual([20]);
		expect(commits).toEqual([30]);
	});

	it('does not commit a key press', async () => {
		const { control, changes, commits } = await renderFailing();
		control.setValue(29);
		const errors = await withErrors(() => {
			thumbInput(0).focus();
			fireEvent.keyDown(thumbInput(0), { key: 'ArrowRight' });
		});
		expect(errors).toEqual([expect.stringContaining('validator failed')]);
		expect(control.value).toBe(30);
		expect(changes).toEqual([]);
		expect(commits).toEqual([]);
	});
});
