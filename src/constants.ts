/**
 * IPC pipe name
 */
export const IPC_PIPE_NAME = 'runium-task-manager';

/**
 * IPC daemon no clients timeout in milliseconds
 */
export const IPC_DAEMON_NO_CLIENTS_TIMEOUT = 30 * 1000;

/**
 * IPC daemon log filename
 */
export const IPC_DAEMON_LOG_FILENAME = 'ipc-daemon.log';

/**
 * IPC daemon PID filename
 */
export const IPC_DAEMON_PID_FILENAME = 'ipc-daemon.pid';

/**
 * IPC connection timeout
 */
export const IPC_CONNECTION_TIMEOUT = 5 * 1000;

/**
 * Error codes
 */
export enum ErrorCode {
  IPC_CLIENT_CONNECTION_ERROR = 'ipc-client-connection-error',
  REQUEST_HANDLER_ERROR = 'request-handler-error',
  ACTION_CANNOT_BE_PERFORMED = 'action-cannot-be-performed',
  PROJECT_NOT_STARTED = 'project-not-started',
}
