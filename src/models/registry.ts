export type ModelInfo = {
	id: string;
	name: string;
	sizeMB: number;
	path: string; // relative under /models
	input: { name: string; shape: number[] };
	output: { name: string; shape: number[] };
	recommendedResolution: number; // square side
};

export const MODELS: ModelInfo[] = [
	{
		id: 'vangogh',
		name: 'Van Gogh',
		sizeMB: 3.2,
		path: '/models/vangogh.onnx',
		input: { name: 'input', shape: [1, 3, 256, 256] },
		output: { name: 'output', shape: [1, 3, 256, 256] },
		recommendedResolution: 512
	},
	{
		id: 'picasso',
		name: 'Picasso',
		sizeMB: 3.5,
		path: '/models/picasso.onnx',
		input: { name: 'input', shape: [1, 3, 256, 256] },
		output: { name: 'output', shape: [1, 3, 256, 256] },
		recommendedResolution: 512
	},
	{
		id: 'cyberpunk',
		name: 'Cyberpunk',
		sizeMB: 3.1,
		path: '/models/cyberpunk.onnx',
		input: { name: 'input', shape: [1, 3, 256, 256] },
		output: { name: 'output', shape: [1, 3, 256, 256] },
		recommendedResolution: 512
	}
];

export function getModelById(id: string) {
	return MODELS.find(m => m.id === id);
}

