import { createInterface } from 'node:readline';
import { parentPort } from 'node:worker_threads';

const responses = createInterface({ input: process.stdin, crlfDelay: Infinity })[Symbol.asyncIterator]();
let nextId = 0;
let transportError;
parentPort.on('message', message => {
  if (message.transportError) {
    transportError = new Error(message.transportError);
    process.stdin.destroy();
  }
});

export async function transform(request) {
  const id = ++nextId;
  if (transportError) throw transportError;
  process.stdout.write(JSON.stringify({ id, ...request }) + '\n');
  const line = await responses.next();
  if (transportError) throw transportError;
  if (line.done) throw new Error('External adapter closed stdout before replying');
  const reply = JSON.parse(line.value);
  if (reply?.id !== id || ('output' in reply) === ('error' in reply))
    throw new Error('Expected a matching stdio response with exactly one output or error');
  if ('error' in reply) {
    if (typeof reply.error !== 'string') throw new Error('Expected a string stdio error');
    throw new Error(reply.error);
  }
  return reply.output;
}
