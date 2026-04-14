import { TaskStartCommand } from './task-start.js';
import { TaskStatusCommand } from './task-status.js';
import { TaskRestartCommand } from './task-restart.js';
import { TaskStopCommand } from './task-stop.js';

/**
 * Task group command
 */
export class TaskCommand extends runium.class.RuniumCommand {
  /**
   * Subcommands
   */
  subcommands = [
    TaskStartCommand,
    TaskRestartCommand,
    TaskStopCommand,
    TaskStatusCommand,
  ];

  /**
   * Config command
   */
  protected config(): void {
    this.command.name('task').description('manage tasks');
  }

  /**
   * Handle command
   */
  protected async handle(): Promise<void> {
    this.command.help();
  }
}
