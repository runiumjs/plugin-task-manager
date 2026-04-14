import { TaskCommand } from './task-command.js';
import { TaskAction } from '../types.js';

/**
 * Task start command
 */
export class TaskStartCommand extends TaskCommand {
  /**
   * Action
   */
  protected action: TaskAction = TaskAction.START_TASK;

  /**
   * Config command
   */
  protected config(): void {
    this.command
      .name('start')
      .description('start task')
      .option('-f, --file', 'use file path instead of project name')
      .argument('<task>', 'task name')
      .argument('[project]', 'project name');
  }
}
