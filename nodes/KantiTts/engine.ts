import { voice } from './voice';

export const SAMPLE_RATE = 24000;
export const DEFAULT_SEED = 0x5eed1234;

interface Exports {
	memory: { buffer: ArrayBuffer };
	kanti_init(): void;
	kanti_text_buf(): number;
	kanti_text_cap(): number;
	kanti_say(bytes: number, seed: number): number;
}

// The few parts of WebAssembly that are used here. n8n's TypeScript settings leave out the browser library.
declare const WebAssembly: {
	Module: new (bytes: Uint8Array) => object;
	Instance: new (module: object, imports: object) => { exports: unknown };
};

let engine: Exports | undefined;
let chunks: Buffer[] = [];

function start(): Exports {
	const instance = new WebAssembly.Instance(new WebAssembly.Module(Buffer.from(voice, 'base64')), {
		env: {
			on_pcm(at: number, samples: number): number {
				chunks.push(Buffer.from(Buffer.from(engine!.memory.buffer, at, samples * 2)));
				return 0;
			},
		},
	});
	const exports = instance.exports as Exports;
	exports.kanti_init();
	return exports;
}

/** Text for the voice, in pieces of at most `limit` bytes, cut after a sentence or at a space. */
export function split(text: string, limit: number): Buffer[] {
	const pieces: Buffer[] = [];
	let rest = text;
	while (Buffer.byteLength(rest) > limit) {
		// A character of JavaScript text needs at most 3 bytes.
		const most = Math.floor(limit / 3);
		const part = rest.slice(0, most);
		const sentence = Math.max(part.lastIndexOf('. '), part.lastIndexOf('! '), part.lastIndexOf('? '));
		const space = part.lastIndexOf(' ');
		const end = sentence > most / 2 ? sentence + 2 : space > 0 ? space + 1 : most;
		pieces.push(Buffer.from(rest.slice(0, end)));
		rest = rest.slice(end);
	}
	pieces.push(Buffer.from(rest));
	return pieces.filter((piece) => piece.toString().trim() !== '');
}

/** Speaks English text and returns a WAV file: 24 kHz, 16 bit, mono. */
export function sayWav(text: string, seed: number = DEFAULT_SEED): Buffer {
	if (text.trim() === '') throw new Error('There is no text to speak');
	engine ??= start();
	const buffer = engine.kanti_text_buf();
	chunks = [];
	for (const piece of split(text, engine.kanti_text_cap())) {
		new Uint8Array(engine.memory.buffer, buffer, piece.length).set(piece);
		const result = engine.kanti_say(piece.length, seed >>> 0);
		if (result === -2) throw new Error('There is no English text to speak');
		if (result < 0) throw new Error(`Kanti could not speak this text (code ${result})`);
	}
	const pcm = Buffer.concat(chunks);
	chunks = [];

	const header = Buffer.alloc(44);
	header.write('RIFF', 0, 'ascii');
	header.writeUInt32LE(36 + pcm.length, 4);
	header.write('WAVEfmt ', 8, 'ascii');
	header.writeUInt32LE(16, 16);
	header.writeUInt16LE(1, 20);
	header.writeUInt16LE(1, 22);
	header.writeUInt32LE(SAMPLE_RATE, 24);
	header.writeUInt32LE(SAMPLE_RATE * 2, 28);
	header.writeUInt16LE(2, 32);
	header.writeUInt16LE(16, 34);
	header.write('data', 36, 'ascii');
	header.writeUInt32LE(pcm.length, 40);
	return Buffer.concat([header, pcm]);
}
