import { spawn } from 'node:child_process';
import { join } from 'node:path';
import { openSync } from 'node:fs';

import { TaskManagerIPCClient } from './client.js';
import {
  ErrorCode,
  IPC_PIPE_NAME,
  IPC_DAEMON_LOG_FILENAME,
  IPC_DAEMON_PID_FILENAME,
  IPC_CONNECTION_TIMEOUT,
} from '../constants.js';

const connectWithTimeout = (
  client: TaskManagerIPCClient,
  timeout = IPC_CONNECTION_TIMEOUT
) => {
  return Promise.race([
    client.connect(),
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error('Connection timeout')), timeout)
    ),
  ]);
};

/**
 * Initialize IPC client and server
 * @param clientName
 */
export async function initIPC(
  clientName: string = 'task-manager'
): Promise<TaskManagerIPCClient> {
  let isServerStarted = true;

  // try connect to server
  const client = new TaskManagerIPCClient(IPC_PIPE_NAME, clientName);
  await client.init().catch(() => (isServerStarted = false));

  try {
    // if cannot connect to server, start server daemon
    if (!isServerStarted) {
      await startDaemon(IPC_PIPE_NAME);
      // try to connect again
      await connectWithTimeout(client);
    }
  } catch (e) {
    throw new runium.class.RuniumError(
      'Failed to connect to IPC daemon',
      ErrorCode.IPC_CLIENT_CONNECTION_ERROR,
      {
        pipeName: IPC_PIPE_NAME,
        clientName,
        original: e,
      }
    );
  }

  return client;
}

/**
 * Start IPC server daemon
 * @param pipeName
 */
async function startDaemon(pipeName: string): Promise<void> {
  const daemonPath = join(import.meta.dirname, 'daemon.js');

  await runium.storage.ensureDirExists(['task-manager']);

  // write logs to storage
  const logPath = runium.storage.getPath([
    'task-manager',
    IPC_DAEMON_LOG_FILENAME,
  ]);
  const out = openSync(logPath, 'w');
  const err = openSync(logPath, 'w');

  const child = spawn(process.execPath, [daemonPath, pipeName], {
    detached: true,
    stdio: ['ignore', out, err, 'ipc'],
  });

  await runium.storage.write(
    ['task-manager', IPC_DAEMON_PID_FILENAME],
    String(child.pid)
  );

  child.unref();

  return new Promise<void>((resolve, reject) => {
    child.on('message', message => {
      if (message === 'started') {
        resolve();
      } else {
        reject(new Error('Failed to start IPC daemon'));
      }
    });

    child.on('error', error => {
      reject(error);
    });

    child.on('exit', (code, signal) => {
      reject(
        new Error(`IPC daemon exited with code ${code} and signal ${signal}`)
      );
    });
  });
}
