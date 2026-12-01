import { parentPort, workerData } from 'node:worker_threads';

const { transform } = await import(workerData ?? './stdio-worker.mjs');
if (typeof transform !== 'function') throw new Error('Adapter module must export transform(request)');
parentPort.on('message', async request => {
  if (request.transportError) return;
  try {
    const output = await transform(request);
    if (typeof output !== 'string') throw new TypeError('Adapter output must be a string');
    parentPort.postMessage({ output });
  } catch (err) {
    parentPort.postMessage({ error: String(err) });
  }
});
