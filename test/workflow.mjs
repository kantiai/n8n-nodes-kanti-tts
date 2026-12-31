// Makes a workflow that speaks the 50 reference sentences inside n8n: node test/workflow.mjs > workflow.json
// Its last node throws when one sample differs.
import { readFileSync } from 'node:fs';

const lines = (name) =>
	readFileSync(new URL(name, import.meta.url), 'utf8').trim().split(/\r?\n/);
const code = `
const expected = ${JSON.stringify(lines('expected.txt'))};
const items = $input.all();
for (let i = 0; i < items.length; i++) {
  const wav = await this.helpers.getBinaryDataBuffer(i, 'data');
  let sum = 2166136261;
  for (const byte of wav.subarray(44)) sum = Math.imul(sum ^ byte, 16777619);
  const got = (i + 1) + ' ' + (wav.length - 44) / 2 + ' ' + (sum >>> 0);
  if (got !== expected[i]) throw new Error('got ' + got + ', expected ' + expected[i]);
}
if (items.length !== 50) throw new Error(items.length + ' items');
return [{ json: { result: '50/50 sentences are exact in n8n' } }];`;

const node = (name, type, typeVersion, parameters, x) => ({
	id: name, name, type, typeVersion, parameters, position: [x, 300],
});
const main = (name) => ({ main: [[{ node: name, type: 'main', index: 0 }]] });
console.log(
	JSON.stringify([
		{
			id: 'kantiproof',
			name: 'Kanti proof',
			active: false,
			settings: { executionOrder: 'v1' },
			nodes: [
				node('Start', 'n8n-nodes-base.manualTrigger', 1, {}, 0),
				node('Sentences', 'n8n-nodes-base.code', 2, {
					jsCode: `return ${JSON.stringify(lines('sentences.txt'))}.map((text) => ({ json: { text } }));`,
				}, 200),
				node('Kanti', 'n8n-nodes-kanti-tts.kantiTts', 1, { text: '={{ $json.text }}' }, 400),
				node('Compare', 'n8n-nodes-base.code', 2, { jsCode: code }, 600),
			],
			connections: { Start: main('Sentences'), Sentences: main('Kanti'), Kanti: main('Compare') },
		},
	]),
);
