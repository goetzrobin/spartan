import { type CompositeHost, focus, get, list, mount, press, walk } from './brn-composite-testing.test';
import type { BrnCompositeLoop } from './model/brn-composite-model';

const NINE = list('1', '2', '3', '4', '5', '6', '7', '8', '9');

function grid(configure: (host: CompositeHost) => void = () => undefined) {
	return mount((host) => {
		host.items.set(NINE);
		host.cols.set(3);
		configure(host);
	});
}

function recording(host: CompositeHost, target: (loop: BrnCompositeLoop) => number): BrnCompositeLoop[] {
	const loops: BrnCompositeLoop[] = [];
	host.loopTarget.set((loop) => {
		loops.push(loop);
		return target(loop);
	});
	return loops;
}

describe('BrnCompositeRoot: a grid', () => {
	it('prevents default for grid navigation outside the configured orientation [cmp-25]', async () => {
		const fixture = await grid((host) => host.orientation.set('horizontal'));
		focus(fixture, get('1'));
		expect(press(fixture, get('1'), 'ArrowDown')).toBe(false);
	});

	it('uniform 1x1 items [cmp-26]', async () => {
		const fixture = await grid((host) => host.enableHomeAndEndKeys.set(true));
		focus(fixture, get('1'));
		expect(walk(fixture, ['ArrowDown', 'ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'ArrowLeft'])).toEqual([
			'4',
			'5',
			'8',
			'7',
			'4',
			'6',
		]);
		expect(get('6')).toHaveAttribute('tabindex', '0');

		focus(fixture, get('9'));
		expect(get('9')).toHaveAttribute('tabindex', '0');
		press(fixture, get('9'), 'Home');
		expect(get('1')).toHaveAttribute('tabindex', '0');
		press(fixture, get('1'), 'End');
		expect(get('9')).toHaveAttribute('tabindex', '0');
	});

	it('calls onLoop while navigating through grid cells [cmp-27]', async () => {
		let loops: BrnCompositeLoop[] = [];
		const fixture = await grid((host) => {
			loops = recording(host, () => 4);
		});
		focus(fixture, get('6'));
		press(fixture, get('6'), 'ArrowRight');

		expect(loops).toEqual([{ key: 'ArrowRight', previousIndex: 5, nextIndex: 3 }]);
		expect(fixture.componentInstance.root().items()[5]?.element).toBe(get('6'));
		expect(get('5')).toHaveAttribute('tabindex', '0');
		expect(get('5')).toHaveFocus();
	});

	it('calls onLoop when looping vertically between rows [cmp-28]', async () => {
		let loops: BrnCompositeLoop[] = [];
		const fixture = await grid((host) => {
			loops = recording(host, (loop) => loop.nextIndex);
		});
		focus(fixture, get('9'));
		press(fixture, get('9'), 'ArrowDown');
		expect(loops).toEqual([{ key: 'ArrowDown', previousIndex: 8, nextIndex: 2 }]);
		expect(get('3')).toHaveFocus();

		press(fixture, get('3'), 'ArrowUp');
		expect(loops[1]).toEqual({ key: 'ArrowUp', previousIndex: 2, nextIndex: 8 });
		expect(loops).toHaveLength(2);
		expect(get('9')).toHaveFocus();
	});

	it('stays on the current item when onLoop returns prevIndex [cmp-29]', async () => {
		let loops: BrnCompositeLoop[] = [];
		const fixture = await grid((host) => {
			host.orientation.set('horizontal');
			loops = recording(host, (loop) => loop.previousIndex);
		});
		focus(fixture, get('9'));

		press(fixture, get('9'), 'ArrowRight');
		expect(loops).toHaveLength(1);
		expect(get('9')).toHaveAttribute('tabindex', '0');
		expect(get('9')).toHaveFocus();

		press(fixture, get('9'), 'ArrowDown');
		expect(loops).toHaveLength(2);
		expect(get('9')).toHaveAttribute('tabindex', '0');
		expect(get('9')).toHaveFocus();
	});

	it('does not loop or call onLoop when loopFocus is disabled [cmp-30]', async () => {
		let loops: BrnCompositeLoop[] = [];
		const fixture = await grid((host) => {
			host.loopFocus.set(false);
			loops = recording(host, (loop) => loop.nextIndex);
		});
		focus(fixture, get('9'));

		press(fixture, get('9'), 'ArrowDown');
		expect(get('9')).toHaveFocus();
		press(fixture, get('9'), 'ArrowRight');
		expect(loops).toEqual([]);
		expect(get('9')).toHaveAttribute('tabindex', '0');
		expect(get('9')).toHaveFocus();
	});

	it('skips disabled indices [cmp-31]', async () => {
		const fixture = await grid((host) => host.disabledIndices.set([4]));
		focus(fixture, get('2'));
		press(fixture, get('2'), 'ArrowDown');
		expect(get('8')).toHaveAttribute('tabindex', '0');
		expect(get('8')).toHaveFocus();
	});

	it('packs items into earlier gaps when dense [cmp-32]', async () => {
		const fixture = await mount((host) => {
			host.cols.set(2);
			host.dense.set(true);
			host.itemSizes.set([
				{ width: 1, height: 1 },
				{ width: 2, height: 1 },
				{ width: 1, height: 1 },
			]);
		});
		focus(fixture, get('1'));

		press(fixture, get('1'), 'ArrowRight');
		expect(get('3')).toHaveAttribute('tabindex', '0');
		expect(get('3')).toHaveFocus();

		press(fixture, get('3'), 'ArrowDown');
		expect(get('2')).toHaveAttribute('tabindex', '0');
		expect(get('2')).toHaveFocus();
	});

	it('leaves the gap empty without dense, so the last item sits below the wide one [ng-cmp-3]', async () => {
		const fixture = await mount((host) => {
			host.cols.set(2);
			host.itemSizes.set([
				{ width: 1, height: 1 },
				{ width: 2, height: 1 },
				{ width: 1, height: 1 },
			]);
		});
		focus(fixture, get('1'));
		expect(walk(fixture, ['ArrowDown', 'ArrowDown'])).toEqual(['2', '3']);
	});

	describe('rtl', () => {
		it('horizontal orientation [cmp-33]', async () => {
			const fixture = await grid((host) => {
				host.dir.set('rtl');
				host.orientation.set('horizontal');
				host.enableHomeAndEndKeys.set(true);
			});
			focus(fixture, get('1'));
			expect(walk(fixture, ['ArrowLeft', 'ArrowLeft', 'ArrowLeft', 'ArrowLeft'])).toEqual(['2', '3', '4', '5']);
			press(fixture, get('5'), 'Home');
			expect(get('1')).toHaveAttribute('tabindex', '0');
			press(fixture, get('1'), 'End');
			expect(get('9')).toHaveAttribute('tabindex', '0');
		});

		it('both horizontal and vertical orientation [cmp-34]', async () => {
			const fixture = await grid((host) => {
				host.dir.set('rtl');
				host.enableHomeAndEndKeys.set(true);
			});
			focus(fixture, get('1'));
			expect(walk(fixture, ['ArrowDown', 'ArrowLeft', 'ArrowDown', 'ArrowRight', 'ArrowUp'])).toEqual([
				'4',
				'5',
				'8',
				'7',
				'4',
			]);
			press(fixture, get('4'), 'End');
			expect(get('9')).toHaveAttribute('tabindex', '0');
			press(fixture, get('9'), 'Home');
			expect(get('1')).toHaveAttribute('tabindex', '0');
		});

		it('uses the forward edge when navigating from a spanning item [cmp-35]', async () => {
			const fixture = await mount((host) => {
				host.dir.set('rtl');
				host.cols.set(3);
				host.itemSizes.set([
					{ width: 1, height: 1 },
					{ width: 2, height: 1 },
					{ width: 1, height: 1 },
				]);
			});
			focus(fixture, get('2'));
			press(fixture, get('2'), 'ArrowLeft');
			expect(get('1')).toHaveAttribute('tabindex', '0');
			expect(get('1')).toHaveFocus();
		});
	});
});
