import type {
	IExecuteFunctions,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
} from 'n8n-workflow';
import { NodeConnectionTypes, NodeOperationError } from 'n8n-workflow';

import { DEFAULT_SEED, SAMPLE_RATE, sayWav } from './engine';

export class KantiTts implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Kanti Tiny TTS',
		name: 'kantiTts',
		icon: { light: 'file:kanti.svg', dark: 'file:kanti.svg' },
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["text"]}}',
		description: 'Turn English text into speech without an API key',
		defaults: { name: 'Kanti Tiny TTS' },
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		properties: [
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				options: [{ name: 'Speak', value: 'speak', action: 'Turn text into speech' }],
				default: 'speak',
			},
			{
				displayName: 'Text',
				name: 'text',
				type: 'string',
				typeOptions: { rows: 3 },
				default: '',
				required: true,
				placeholder: 'e.g. Your morning report is ready.',
				description: 'English text to speak',
			},
			{
				displayName: 'Put Output File in Field',
				name: 'binaryPropertyName',
				type: 'string',
				default: 'data',
				required: true,
				hint: 'The name of the output binary field to put the WAV file in',
			},
			{
				displayName: 'File Name',
				name: 'fileName',
				type: 'string',
				default: 'kanti.wav',
				required: true,
				description: 'Name of the WAV file',
			},
			{
				displayName: 'Seed',
				name: 'seed',
				type: 'number',
				default: DEFAULT_SEED,
				required: true,
				description: 'Changes the delivery a little. The same text and seed always sound the same.',
			},
		],
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const output: INodeExecutionData[] = [];

		for (let i = 0; i < items.length; i++) {
			try {
				const text = String(this.getNodeParameter('text', i));
				const field = this.getNodeParameter('binaryPropertyName', i, 'data') as string;
				const fileName = this.getNodeParameter('fileName', i, 'kanti.wav') as string;
				const seed = this.getNodeParameter('seed', i, DEFAULT_SEED) as number;
				const wav = sayWav(text, seed);
				output.push({
					json: {
						...items[i].json,
						kanti: {
							sampleRate: SAMPLE_RATE,
							durationSeconds: Number(((wav.length - 44) / 2 / SAMPLE_RATE).toFixed(3)),
							bytes: wav.length,
						},
					},
					binary: {
						...items[i].binary,
						[field]: await this.helpers.prepareBinaryData(wav, fileName, 'audio/wav'),
					},
					pairedItem: { item: i },
				});
			} catch (error) {
				if (!this.continueOnFail()) {
					throw new NodeOperationError(this.getNode(), error as Error, { itemIndex: i });
				}
				output.push({ json: { error: (error as Error).message }, pairedItem: { item: i } });
			}
		}
		return [output];
	}
}
