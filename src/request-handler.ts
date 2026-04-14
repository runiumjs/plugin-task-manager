import { Project } from '@runium/types-plugin';
import { initIPC } from './ipc/init.js';
import {
  RequestHandler,
  TaskAction,
  TaskRequestParams,
  TaskResponseResult,
} from './types.js';
import { ErrorCode } from './constants.js';

interface RequestHandlerParams {
  path: string;
  project: Project;
  name: string;
}

/**
 * Initialize request handler for project
 * @param path
 * @param project
 * @param name
 */
export async function initRequestHandler({
  path,
  project,
  name,
}: RequestHandlerParams): Promise<void> {
  // add handler only when project really because validation can fail
  const { ProjectEvent, ProjectStatus } = runium.enum;
  const handler = createHandler({ path, project, name });

  let client: Awaited<ReturnType<typeof initIPC>> | null = null;
  project.on(ProjectEvent.STATE_CHANGE, async state => {
    if (state.status === ProjectStatus.STARTED) {
      client = await initIPC(`project:${name || runium.utils.pathToId(path)}`);
      client.setRequestHandler(handler as RequestHandler);
    } else if (state.status === ProjectStatus.STOPPED && client) {
      client.disconnect();
      client = null;
    }
  });
}

/**
 * Create request handler
 * @param path
 * @param project
 * @param name
 */
function createHandler({
  project,
  name,
  path,
}: RequestHandlerParams): RequestHandler<
  TaskRequestParams,
  TaskResponseResult
> {
  const id = name || runium.utils.pathToId(path);
  const { ProjectStatus } = runium.enum;
  return async ({
    projectId,
    action,
    taskId,
  }: TaskRequestParams): Promise<TaskResponseResult | null> => {
    // if project id not provided - broadcast
    if (
      (!projectId || projectId === id) &&
      project.getState().status === ProjectStatus.STARTED
    ) {
      const result: TaskResponseResult = {
        project: name || path,
        status: true,
      };

      const taskState = project.getTaskState(taskId);
      if (taskState) {
        let error: string = '';

        switch (action) {
          case TaskAction.START_TASK:
            await project.startTask(taskId);
            break;
          case TaskAction.RESTART_TASK:
            await project.restartTask(taskId);
            break;
          case TaskAction.STOP_TASK:
            await project.stopTask(taskId);
            break;
          case TaskAction.GET_TASK_STATUS:
            result.data = taskState.status;
            break;
          default:
            error = 'Action not supported';
            break;
        }

        if (error) {
          result.error = {
            message: error,
            code: ErrorCode.ACTION_CANNOT_BE_PERFORMED,
          };
          result.status = false;
        }
        return result;
      } else {
        result.status = false;
        result.error = {
          message: 'Task not found',
          code: ErrorCode.ACTION_CANNOT_BE_PERFORMED,
        };
      }

      return result;
    }
    // another project
    return null;
  };
}
