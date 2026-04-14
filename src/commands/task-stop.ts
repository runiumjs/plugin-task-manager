import { TaskCommand } from './task-command.js';
import { TaskAction } from '../types.js';

/**
 * Task stop command
 */
export class TaskStopCommand extends TaskCommand {
  /**
   * Action
   */
  protected action: TaskAction = TaskAction.STOP_TASK;

  /**
   * Config command
   */
  protected config(): void {
    this.command
      .name('stop')
      .description('stop task')
      .option('-f, --file', 'use file path instead of project name')
      .argument('<task>', 'task name')
      .argument('[project]', 'project name');
  }
}
