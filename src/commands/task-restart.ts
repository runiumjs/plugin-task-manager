import { TaskCommand } from './task-command.js';
import { TaskAction } from '../types.js';

/**
 * Task restart command
 */
export class TaskRestartCommand extends TaskCommand {
  /**
   * Action
   */
  protected action: TaskAction = TaskAction.RESTART_TASK;

  /**
   * Config command
   */
  protected config(): void {
    this.command
      .name('restart')
      .description('restart task')
      .option('-f, --file', 'use file path instead of project name')
      .argument('<task>', 'task name')
      .argument('[project]', 'project name');
  }
}
