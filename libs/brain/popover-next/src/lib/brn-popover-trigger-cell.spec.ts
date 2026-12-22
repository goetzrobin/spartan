import { createBrnPopoverHandle } from './brn-popover-handle';
import { BrnPopoverTriggerCell } from './brn-popover-trigger-cell';
import { toBrnTriggerId } from './model/brn-popover-model';

function cell() {
	const handle = createBrnPopoverHandle<string>();
	const element = document.createElement('button');
	const trigger = new BrnPopoverTriggerCell<string>({
		element,
		disabled: () => false,
		payload: () => 'payload',
		closeDelay: () => 0,
		press: () => 'toggles',
		ownerRenamed: () => undefined,
	});
	return { handle, element, trigger };
}

describe('BrnPopoverTriggerCell', () => {
	it('registers with its owner under its id, and reads the owner and the id', () => {
		const { handle, element, trigger } = cell();
		expect([trigger.owner(), trigger.id()]).toEqual([null, null]);
		trigger.register(handle, toBrnTriggerId('a'));
		expect(trigger.owner()).toBe(handle);
		expect(trigger.id()).toBe('a');
		expect(handle.triggers().get(toBrnTriggerId('a'))?.element).toBe(element);
	});

	it('moves its entry to the new id on rename', () => {
		const { handle, element, trigger } = cell();
		trigger.register(handle, toBrnTriggerId('a'));
		trigger.rename(toBrnTriggerId('b'), 'trigger');
		expect(trigger.id()).toBe('b');
		expect([...handle.triggers().keys()]).toEqual(['b']);
		expect(handle.triggers().get(toBrnTriggerId('b'))?.element).toBe(element);
	});

	it('leaves its owner on unregister, and a later rename does nothing', () => {
		const { handle, trigger } = cell();
		trigger.register(handle, toBrnTriggerId('a'));
		trigger.unregister();
		trigger.rename(toBrnTriggerId('b'), 'trigger');
		expect([trigger.owner(), trigger.id()]).toEqual([null, null]);
		expect(handle.triggers().size).toBe(0);
	});

	it('remembers the pointer type of the last pointerdown, a mouse before any', () => {
		const { trigger } = cell();
		expect(trigger.lastInput()).toBe('mouse');
		trigger.pointerDown(new PointerEvent('pointerdown', { pointerType: 'touch' }));
		expect(trigger.lastInput()).toBe('touch');
		trigger.pointerDown(new PointerEvent('pointerdown', { pointerType: 'pen' }));
		expect(trigger.lastInput()).toBe('pen');
	});

	it('has no popover until its owner has a target', () => {
		const { handle, trigger } = cell();
		trigger.register(handle, toBrnTriggerId('a'));
		expect(trigger.popover()).toBeNull();
	});
});
