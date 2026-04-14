export interface IPCRequest<T = unknown> {
  id: string;
  params: T;
}

export interface IPCResponse<T = unknown> {
  id: string;
  result: T | null;
}

export type RequestHandler<P = unknown, R = unknown> = (
  params: IPCRequest<P>['params']
) => Promise<IPCResponse<R>['result']>;

export interface TaskRequestParams {
  taskId: string;
  action: TaskAction;
  projectId?: string | null;
}

export interface TaskResponseResult {
  status: boolean;
  project: string;
  data?: unknown;
  error?: {
    message: string;
    code: string;
    payload?: unknown;
  };
}

export enum TaskAction {
  START_TASK = 'start-task',
  RESTART_TASK = 'restart-task',
  STOP_TASK = 'stop-task',
  GET_TASK_STATUS = 'get-task-status',
}
