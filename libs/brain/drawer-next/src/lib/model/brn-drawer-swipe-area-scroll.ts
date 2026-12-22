export type BrnDrawerSwipeAreaScrollerReading =
	| { readonly kind: 'not-observed' }
	| { readonly kind: 'observed'; readonly overflowing: boolean; readonly crossAxisTarget: boolean };

export type BrnDrawerSwipeAreaScrollEdgeReading =
	{ readonly kind: 'not-observed' } | { readonly kind: 'observed'; readonly atScrollEdge: boolean };

export function brnDrawerSwipeAreaYieldsAtEdge(edge: BrnDrawerSwipeAreaScrollEdgeReading): boolean {
	switch (edge.kind) {
		case 'not-observed': {
			return false;
		}
		case 'observed': {
			return edge.atScrollEdge;
		}
	}
}
