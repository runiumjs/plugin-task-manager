import { initIPC } from '../ipc/init.js';
import {
  IPCResponse,
  TaskAction,
  TaskRequestParams,
  TaskResponseResult,
} from '../types.js';

/**
 * Base task command
 */
export abstract class TaskCommand extends runium.class.RuniumCommand {
  /**
   * Action
   */
  protected abstract action: TaskAction;

  /**
   * Handle command
   * @param task
   * @param project
   * @param file
   */
  protected async handle(
    task: string,
    project: string,
    { file: isFile }: { file: boolean }
  ): Promise<void> {
    await this.process(task, project, isFile);
  }

  /**
   * Process command
   * @param task
   * @param project
   * @param isFile
   */
  protected async process(
    task: string,
    project: string,
    isFile: boolean
  ): Promise<void> {
    const clearSpinner = runium.output.spinner(() => true, 'Processing...');

    let projectId = null;
    if (project) {
      projectId = isFile ? runium.utils.pathToId(project) : project;
    }

    const client = await initIPC(`${this.action}:${Date.now()}`);
    const { result } = await client.sendRequest<
      TaskRequestParams,
      IPCResponse<TaskResponseResult>[] | TaskResponseResult
    >({
      taskId: task,
      projectId,
      action: this.action,
    });
    client.disconnect();

    clearSpinner();

    if (!Array.isArray(result) && result && result.error) {
      throw new runium.class.RuniumError(
        result.error.message,
        result.error.code,
        result.error.payload
      );
    }

    const taskResults = Array.isArray(result)
      ? result.filter(r => r.result)
      : [];

    if (taskResults.length) {
      const outputData = taskResults.map(r => {
        const { data, error, project } = r.result!;
        const resultText = error ? error.message : data ? data : 'Ok';

        return {
          project,
          result: resultText,
        };
      });
      runium.output.table(outputData, ['project', 'result']);
    } else {
      runium.output.warn(
        project
          ? `Project "${project}" not started`
          : 'No started projects found'
      );
    }
  }
}
