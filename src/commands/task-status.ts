import { TaskCommand } from './task-command.js';
import { TaskAction } from '../types.js';

/**
 * Task status command
 */
export class TaskStatusCommand extends TaskCommand {
  /**
   * Action
   */
  protected action: TaskAction = TaskAction.GET_TASK_STATUS;

  /**
   * Config command
   */
  protected config(): void {
    this.command
      .name('status')
      .description('get task status')
      .option('-f, --file', 'use file path instead of project name')
      .argument('<task>', 'task name')
      .argument('[project]', 'project name');
  }
}
