import { brnPx } from '@spartan-ng/brain/core';
import { describe, expect, it, test } from 'vitest';
import { commands } from 'vitest/browser';
import {
	brnScrollAreaAnyScrolling,
	brnScrollAreaCornerRendered,
	brnScrollAreaFocusable,
	brnScrollAreaScrollbarRendered,
} from './brn-scroll-area-derived';
import { brnScrollAreaNormalizedOffset } from './brn-scroll-area-geometry';
import { brnInitialScrollAreaState } from './brn-scroll-area-model';
import { nextBrnScrollAreaState } from './brn-scroll-area-steps';
import {
	type ColumnName,
	columns,
	context,
	measurement,
	outcomeOf,
	pointer,
	type Row,
	rowOf,
	run,
	starts,
	type TestEvent,
	type TestState,
	viewport,
} from './brn-scroll-area-table-fixture.test';

const table: Record<Row, Record<ColumnName, string>> = {
	idle: {
		'part-attached/viewport':
			'idle | {"parts":{"viewport":"w","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"},{"type":"probe-hover","viewport":"w"},{"type":"start-timer","wait":{"kind":"animations-delay","viewport":"w"},"delay":0}]',
		'part-attached/corner':
			'idle | {"parts":{"viewport":"v","corner":"d","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'part-detached/viewport':
			'idle | {"parts":{"viewport":null,"corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | []',
		'part-detached/other': 'idle | {} | []',
		'scrollbar-attached': 'idle | {} | [{"type":"measure","timing":"after-render"}]',
		'scrollbar-attached/keep-mounted':
			'idle | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":true},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'scrollbar-changed':
			'idle | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sy","keepMounted":true},"vertical":null},"thumbs":{"horizontal":{"part":"ty","scrollbar":"sy"},"vertical":null}}} | [{"type":"measure","timing":"after-render"}]',
		'scrollbar-changed/same':
			'idle | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":true}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'scrollbar-changed/unknown': 'idle | {} | []',
		'scrollbar-detached':
			'idle | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":null},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | []',
		'scrollbar-detached/unknown': 'idle | {} | []',
		'thumb-attached':
			'idle | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"tz","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'thumb-detached':
			'idle | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":null}}} | []',
		'thumb-detached/unknown': 'idle | {} | []',
		measured:
			'idle/measured | {"layout":"measured","hidden":{"horizontal":false,"vertical":false},"thumbSize":{"width":38,"height":38},"overflow":{"kind":"set","xStart":400,"xEnd":400,"yStart":400,"yEnd":400},"placements":{"horizontal":{"kind":"placed","translate":81,"shrunk":null},"vertical":{"kind":"placed","translate":81,"shrunk":null}}} | [{"type":"measure","timing":"after-render"}]',
		'measured/empty': 'idle/measured | {"layout":"measured"} | []',
		'measured/fits':
			'idle/measured | {"layout":"measured","thumbSize":{"width":16,"height":16},"overflow":{"kind":"set","xStart":0,"xEnd":0,"yStart":0,"yEnd":0},"placements":{"horizontal":{"kind":"placed","translate":0,"shrunk":null},"vertical":{"kind":"placed","translate":0,"shrunk":null}}} | []',
		'measured/no-viewport': 'idle | {} | []',
		scrolled:
			'idle/measured | {"layout":"measured","hidden":{"horizontal":false,"vertical":false},"thumbSize":{"width":38,"height":38},"overflow":{"kind":"set","xStart":0,"xEnd":800,"yStart":10,"yEnd":790},"placements":{"horizontal":{"kind":"placed","translate":0,"shrunk":null},"vertical":{"kind":"placed","translate":2.025,"shrunk":null}},"scrollEnd":{"kind":"pending","wait":{"kind":"scroll-end","timer":1}},"timers":1} | [{"type":"measure","timing":"after-render"},{"type":"start-timer","wait":{"kind":"scroll-end","timer":1},"delay":100}]',
		'scrolled/no-viewport': 'idle | {} | []',
		'gesture-scrolled':
			'idle | {"position":{"x":0,"y":50},"activity":{"horizontal":{"kind":"still"},"vertical":{"kind":"scrolling","wait":{"kind":"scrolling","orientation":"vertical","timer":1}}},"timers":1} | [{"type":"start-timer","wait":{"kind":"scrolling","orientation":"vertical","timer":1},"delay":500}]',
		'gesture-scrolled/same': 'idle | {} | []',
		'hover-probed': 'idle | {"hovering":true} | []',
		'hover-probed/not-hovered': 'idle | {} | []',
		'viewport-interacted': 'idle+user | {"source":{"kind":"user"}} | []',
		'pointer-moved': 'idle | {"hovering":true} | []',
		'pointer-moved/outside': 'idle | {"pointer":"pen"} | []',
		'pointer-moved/touch': 'idle | {"pointer":"touch"} | []',
		'pointer-pressed': 'idle | {} | []',
		'pointer-pressed/touch': 'idle | {"pointer":"touch"} | []',
		'pointer-left': 'idle | {} | []',
		'track-pressed':
			'dragging~snap | {"kind":"dragging","snap":{"kind":"suspended","saved":"y mandatory"},"pointerId":1,"orientation":"vertical","startPointer":160,"startScroll":{"kind":"awaiting-report"}} | [{"type":"set-snap","viewport":"v","value":"none"},{"type":"scroll-viewport","viewport":"v","orientation":"vertical","to":700,"report":true},{"type":"capture-pointer","thumb":"ty","pointerId":1}]',
		'track-pressed/secondary': 'idle | {} | []',
		'track-pressed/on-thumb': 'idle | {} | []',
		'track-pressed/no-thumb': 'idle | {} | []',
		'track-pressed/full-track': 'idle | {} | []',
		'track-pressed/held-capture':
			'dragging~snap | {"kind":"dragging","snap":{"kind":"suspended","saved":"y mandatory"},"pointerId":2,"orientation":"vertical","startPointer":160,"startScroll":{"kind":"awaiting-report"}} | [{"type":"set-snap","viewport":"v","value":"none"},{"type":"scroll-viewport","viewport":"v","orientation":"vertical","to":700,"report":true},{"type":"capture-pointer","thumb":"ty","pointerId":2}]',
		'thumb-pressed':
			'dragging~snap | {"kind":"dragging","snap":{"kind":"suspended","saved":"y mandatory"},"pointerId":2,"orientation":"horizontal","startPointer":100,"startScroll":{"kind":"reported","scroll":0}} | [{"type":"set-snap","viewport":"v","value":"none"},{"type":"capture-pointer","thumb":"tx","pointerId":2}]',
		'thumb-pressed/secondary': 'idle | {} | []',
		'thumb-pressed/held-capture':
			'dragging~snap | {"kind":"dragging","snap":{"kind":"suspended","saved":"y mandatory"},"pointerId":2,"orientation":"horizontal","startPointer":100,"startScroll":{"kind":"reported","scroll":0}} | [{"type":"set-snap","viewport":"v","value":"none"},{"type":"capture-pointer","thumb":"tx","pointerId":2}]',
		'thumb-moved': 'idle | {} | []',
		'thumb-moved/released': 'idle | {} | []',
		'thumb-moved/other-pointer': 'idle | {} | []',
		'pointer-released': 'idle | {} | []',
		'pointer-released/other': 'idle | {} | []',
		'pointer-cancelled': 'idle | {} | []',
		'pointer-cancelled/other': 'idle | {} | []',
		'scrollbar-wheeled':
			'idle | {} | [{"type":"prevent-default","source":"wheel"},{"type":"scroll-viewport","viewport":"v","orientation":"vertical","to":50,"report":true}]',
		'scrollbar-wheeled/edge': 'idle | {} | []',
		'scrollbar-wheeled/zoom': 'idle | {} | []',
		'scrollbar-wheeled/zero': 'idle | {} | []',
		'scrollbar-mouse-pressed': 'idle | {} | [{"type":"prevent-default","source":"mousedown"}]',
		'wait-ended/scrolling': 'idle | {} | []',
		'wait-ended/scroll-end': 'idle | {} | []',
		'wait-ended/animations-delay':
			'idle | {} | [{"type":"await-animations","wait":{"kind":"animations","viewport":"v"}}]',
		'wait-ended/animations': 'idle | {} | [{"type":"measure","timing":"now"}]',
		'wait-ended/animations-stale': 'idle | {} | []',
		'wait-ended/stale': 'idle | {} | []',
		destroyed: 'destroyed | {"kind":"destroyed"} | []',
	},
	'idle/measured': {
		'part-attached/viewport':
			'idle/measured | {"parts":{"viewport":"w","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"},{"type":"probe-hover","viewport":"w"},{"type":"start-timer","wait":{"kind":"animations-delay","viewport":"w"},"delay":0}]',
		'part-attached/corner':
			'idle/measured | {"parts":{"viewport":"v","corner":"d","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'part-detached/viewport':
			'idle/measured | {"parts":{"viewport":null,"corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | []',
		'part-detached/other': 'idle/measured | {} | []',
		'scrollbar-attached': 'idle/measured | {} | [{"type":"measure","timing":"after-render"}]',
		'scrollbar-attached/keep-mounted':
			'idle/measured | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":true},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'scrollbar-changed':
			'idle/measured | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sy","keepMounted":true},"vertical":null},"thumbs":{"horizontal":{"part":"ty","scrollbar":"sy"},"vertical":null}}} | [{"type":"measure","timing":"after-render"}]',
		'scrollbar-changed/same':
			'idle/measured | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":true}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'scrollbar-changed/unknown': 'idle/measured | {} | []',
		'scrollbar-detached':
			'idle/measured | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":null},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | []',
		'scrollbar-detached/unknown': 'idle/measured | {} | []',
		'thumb-attached':
			'idle/measured | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"tz","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'thumb-detached':
			'idle/measured | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":null}}} | []',
		'thumb-detached/unknown': 'idle/measured | {} | []',
		measured:
			'idle/measured | {"cornerSize":{"width":10,"height":10},"overflow":{"kind":"set","xStart":400,"xEnd":400,"yStart":400,"yEnd":400},"placements":{"horizontal":{"kind":"placed","translate":81,"shrunk":null},"vertical":{"kind":"placed","translate":81,"shrunk":null}}} | []',
		'measured/empty': 'idle/measured | {} | []',
		'measured/fits':
			'idle/measured | {"hidden":{"horizontal":true,"vertical":true},"thumbSize":{"width":16,"height":16},"overflow":{"kind":"set","xStart":0,"xEnd":0,"yStart":0,"yEnd":0}} | [{"type":"measure","timing":"after-render"}]',
		'measured/no-viewport': 'idle/measured | {} | []',
		scrolled:
			'idle/measured | {"cornerSize":{"width":10,"height":10},"overflow":{"kind":"set","xStart":0,"xEnd":800,"yStart":10,"yEnd":790},"placements":{"horizontal":{"kind":"placed","translate":0,"shrunk":null},"vertical":{"kind":"placed","translate":2.025,"shrunk":null}},"scrollEnd":{"kind":"pending","wait":{"kind":"scroll-end","timer":1}},"timers":1} | [{"type":"start-timer","wait":{"kind":"scroll-end","timer":1},"delay":100}]',
		'scrolled/no-viewport': 'idle/measured | {} | []',
		'gesture-scrolled':
			'idle/measured | {"position":{"x":0,"y":50},"activity":{"horizontal":{"kind":"still"},"vertical":{"kind":"scrolling","wait":{"kind":"scrolling","orientation":"vertical","timer":1}}},"timers":1} | [{"type":"start-timer","wait":{"kind":"scrolling","orientation":"vertical","timer":1},"delay":500}]',
		'gesture-scrolled/same': 'idle/measured | {} | []',
		'hover-probed': 'idle/measured | {"hovering":true} | []',
		'hover-probed/not-hovered': 'idle/measured | {} | []',
		'viewport-interacted': 'idle/measured+user | {"source":{"kind":"user"}} | []',
		'pointer-moved': 'idle/measured | {"hovering":true} | []',
		'pointer-moved/outside': 'idle/measured | {"pointer":"pen"} | []',
		'pointer-moved/touch': 'idle/measured | {"pointer":"touch"} | []',
		'pointer-pressed': 'idle/measured | {} | []',
		'pointer-pressed/touch': 'idle/measured | {"pointer":"touch"} | []',
		'pointer-left': 'idle/measured | {} | []',
		'track-pressed':
			'dragging/measured~snap | {"kind":"dragging","snap":{"kind":"suspended","saved":"y mandatory"},"pointerId":1,"orientation":"vertical","startPointer":160,"startScroll":{"kind":"awaiting-report"}} | [{"type":"set-snap","viewport":"v","value":"none"},{"type":"scroll-viewport","viewport":"v","orientation":"vertical","to":700,"report":true},{"type":"capture-pointer","thumb":"ty","pointerId":1}]',
		'track-pressed/secondary': 'idle/measured | {} | []',
		'track-pressed/on-thumb': 'idle/measured | {} | []',
		'track-pressed/no-thumb': 'idle/measured | {} | []',
		'track-pressed/full-track': 'idle/measured | {} | []',
		'track-pressed/held-capture':
			'dragging/measured~snap | {"kind":"dragging","snap":{"kind":"suspended","saved":"y mandatory"},"pointerId":2,"orientation":"vertical","startPointer":160,"startScroll":{"kind":"awaiting-report"}} | [{"type":"set-snap","viewport":"v","value":"none"},{"type":"scroll-viewport","viewport":"v","orientation":"vertical","to":700,"report":true},{"type":"capture-pointer","thumb":"ty","pointerId":2}]',
		'thumb-pressed':
			'dragging/measured~snap | {"kind":"dragging","snap":{"kind":"suspended","saved":"y mandatory"},"pointerId":2,"orientation":"horizontal","startPointer":100,"startScroll":{"kind":"reported","scroll":0}} | [{"type":"set-snap","viewport":"v","value":"none"},{"type":"capture-pointer","thumb":"tx","pointerId":2}]',
		'thumb-pressed/secondary': 'idle/measured | {} | []',
		'thumb-pressed/held-capture':
			'dragging/measured~snap | {"kind":"dragging","snap":{"kind":"suspended","saved":"y mandatory"},"pointerId":2,"orientation":"horizontal","startPointer":100,"startScroll":{"kind":"reported","scroll":0}} | [{"type":"set-snap","viewport":"v","value":"none"},{"type":"capture-pointer","thumb":"tx","pointerId":2}]',
		'thumb-moved': 'idle/measured | {} | []',
		'thumb-moved/released': 'idle/measured | {} | []',
		'thumb-moved/other-pointer': 'idle/measured | {} | []',
		'pointer-released': 'idle/measured | {} | []',
		'pointer-released/other': 'idle/measured | {} | []',
		'pointer-cancelled': 'idle/measured | {} | []',
		'pointer-cancelled/other': 'idle/measured | {} | []',
		'scrollbar-wheeled':
			'idle/measured | {} | [{"type":"prevent-default","source":"wheel"},{"type":"scroll-viewport","viewport":"v","orientation":"vertical","to":50,"report":true}]',
		'scrollbar-wheeled/edge': 'idle/measured | {} | []',
		'scrollbar-wheeled/zoom': 'idle/measured | {} | []',
		'scrollbar-wheeled/zero': 'idle/measured | {} | []',
		'scrollbar-mouse-pressed': 'idle/measured | {} | [{"type":"prevent-default","source":"mousedown"}]',
		'wait-ended/scrolling': 'idle/measured | {} | []',
		'wait-ended/scroll-end': 'idle/measured | {} | []',
		'wait-ended/animations-delay':
			'idle/measured | {} | [{"type":"await-animations","wait":{"kind":"animations","viewport":"v"}}]',
		'wait-ended/animations': 'idle/measured | {} | [{"type":"measure","timing":"now"}]',
		'wait-ended/animations-stale': 'idle/measured | {} | []',
		'wait-ended/stale': 'idle/measured | {} | []',
		destroyed: 'destroyed | {"kind":"destroyed"} | []',
	},
	'idle/measured+user': {
		'part-attached/viewport':
			'idle/measured+user | {"parts":{"viewport":"w","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"},{"type":"probe-hover","viewport":"w"},{"type":"start-timer","wait":{"kind":"animations-delay","viewport":"w"},"delay":0}]',
		'part-attached/corner':
			'idle/measured+user | {"parts":{"viewport":"v","corner":"d","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'part-detached/viewport':
			'idle/measured+user | {"parts":{"viewport":null,"corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | []',
		'part-detached/other': 'idle/measured+user | {} | []',
		'scrollbar-attached': 'idle/measured+user | {} | [{"type":"measure","timing":"after-render"}]',
		'scrollbar-attached/keep-mounted':
			'idle/measured+user | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":true},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'scrollbar-changed':
			'idle/measured+user | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sy","keepMounted":true},"vertical":null},"thumbs":{"horizontal":{"part":"ty","scrollbar":"sy"},"vertical":null}}} | [{"type":"measure","timing":"after-render"}]',
		'scrollbar-changed/same':
			'idle/measured+user | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":true}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'scrollbar-changed/unknown': 'idle/measured+user | {} | []',
		'scrollbar-detached':
			'idle/measured+user | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":null},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | []',
		'scrollbar-detached/unknown': 'idle/measured+user | {} | []',
		'thumb-attached':
			'idle/measured+user | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"tz","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'thumb-detached':
			'idle/measured+user | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":null}}} | []',
		'thumb-detached/unknown': 'idle/measured+user | {} | []',
		measured:
			'idle/measured+user | {"cornerSize":{"width":10,"height":10},"overflow":{"kind":"set","xStart":400,"xEnd":400,"yStart":400,"yEnd":400},"placements":{"horizontal":{"kind":"placed","translate":81,"shrunk":null},"vertical":{"kind":"placed","translate":81,"shrunk":null}}} | []',
		'measured/empty': 'idle/measured+user | {} | []',
		'measured/fits':
			'idle/measured+user | {"hidden":{"horizontal":true,"vertical":true},"thumbSize":{"width":16,"height":16},"overflow":{"kind":"set","xStart":0,"xEnd":0,"yStart":0,"yEnd":0}} | [{"type":"measure","timing":"after-render"}]',
		'measured/no-viewport': 'idle/measured+user | {} | []',
		scrolled:
			'idle/measured+user | {"cornerSize":{"width":10,"height":10},"overflow":{"kind":"set","xStart":0,"xEnd":800,"yStart":10,"yEnd":790},"placements":{"horizontal":{"kind":"placed","translate":0,"shrunk":null},"vertical":{"kind":"placed","translate":2.025,"shrunk":null}},"position":{"x":0,"y":10},"activity":{"horizontal":{"kind":"still"},"vertical":{"kind":"scrolling","wait":{"kind":"scrolling","orientation":"vertical","timer":3}}},"scrollEnd":{"kind":"pending","wait":{"kind":"scroll-end","timer":4}},"timers":4} | [{"type":"start-timer","wait":{"kind":"scrolling","orientation":"vertical","timer":3},"delay":500},{"type":"cancel-timer","wait":{"kind":"scroll-end","timer":2}},{"type":"start-timer","wait":{"kind":"scroll-end","timer":4},"delay":100}]',
		'scrolled/no-viewport': 'idle/measured+user | {} | []',
		'gesture-scrolled':
			'idle/measured+user | {"position":{"x":0,"y":50},"activity":{"horizontal":{"kind":"still"},"vertical":{"kind":"scrolling","wait":{"kind":"scrolling","orientation":"vertical","timer":3}}},"timers":3} | [{"type":"start-timer","wait":{"kind":"scrolling","orientation":"vertical","timer":3},"delay":500}]',
		'gesture-scrolled/same': 'idle/measured+user | {} | []',
		'hover-probed': 'idle/measured+user | {"hovering":true} | []',
		'hover-probed/not-hovered': 'idle/measured+user | {} | []',
		'viewport-interacted': 'idle/measured+user | {} | []',
		'pointer-moved': 'idle/measured+user | {"hovering":true} | []',
		'pointer-moved/outside': 'idle/measured+user | {"pointer":"pen"} | []',
		'pointer-moved/touch': 'idle/measured+user | {"pointer":"touch"} | []',
		'pointer-pressed': 'idle/measured+user | {} | []',
		'pointer-pressed/touch': 'idle/measured+user | {"pointer":"touch"} | []',
		'pointer-left': 'idle/measured+user | {} | []',
		'track-pressed':
			'dragging/measured+user~snap | {"kind":"dragging","snap":{"kind":"suspended","saved":"y mandatory"},"pointerId":1,"orientation":"vertical","startPointer":160,"startScroll":{"kind":"awaiting-report"}} | [{"type":"set-snap","viewport":"v","value":"none"},{"type":"scroll-viewport","viewport":"v","orientation":"vertical","to":700,"report":true},{"type":"capture-pointer","thumb":"ty","pointerId":1}]',
		'track-pressed/secondary': 'idle/measured+user | {} | []',
		'track-pressed/on-thumb': 'idle/measured+user | {} | []',
		'track-pressed/no-thumb': 'idle/measured+user | {} | []',
		'track-pressed/full-track': 'idle/measured+user | {} | []',
		'track-pressed/held-capture':
			'dragging/measured+user~snap | {"kind":"dragging","snap":{"kind":"suspended","saved":"y mandatory"},"pointerId":2,"orientation":"vertical","startPointer":160,"startScroll":{"kind":"awaiting-report"}} | [{"type":"set-snap","viewport":"v","value":"none"},{"type":"scroll-viewport","viewport":"v","orientation":"vertical","to":700,"report":true},{"type":"capture-pointer","thumb":"ty","pointerId":2}]',
		'thumb-pressed':
			'dragging/measured+user~snap | {"kind":"dragging","snap":{"kind":"suspended","saved":"y mandatory"},"pointerId":2,"orientation":"horizontal","startPointer":100,"startScroll":{"kind":"reported","scroll":0}} | [{"type":"set-snap","viewport":"v","value":"none"},{"type":"capture-pointer","thumb":"tx","pointerId":2}]',
		'thumb-pressed/secondary': 'idle/measured+user | {} | []',
		'thumb-pressed/held-capture':
			'dragging/measured+user~snap | {"kind":"dragging","snap":{"kind":"suspended","saved":"y mandatory"},"pointerId":2,"orientation":"horizontal","startPointer":100,"startScroll":{"kind":"reported","scroll":0}} | [{"type":"set-snap","viewport":"v","value":"none"},{"type":"capture-pointer","thumb":"tx","pointerId":2}]',
		'thumb-moved': 'idle/measured+user | {} | []',
		'thumb-moved/released': 'idle/measured+user | {} | []',
		'thumb-moved/other-pointer': 'idle/measured+user | {} | []',
		'pointer-released': 'idle/measured+user | {} | []',
		'pointer-released/other': 'idle/measured+user | {} | []',
		'pointer-cancelled': 'idle/measured+user | {} | []',
		'pointer-cancelled/other': 'idle/measured+user | {} | []',
		'scrollbar-wheeled':
			'idle/measured+user | {} | [{"type":"prevent-default","source":"wheel"},{"type":"scroll-viewport","viewport":"v","orientation":"vertical","to":50,"report":true}]',
		'scrollbar-wheeled/edge': 'idle/measured+user | {} | []',
		'scrollbar-wheeled/zoom': 'idle/measured+user | {} | []',
		'scrollbar-wheeled/zero': 'idle/measured+user | {} | []',
		'scrollbar-mouse-pressed': 'idle/measured+user | {} | [{"type":"prevent-default","source":"mousedown"}]',
		'wait-ended/scrolling': 'idle/measured+user | {} | []',
		'wait-ended/scroll-end': 'idle/measured | {"source":{"kind":"programmatic"},"scrollEnd":{"kind":"none"}} | []',
		'wait-ended/animations-delay':
			'idle/measured+user | {} | [{"type":"await-animations","wait":{"kind":"animations","viewport":"v"}}]',
		'wait-ended/animations': 'idle/measured+user | {} | [{"type":"measure","timing":"now"}]',
		'wait-ended/animations-stale': 'idle/measured+user | {} | []',
		'wait-ended/stale': 'idle/measured+user | {} | []',
		destroyed: 'destroyed | {"kind":"destroyed"} | []',
	},
	'dragging/measured~snap': {
		'part-attached/viewport':
			'dragging/measured~snap | {"parts":{"viewport":"w","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"},{"type":"probe-hover","viewport":"w"},{"type":"start-timer","wait":{"kind":"animations-delay","viewport":"w"},"delay":0}]',
		'part-attached/corner':
			'dragging/measured~snap | {"parts":{"viewport":"v","corner":"d","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'part-detached/viewport':
			'dragging/measured~snap | {"parts":{"viewport":null,"corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | []',
		'part-detached/other': 'dragging/measured~snap | {} | []',
		'scrollbar-attached': 'dragging/measured~snap | {} | [{"type":"measure","timing":"after-render"}]',
		'scrollbar-attached/keep-mounted':
			'dragging/measured~snap | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":true},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'scrollbar-changed':
			'dragging/measured~snap | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sy","keepMounted":true},"vertical":null},"thumbs":{"horizontal":{"part":"ty","scrollbar":"sy"},"vertical":null}}} | [{"type":"measure","timing":"after-render"}]',
		'scrollbar-changed/same':
			'dragging/measured~snap | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":true}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'scrollbar-changed/unknown': 'dragging/measured~snap | {} | []',
		'scrollbar-detached':
			'dragging/measured~snap | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":null},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | []',
		'scrollbar-detached/unknown': 'dragging/measured~snap | {} | []',
		'thumb-attached':
			'dragging/measured~snap | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"tz","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'thumb-detached':
			'dragging/measured~snap | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":null}}} | []',
		'thumb-detached/unknown': 'dragging/measured~snap | {} | []',
		measured:
			'dragging/measured~snap | {"cornerSize":{"width":10,"height":10},"overflow":{"kind":"set","xStart":400,"xEnd":400,"yStart":400,"yEnd":400},"placements":{"horizontal":{"kind":"placed","translate":81,"shrunk":null},"vertical":{"kind":"placed","translate":81,"shrunk":null}}} | []',
		'measured/empty': 'dragging/measured~snap | {} | []',
		'measured/fits':
			'dragging/measured~snap | {"hidden":{"horizontal":true,"vertical":true},"thumbSize":{"width":16,"height":16},"overflow":{"kind":"set","xStart":0,"xEnd":0,"yStart":0,"yEnd":0}} | [{"type":"measure","timing":"after-render"}]',
		'measured/no-viewport': 'dragging/measured~snap | {} | []',
		scrolled:
			'dragging/measured~snap | {"cornerSize":{"width":10,"height":10},"overflow":{"kind":"set","xStart":0,"xEnd":800,"yStart":10,"yEnd":790},"placements":{"horizontal":{"kind":"placed","translate":0,"shrunk":null},"vertical":{"kind":"placed","translate":2.025,"shrunk":null}},"scrollEnd":{"kind":"pending","wait":{"kind":"scroll-end","timer":4}},"timers":4} | [{"type":"start-timer","wait":{"kind":"scroll-end","timer":4},"delay":100}]',
		'scrolled/no-viewport': 'dragging/measured~snap | {} | []',
		'gesture-scrolled':
			'dragging/measured~snap | {"position":{"x":0,"y":50},"activity":{"horizontal":{"kind":"still"},"vertical":{"kind":"scrolling","wait":{"kind":"scrolling","orientation":"vertical","timer":4}}},"timers":4} | [{"type":"cancel-timer","wait":{"kind":"scrolling","orientation":"vertical","timer":3}},{"type":"start-timer","wait":{"kind":"scrolling","orientation":"vertical","timer":4},"delay":500}]',
		'gesture-scrolled/same': 'dragging/measured~snap | {} | []',
		'hover-probed': 'dragging/measured~snap | {"hovering":true} | []',
		'hover-probed/not-hovered': 'dragging/measured~snap | {} | []',
		'viewport-interacted': 'dragging/measured+user~snap | {"source":{"kind":"user"}} | []',
		'pointer-moved': 'dragging/measured~snap | {"hovering":true} | []',
		'pointer-moved/outside': 'dragging/measured~snap | {"pointer":"pen"} | []',
		'pointer-moved/touch': 'dragging/measured~snap | {"pointer":"touch"} | []',
		'pointer-pressed': 'dragging/measured~snap | {} | []',
		'pointer-pressed/touch': 'dragging/measured~snap | {"pointer":"touch"} | []',
		'pointer-left': 'dragging/measured~snap | {} | []',
		'track-pressed':
			'dragging/measured~snap | {"startPointer":160,"startScroll":{"kind":"awaiting-report"}} | [{"type":"scroll-viewport","viewport":"v","orientation":"vertical","to":700,"report":true},{"type":"capture-pointer","thumb":"ty","pointerId":1}]',
		'track-pressed/secondary': 'dragging/measured~snap | {} | []',
		'track-pressed/on-thumb': 'dragging/measured~snap | {} | []',
		'track-pressed/no-thumb': 'dragging/measured~snap | {} | []',
		'track-pressed/full-track': 'dragging/measured~snap | {} | []',
		'track-pressed/held-capture':
			'dragging/measured~snap | {} | [{"type":"scroll-viewport","viewport":"v","orientation":"vertical","to":700,"report":true}]',
		'thumb-pressed':
			'dragging/measured~snap | {"pointerId":2,"orientation":"horizontal","startPointer":100,"startScroll":{"kind":"reported","scroll":0}} | [{"type":"capture-pointer","thumb":"tx","pointerId":2}]',
		'thumb-pressed/secondary': 'dragging/measured~snap | {} | []',
		'thumb-pressed/held-capture': 'dragging/measured~snap | {} | []',
		'thumb-moved':
			'dragging/measured~snap | {"activity":{"horizontal":{"kind":"still"},"vertical":{"kind":"scrolling","wait":{"kind":"scrolling","orientation":"vertical","timer":4}}},"timers":4} | [{"type":"scroll-viewport","viewport":"v","orientation":"vertical","to":900,"report":false},{"type":"prevent-default","source":"move"},{"type":"cancel-timer","wait":{"kind":"scrolling","orientation":"vertical","timer":3}},{"type":"start-timer","wait":{"kind":"scrolling","orientation":"vertical","timer":4},"delay":500}]',
		'thumb-moved/released':
			'idle/measured | {"activity":{"horizontal":{"kind":"still"},"vertical":{"kind":"still"}},"snap":{"kind":"kept"},"kind":"idle"} | [{"type":"set-snap","viewport":"v","value":"y mandatory"},{"type":"release-pointer","thumb":"ty","pointerId":1},{"type":"cancel-timer","wait":{"kind":"scrolling","orientation":"vertical","timer":3}}]',
		'thumb-moved/other-pointer': 'dragging/measured~snap | {} | []',
		'pointer-released':
			'idle/measured | {"activity":{"horizontal":{"kind":"still"},"vertical":{"kind":"still"}},"snap":{"kind":"kept"},"kind":"idle"} | [{"type":"set-snap","viewport":"v","value":"y mandatory"},{"type":"release-pointer","thumb":"ty","pointerId":1},{"type":"cancel-timer","wait":{"kind":"scrolling","orientation":"vertical","timer":3}}]',
		'pointer-released/other': 'dragging/measured~snap | {} | []',
		'pointer-cancelled':
			'idle/measured | {"activity":{"horizontal":{"kind":"still"},"vertical":{"kind":"still"}},"snap":{"kind":"kept"},"kind":"idle"} | [{"type":"set-snap","viewport":"v","value":"y mandatory"},{"type":"release-pointer","thumb":"ty","pointerId":1},{"type":"cancel-timer","wait":{"kind":"scrolling","orientation":"vertical","timer":3}}]',
		'pointer-cancelled/other': 'dragging/measured~snap | {} | []',
		'scrollbar-wheeled':
			'dragging/measured~snap | {} | [{"type":"prevent-default","source":"wheel"},{"type":"scroll-viewport","viewport":"v","orientation":"vertical","to":50,"report":true}]',
		'scrollbar-wheeled/edge': 'dragging/measured~snap | {} | []',
		'scrollbar-wheeled/zoom': 'dragging/measured~snap | {} | []',
		'scrollbar-wheeled/zero': 'dragging/measured~snap | {} | []',
		'scrollbar-mouse-pressed': 'dragging/measured~snap | {} | [{"type":"prevent-default","source":"mousedown"}]',
		'wait-ended/scrolling':
			'dragging/measured~snap | {"activity":{"horizontal":{"kind":"still"},"vertical":{"kind":"still"}}} | []',
		'wait-ended/scroll-end': 'dragging/measured~snap | {} | []',
		'wait-ended/animations-delay':
			'dragging/measured~snap | {} | [{"type":"await-animations","wait":{"kind":"animations","viewport":"v"}}]',
		'wait-ended/animations': 'dragging/measured~snap | {} | [{"type":"measure","timing":"now"}]',
		'wait-ended/animations-stale': 'dragging/measured~snap | {} | []',
		'wait-ended/stale': 'dragging/measured~snap | {} | []',
		destroyed: 'destroyed | {"kind":"destroyed"} | []',
	},
	destroyed: {
		'part-attached/viewport': 'destroyed | {} | []',
		'part-attached/corner': 'destroyed | {} | []',
		'part-detached/viewport': 'destroyed | {} | []',
		'part-detached/other': 'destroyed | {} | []',
		'scrollbar-attached': 'destroyed | {} | []',
		'scrollbar-attached/keep-mounted': 'destroyed | {} | []',
		'scrollbar-changed': 'destroyed | {} | []',
		'scrollbar-changed/same': 'destroyed | {} | []',
		'scrollbar-changed/unknown': 'destroyed | {} | []',
		'scrollbar-detached': 'destroyed | {} | []',
		'scrollbar-detached/unknown': 'destroyed | {} | []',
		'thumb-attached': 'destroyed | {} | []',
		'thumb-detached': 'destroyed | {} | []',
		'thumb-detached/unknown': 'destroyed | {} | []',
		measured: 'destroyed | {} | []',
		'measured/empty': 'destroyed | {} | []',
		'measured/fits': 'destroyed | {} | []',
		'measured/no-viewport': 'destroyed | {} | []',
		scrolled: 'destroyed | {} | []',
		'scrolled/no-viewport': 'destroyed | {} | []',
		'gesture-scrolled': 'destroyed | {} | []',
		'gesture-scrolled/same': 'destroyed | {} | []',
		'hover-probed': 'destroyed | {} | []',
		'hover-probed/not-hovered': 'destroyed | {} | []',
		'viewport-interacted': 'destroyed | {} | []',
		'pointer-moved': 'destroyed | {} | []',
		'pointer-moved/outside': 'destroyed | {} | []',
		'pointer-moved/touch': 'destroyed | {} | []',
		'pointer-pressed': 'destroyed | {} | []',
		'pointer-pressed/touch': 'destroyed | {} | []',
		'pointer-left': 'destroyed | {} | []',
		'track-pressed': 'destroyed | {} | []',
		'track-pressed/secondary': 'destroyed | {} | []',
		'track-pressed/on-thumb': 'destroyed | {} | []',
		'track-pressed/no-thumb': 'destroyed | {} | []',
		'track-pressed/full-track': 'destroyed | {} | []',
		'track-pressed/held-capture': 'destroyed | {} | []',
		'thumb-pressed': 'destroyed | {} | []',
		'thumb-pressed/secondary': 'destroyed | {} | []',
		'thumb-pressed/held-capture': 'destroyed | {} | []',
		'thumb-moved': 'destroyed | {} | []',
		'thumb-moved/released': 'destroyed | {} | []',
		'thumb-moved/other-pointer': 'destroyed | {} | []',
		'pointer-released': 'destroyed | {} | []',
		'pointer-released/other': 'destroyed | {} | []',
		'pointer-cancelled': 'destroyed | {} | []',
		'pointer-cancelled/other': 'destroyed | {} | []',
		'scrollbar-wheeled': 'destroyed | {} | []',
		'scrollbar-wheeled/edge': 'destroyed | {} | []',
		'scrollbar-wheeled/zoom': 'destroyed | {} | []',
		'scrollbar-wheeled/zero': 'destroyed | {} | []',
		'scrollbar-mouse-pressed': 'destroyed | {} | []',
		'wait-ended/scrolling': 'destroyed | {} | []',
		'wait-ended/scroll-end': 'destroyed | {} | []',
		'wait-ended/animations-delay': 'destroyed | {} | []',
		'wait-ended/animations': 'destroyed | {} | []',
		'wait-ended/animations-stale': 'destroyed | {} | []',
		'wait-ended/stale': 'destroyed | {} | []',
		destroyed: 'destroyed | {} | []',
	},
};

