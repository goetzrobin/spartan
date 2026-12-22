export function brnFlooredRemainder(value: number, divisor: number): number {
	return value - Math.floor(value / divisor) * divisor;
}
