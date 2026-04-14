import { TaskManagerIPCServer } from './server.js';

(async () => {
  const pipeName = process.argv[2];

  if (!pipeName) {
    console.error('IPC daemon pipe name is required');
    process.send?.('failed');
    process.exit(1);
  }

  const server = new TaskManagerIPCServer(pipeName);

  try {
    await server.init();
    console.log('IPC daemon started:', pipeName);
    process.send?.('started');

    server.on('exit', () => {
      console.log('IPC daemon stopped:', pipeName);
      process.exit(0);
    });
  } catch (err) {
    console.error('Failed to start IPC daemon', err);
    process.send?.('failed');
    process.exit(1);
  }
})();