function declared(modelSource: string, union: string, discriminant: string): string[] {
	const start = modelSource.search(new RegExp(`export type ${union}\\b`));
	if (start === -1) throw new Error(`${union} is not declared in brn-scroll-area-model.ts`);
	const end = modelSource.indexOf('\n\n', start);
	const block = modelSource.slice(start, end === -1 ? undefined : end);
	const found = [...block.matchAll(new RegExp(`\\b${discriminant}: '([^']+)'`, 'g'))].map((match) => match[1] ?? '');
	return [...new Set(found)].sort();
}

function typeOf(column: string): string {
	return column.split('/')[0] ?? column;
}

function kindOf(row: string): string {
	return row.split(/[/~+]/)[0] ?? row;
}

describe('scroll area transition table', () => {
	for (const row of Object.keys(table) as Row[]) {
		describe(row, () => {
			for (const column of Object.keys(table[row]) as ColumnName[]) {
				test(column, () => {
					expect(outcomeOf(row, column)).toBe(table[row][column]);
				});
			}
		});
	}

	describe('coverage', () => {
		let phaseKinds: string[] = [];
		let eventTypes: string[] = [];
		let waitKinds: string[] = [];

		it('reads the declared kinds and event types', async () => {
			const source = await commands.readFile('scroll-area-next/src/lib/model/brn-scroll-area-model.ts');
			phaseKinds = declared(source, 'BrnScrollAreaPhase', 'kind');
			eventTypes = declared(source, 'BrnScrollAreaEvent', 'type');
			waitKinds = declared(source, 'BrnScrollAreaWait', 'kind');
			expect(phaseKinds).toEqual(['dragging', 'idle']);
			expect(waitKinds).toEqual(['animations', 'animations-delay', 'scroll-end', 'scrolling']);
		});

		it('has a row for every state kind, both layouts, a user scroll source and a suspended snap', () => {
			const rows = Object.keys(table);
			expect([...new Set(rows.map(kindOf))].sort()).toEqual([...phaseKinds, 'destroyed'].sort());
			expect(rows.some((row) => row.includes('/measured'))).toBe(true);
			expect(rows.some((row) => !row.includes('/measured') && row !== 'destroyed')).toBe(true);
			expect(rows.some((row) => row.includes('+user'))).toBe(true);
			expect(rows.some((row) => row.includes('~snap'))).toBe(true);
		});

		it('has a representative state of the right kind for every row', () => {
			expect(Object.entries(starts).map(([row, state]) => [row, rowOf(state)])).toEqual(
				Object.keys(starts).map((row) => [row, row]),
			);
		});

		it('has a column for every event type and every wait kind, and every row has every column', () => {
			expect([...new Set(Object.keys(columns).map(typeOf))].sort()).toEqual(eventTypes);
			expect(Object.entries(columns).map(([column, sent]) => [column, sent.type])).toEqual(
				Object.keys(columns).map((column) => [column, typeOf(column)]),
			);
			for (const wait of waitKinds) expect(Object.keys(columns)).toContain(`wait-ended/${wait}`);
			for (const row of Object.keys(table) as Row[]) expect(Object.keys(table[row])).toEqual(Object.keys(columns));
		});
	});
});

