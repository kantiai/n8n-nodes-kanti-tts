'use strict';
// Runs the built node the way n8n does and compares 50 reference sentences, sample for sample.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { KantiTts } = require('../dist/nodes/KantiTts/KantiTts.node.js');
const { split } = require('../dist/nodes/KantiTts/engine.js');

const lines = (name) => readFileSync(`${__dirname}/${name}`, 'utf8').trim().split(/\r?\n/);

function sum(pcm) {
	let value = 2166136261;
	for (const byte of pcm) value = Math.imul(value ^ byte, 16777619);
	return value >>> 0;
}

function run(texts, continueOnFail = false) {
	return new KantiTts().execute.call({
		getInputData: () => texts.map((text) => ({ json: { text } })),
		getNodeParameter: (name, i, fallback) => (name === 'text' ? texts[i] : fallback),
		getNode: () => ({ name: 'Kanti Tiny TTS', type: 'n8n-nodes-kanti-tts.kantiTts', typeVersion: 1 }),
		continueOnFail: () => continueOnFail,
		helpers: { prepareBinaryData: async (data, fileName, mimeType) => ({ data, fileName, mimeType }) },
	});
}

(async () => {
	const texts = lines('sentences.txt');
	const [items] = await run(texts);
	const got = items.map(({ binary }, i) => {
		const pcm = binary.data.data.subarray(44);
		return `${i + 1} ${pcm.length / 2} ${sum(pcm)}`;
	});
	assert.deepEqual(got, lines('expected.txt'));
	assert.equal(items[0].binary.data.mimeType, 'audio/wav');
	assert.equal(items[7].pairedItem.item, 7);

	await assert.rejects(run(['  ']), /no text to speak/);
	const [mixed] = await run([' ', 'Hello.'], true);
	assert.match(mixed[0].json.error, /no text to speak/);
	assert.ok(mixed[1].binary.data.data.length > 10000);

	const long = 'It is five o’clock. '.repeat(9000);
	const pieces = split(long, 65536);
	assert.ok(pieces.length > 1 && pieces.every((piece) => piece.length <= 65536));
	assert.equal(Buffer.concat(pieces).toString(), long);
	console.log(`${got.length}/50 sentences are exact`);
})();
