/**
 * What someone started on another page, carried to the scanner.
 *
 * A person who lands on a shared verdict has their own product in mind right
 * then. They give it there, and the front page opens with it in hand: a link
 * is scanned at once, a photo is ready to scan. It lives in memory for that
 * one step and is read once. Nothing is stored and nothing is in the address.
 */
export interface Handoff { url?: string; file?: File }
let waiting: Handoff | null = null;
export function handOver(thing: Handoff): void { waiting = thing; }
export function takeHandoff(): Handoff | null { const thing = waiting; waiting = null; return thing; }
