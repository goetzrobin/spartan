import { focus, focused, get, list, mount, press, settle, tabIndexes, walk } from './brn-composite-testing.test';

describe('BrnCompositeRoot: a list', () => {
	it('does not add aria-orientation when orientation is set [cmp-11]', async () => {
		await mount((host) => host.orientation.set('horizontal'));
		expect(get('root')).not.toHaveAttribute('aria-orientation');
	});

	it('controlled mode [cmp-12]', async () => {
		const fixture = await mount((host) => host.highlightedIndex.set(0));
		const host = fixture.componentInstance;
		focus(fixture, get('1'));
		expect(get('1')).toHaveAttribute('tabindex', '0');

		expect(walk(fixture, ['ArrowDown', 'ArrowDown', 'ArrowUp', 'ArrowUp'])).toEqual(['2', '3', '2', '1']);
		expect(host.changes).toEqual([1, 2, 1, 0]);
		expect(tabIndexes('1', '2', '3')).toEqual(['0', '-1', '-1']);

		host.highlightedIndex.set(2);
		await settle(fixture);
		expect(tabIndexes('1', '2', '3')).toEqual(['-1', '-1', '0']);
		expect(host.changes).toEqual([1, 2, 1, 0]);
	});

	it('uncontrolled mode [cmp-13]', async () => {
		const fixture = await mount();
		focus(fixture, get('1'));

		press(fixture, get('1'), 'ArrowDown');
		expect(get('2')).toHaveAttribute('tabindex', '0');
		expect(get('2')).toHaveFocus();

		press(fixture, get('2'), 'ArrowDown');
		expect(get('3')).toHaveAttribute('tabindex', '0');
		expect(get('3')).toHaveFocus();

		press(fixture, get('3'), 'ArrowUp');
		expect(get('2')).toHaveAttribute('tabindex', '0');
		expect(get('2')).toHaveFocus();

		press(fixture, get('2'), 'ArrowUp');
		expect(get('1')).toHaveAttribute('tabindex', '0');
		expect(get('1')).toHaveFocus();
	});

	it('keeps native input behavior when the native target differs from the synthetic target [cmp-15]', async () => {
		const fixture = await mount((host) => {
			host.orientation.set('horizontal');
			host.items.set(list('1', '2'));
		});
		const root = get('root');
		const input = document.createElement('input');
		input.type = 'text';
		input.value = 'abcd';
		input.setSelectionRange(2, 2);
		const from = <Dispatched extends Event>(event: Dispatched): Dispatched => {
			Object.defineProperty(event, 'composedPath', { configurable: true, value: () => [input, root] });
			return event;
		};

		root.dispatchEvent(from(new FocusEvent('focusin', { bubbles: true })));
		expect(input.selectionStart).toBe(0);
		expect(input.selectionEnd).toBe(4);

		focus(fixture, get('1'));
		input.setSelectionRange(1, 1);
		root.dispatchEvent(from(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true })));
		fixture.detectChanges();
		expect(get('1')).toHaveFocus();
		expect(get('2')).not.toHaveFocus();
	});

	it.each([
		{ orientation: 'horizontal' as const, key: 'ArrowRight', prevented: true },
		{ orientation: 'horizontal' as const, key: 'ArrowDown', prevented: false },
		{ orientation: 'vertical' as const, key: 'ArrowDown', prevented: true },
		{ orientation: 'vertical' as const, key: 'ArrowRight', prevented: false },
		{ orientation: 'both' as const, key: 'ArrowRight', prevented: true },
		{ orientation: 'both' as const, key: 'ArrowDown', prevented: true },
	])(
		'sets default prevention to $prevented for $key with $orientation orientation [cmp-16]',
		async ({ orientation, key, prevented }) => {
			const fixture = await mount((host) => {
				host.orientation.set(orientation);
				host.items.set(list('1', '2'));
			});
			focus(fixture, get('1'));
			expect(press(fixture, get('1'), key)).toBe(!prevented);
		},
	);

	it('updates the order of items [cmp-17]', async () => {
		const fixture = await mount();
		fixture.componentInstance.items.set(list('1', '3', '2'));
		await settle(fixture);
		focus(fixture, get('1'));
		press(fixture, get('1'), 'ArrowDown');
		expect(get('3')).toHaveFocus();
	});

	describe('Home and End keys', () => {
		it('Home key moves focus to the first item [cmp-19]', async () => {
			const fixture = await mount((host) => host.enableHomeAndEndKeys.set(true));
			focus(fixture, get('3'));
			press(fixture, get('3'), 'Home');
			expect(get('1')).toHaveAttribute('tabindex', '0');
			expect(get('1')).toHaveFocus();
		});

		it('End key moves focus to the last item [cmp-20]', async () => {
			const fixture = await mount((host) => host.enableHomeAndEndKeys.set(true));
			focus(fixture, get('1'));
			press(fixture, get('1'), 'End');
			expect(get('3')).toHaveAttribute('tabindex', '0');
			expect(get('3')).toHaveFocus();
		});

		it('leaves Home and End to the browser unless they are enabled [ng-cmp-2]', async () => {
			const fixture = await mount();
			focus(fixture, get('2'));
			expect(press(fixture, get('2'), 'End')).toBe(true);
			expect(press(fixture, get('2'), 'Home')).toBe(true);
			expect(focused()).toBe('2');
		});
	});

	it('calls onLoop and uses its return value [cmp-21]', async () => {
		const loops: unknown[] = [];
		const fixture = await mount((host) => {
			host.items.set(list('1', '2', '3', '4', '5', '6', '7', '8', '9'));
			host.loopTarget.set((loop) => {
				loops.push(loop);
				return 1;
			});
		});
		focus(fixture, get('9'));
		press(fixture, get('9'), 'ArrowDown');

		expect(loops).toEqual([{ key: 'ArrowDown', previousIndex: 8, nextIndex: 0 }]);
		expect(fixture.componentInstance.root().items()[8]?.element).toBe(get('9'));
		expect(get('2')).toHaveAttribute('tabindex', '0');
		expect(get('2')).toHaveFocus();
	});

	it('does not loop or call onLoop when loopFocus is disabled [cmp-22]', async () => {
		const loops: unknown[] = [];
		const fixture = await mount((host) => {
			host.items.set(list('1', '2', '3', '4', '5', '6', '7', '8', '9'));
			host.loopFocus.set(false);
			host.loopTarget.set((loop) => {
				loops.push(loop);
				return loop.nextIndex;
			});
		});
		focus(fixture, get('9'));
		press(fixture, get('9'), 'ArrowDown');

		expect(loops).toEqual([]);
		expect(get('9')).toHaveAttribute('tabindex', '0');
		expect(get('9')).toHaveFocus();
	});

	describe('rtl', () => {
		it('horizontal orientation [cmp-23]', async () => {
			const fixture = await mount((host) => {
				host.dir.set('rtl');
				host.orientation.set('horizontal');
			});
			focus(fixture, get('1'));
			press(fixture, get('1'), 'ArrowDown');
			expect(focused()).toBe('1');
			expect(walk(fixture, ['ArrowLeft', 'ArrowLeft', 'ArrowRight', 'ArrowRight', 'ArrowRight'])).toEqual([
				'2',
				'3',
				'2',
				'1',
				'3',
			]);
			expect(get('3')).toHaveAttribute('tabindex', '0');
		});

		it('both horizontal and vertical orientation [cmp-24]', async () => {
			const fixture = await mount((host) => {
				host.dir.set('rtl');
				host.orientation.set('both');
			});
			focus(fixture, get('1'));
			expect(walk(fixture, ['ArrowLeft', 'ArrowLeft', 'ArrowRight', 'ArrowRight', 'ArrowDown', 'ArrowDown'])).toEqual([
				'2',
				'3',
				'2',
				'1',
				'2',
				'3',
			]);
			expect(get('3')).toHaveAttribute('tabindex', '0');
		});
	});

	describe('prop: modifierKeys', () => {
		it('prevents arrow key navigation when any modifier key is pressed by default [cmp-52]', async () => {
			const fixture = await mount((host) => host.items.set(list('1', '2')));
			focus(fixture, get('1'));
			for (const modifier of ['shiftKey', 'ctrlKey', 'altKey', 'metaKey']) {
				press(fixture, get('1'), 'ArrowDown', { [modifier]: true });
				expect(get('1')).toHaveFocus();
			}
		});

		it('specifies allowed modifier keys that do not prevent arrow key navigation when pressed [cmp-53]', async () => {
			const fixture = await mount((host) => host.modifierKeys.set(['Alt', 'Meta']));
			focus(fixture, get('1'));

			press(fixture, get('1'), 'ArrowDown', { shiftKey: true });
			expect(get('1')).toHaveFocus();
			press(fixture, get('1'), 'ArrowDown', { ctrlKey: true });
			expect(get('1')).toHaveFocus();
			press(fixture, get('1'), 'ArrowDown', { altKey: true });
			expect(get('2')).toHaveFocus();
			press(fixture, get('2'), 'ArrowDown', { metaKey: true });
			expect(get('3')).toHaveFocus();
		});
	});
});
