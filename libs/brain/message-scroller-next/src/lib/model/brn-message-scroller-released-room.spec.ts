import { brnPx } from '@spartan-ng/brain/core/pure';
import { describe, expect, it, test } from 'vitest';
import { brnMessageScrollerDraft } from './brn-message-scroller-draft';
import type { BrnMessageScrollerLive, BrnMessageScrollerMode } from './brn-message-scroller-model';
import { type BrnMessageScrollerRoomUse, brnMessageScrollerRoomUse } from './brn-message-scroller-released-room';
import { context, item, live, measurement } from './brn-message-scroller-table-fixture.test';

type Live = BrnMessageScrollerLive<string, string>;
type Mode = BrnMessageScrollerMode<string>;

const ROOM = 100;
const CONTENT_BOTTOM = 300;

const modes: Record<Mode['kind'], Mode> = {
	'following-bottom': { kind: 'following-bottom' },
	'pinned-bottom': { kind: 'pinned-bottom' },
	'free-scrolling': { kind: 'free-scrolling' },
	'anchored-to-message': { kind: 'anchored-to-message', turn: 'a', room: 'tail-spacer', after: 'follow' },
	'settling-jump': { kind: 'settling-jump' },
};

function roomAt(scrollTop: number, mode: Mode, changes: Partial<Live> = {}): BrnMessageScrollerRoomUse {
	const view = measurement(scrollTop, [item('a', -scrollTop, CONTENT_BOTTOM, true)], { spacerHeight: brnPx(ROOM) });
	return brnMessageScrollerRoomUse(
		brnMessageScrollerDraft(live(mode, { spacerHeight: brnPx(ROOM), ...changes }), view, context),
	);
}

describe('message scroller released room', () => {
	const inside: Record<Mode['kind'], BrnMessageScrollerRoomUse> = {
		'following-bottom': { kind: 'not-released' },
		'pinned-bottom': { kind: 'not-released' },
		'free-scrolling': { kind: 'entered', left: 70 },
		'anchored-to-message': { kind: 'not-released' },
		'settling-jump': { kind: 'not-released' },
	};
	for (const mode of Object.values(modes)) {
		test(`${mode.kind}: a reader 30px into the room`, () => {
			expect(roomAt(130, mode)).toEqual(inside[mode.kind]);
		});
	}

	it('says how far a free reader has come', () => {
		expect(roomAt(100, modes['free-scrolling'])).toEqual({ kind: 'not-reached' });
		expect(roomAt(199, modes['free-scrolling'])).toEqual({ kind: 'entered', left: 1 });
		expect(roomAt(200, modes['free-scrolling'])).toEqual({ kind: 'used-up' });
	});

	it('leaves the room alone without autoScroll, with keep, without room and during an automatic scroll', () => {
		const settings = live(modes['free-scrolling']).settings;
		const left: readonly Partial<Live>[] = [
			{ settings: { ...settings, autoScroll: false } },
			{ settings: { ...settings, releasedRoom: 'keep' } },
			{ spacerHeight: brnPx(0) },
			{
				autoscrolling: {
					kind: 'on',
					wait: { kind: 'autoscrolling', timer: 1, delay: context.autoscrollingClearDelay },
				},
			},
		];
		for (const changes of left) {
			expect(roomAt(200, modes['free-scrolling'], changes)).toEqual({ kind: 'not-released' });
		}
	});
});