describe('scroll area model', () => {
	const initial: TestState = brnInitialScrollAreaState();

	test('starts unmeasured with both axes hidden, out of the tab order and still', () => {
		expect(brnScrollAreaFocusable(initial)).toBe(false);
		expect(brnScrollAreaAnyScrolling(initial)).toBe(false);
		expect(brnScrollAreaScrollbarRendered(initial, 'vertical')).toBe(false);
		expect(brnScrollAreaCornerRendered(initial)).toBe(false);
	});

	test('treats an offset within one pixel of an edge as that edge', () => {
		expect(brnScrollAreaNormalizedOffset(0.5, 800)).toBe(0);
		expect(brnScrollAreaNormalizedOffset(799.5, 800)).toBe(800);
		expect(brnScrollAreaNormalizedOffset(400, 800)).toBe(400);
		expect(brnScrollAreaNormalizedOffset(-20, 800)).toBe(0);
		expect(brnScrollAreaNormalizedOffset(10, 0)).toBe(0);
	});

	test('a programmatic scroll lays out but does not mark scrolling; a user scroll does until the timer ends', () => {
		const scroll = { type: 'scrolled', measurement: measurement(viewport({ scrollTop: 10 })) } as const;
		const programmatic = run(starts['idle/measured'], [scroll]);
		expect(brnScrollAreaAnyScrolling(programmatic)).toBe(false);
		const user = nextBrnScrollAreaState(
			run(starts['idle/measured'], [{ type: 'viewport-interacted' }]),
			scroll,
			context,
		);
		expect(brnScrollAreaAnyScrolling(user.state)).toBe(true);
		const ended = run(user.state, [
			{ type: 'wait-ended', wait: { kind: 'scrolling', orientation: 'vertical', timer: 1 } },
		]);
		expect(brnScrollAreaAnyScrolling(ended)).toBe(false);
	});

	test('a scroll end makes later scrolls programmatic again', () => {
		const user = run(starts['idle/measured'], [
			{ type: 'viewport-interacted' },
			{ type: 'scrolled', measurement: measurement(viewport({ scrollTop: 10 })) },
		]);
		expect(rowOf(user)).toBe('idle/measured+user');
		const rested = run(user, [{ type: 'wait-ended', wait: { kind: 'scroll-end', timer: 2 } }]);
		expect(rowOf(rested)).toBe('idle/measured');
	});

	test('a touch pointer never changes hover, and the scroll of a touch pointer counts as a user scroll', () => {
		const touched = run(starts['idle/measured'], [{ type: 'pointer-pressed', pointerType: 'touch' }]);
		const scrolled = run(touched, [{ type: 'scrolled', measurement: measurement(viewport({ scrollTop: 10 })) }]);
		expect(brnScrollAreaAnyScrolling(scrolled)).toBe(true);
		expect(rowOf(run(touched, [{ type: 'pointer-moved', pointerType: 'touch', inside: true }]))).toBe('idle/measured');
	});

	test('a drag ends on a move without the primary button, and a second release is ignored', () => {
		const dragging = run(starts['idle/measured'], [
			{
				type: 'thumb-pressed',
				orientation: 'vertical',
				pointer: pointer(),
				holdsCapture: false,
				measurement: measurement(),
			},
		]);
		const released = nextBrnScrollAreaState(
			dragging,
			{ type: 'thumb-moved', pointer: pointer({ buttons: 0 }), measurement: measurement(), source: 'move' },
			context,
		);
		expect(rowOf(released.state)).toBe('idle/measured');
		expect(
			nextBrnScrollAreaState(released.state, { type: 'pointer-released', pointerId: 1 }, context).commands,
		).toEqual([]);
	});

	test('a pointer, hover or interaction event that changes nothing keeps the same state', () => {
		const state = starts['idle/measured'];
		const same: readonly TestEvent[] = [
			{ type: 'pointer-moved', pointerType: 'mouse', inside: false },
			{ type: 'pointer-pressed', pointerType: 'mouse' },
			{ type: 'pointer-left' },
			{ type: 'hover-probed', hovering: false },
		];
		for (const event of same) expect(nextBrnScrollAreaState(state, event, context).state).toBe(state);
		const user = run(state, [{ type: 'viewport-interacted' }]);
		expect(nextBrnScrollAreaState(user, { type: 'viewport-interacted' }, context).state).toBe(user);
	});

	test('a drag that starts with a track press starts from the scroll position the viewport reports', () => {
		const pressed = run(starts['idle/measured'], [
			{
				type: 'track-pressed',
				orientation: 'vertical',
				pointer: pointer(),
				onThumb: false,
				holdsCapture: false,
				measurement: measurement(),
			},
			{ type: 'gesture-scrolled', position: { x: brnPx(0), y: brnPx(650) } },
		]);
		const moved = nextBrnScrollAreaState(
			pressed,
			{ type: 'thumb-moved', pointer: pointer(), measurement: measurement(), source: 'move' },
			context,
		);
		expect(moved.commands[0]).toEqual({
			type: 'scroll-viewport',
			viewport: 'v',
			orientation: 'vertical',
			to: 650,
			report: false,
		});
	});
});
