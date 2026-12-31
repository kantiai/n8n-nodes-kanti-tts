// Puts the voice into the package as text, so the node never reads a file: node scripts/embed.mjs path/to/kanti.wasm
import { readFileSync, writeFileSync } from 'node:fs';

const wasm = readFileSync(process.argv[2]).toString('base64');
writeFileSync(
	new URL('../nodes/KantiTts/voice.ts', import.meta.url),
	`// Made by scripts/embed.mjs from kanti.wasm: the whole voice, engine included.\nexport const voice: string =\n\t'${wasm}';\n`,
);
