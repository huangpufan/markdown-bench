import { spawn } from 'node:child_process';
import type { Worker } from 'node:worker_threads';

export interface StdioAdapter { command: string; args: readonly string[] }

export function createStdioAdapter(command: string, args: readonly string[] = []): StdioAdapter {
  if (!command) throw new Error('Expected a stdio adapter executable');
  return { command, args: [...args] };
}

// The parent owns the process handle so even forced worker termination reaps the engine.
export function connectStdio(worker: Worker, spec: StdioAdapter) {
  const child = spawn(spec.command, spec.args, { stdio: ['pipe', 'pipe', 'inherit'] });
  const closed = new Promise<void>(resolve => child.once('close', () => resolve()));
  child.once('error', err => worker.postMessage({ transportError: err.message }));
  child.stdin.on('error', err => worker.postMessage({ transportError: err.message }));
  worker.stdout!.pipe(child.stdin);
  child.stdout.pipe(worker.stdin!);
  const close = () => {
    if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL');
    return closed;
  };
  worker.once('exit', close);
  return close;
}
