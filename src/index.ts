import { Plugin, Project } from '@runium/types-plugin';
import { TaskCommand } from './commands/task.js';
import { initRequestHandler } from './request-handler.js';

export default function (): Plugin {
  return {
    name: 'task-manager',
    app: {
      commands: [TaskCommand],
    },
    hooks: {
      project: {
        async beforeStart({
          path,
          project,
          name,
        }: {
          path: string;
          project: Project;
          name: string;
        }) {
          await initRequestHandler({ path, project, name });
        },
      },
    },
  } as Plugin;
}
