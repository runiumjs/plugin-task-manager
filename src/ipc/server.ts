import { randomUUID } from 'node:crypto';
import { setTimeout } from 'node:timers';
import { IPCServer, IPCSocket } from 'ipc-eventer';
import { ErrorCode, IPC_DAEMON_NO_CLIENTS_TIMEOUT } from '../constants.js';
import { IPCRequest, IPCResponse } from '../types.js';

interface PendingRequest {
  socket: IPCSocket;
  requestId: string;
  pendingResponses: IPCResponse[];
  responsesCount: number;
}

/**
 * IPC server for task manager
 */
export class TaskManagerIPCServer extends IPCServer {
  /**
   * Connected clients
   */
  private clients: Map<string, IPCSocket> = new Map();

  /**
   * Connected clients for projects processing
   */
  private projectClients: Map<string, IPCSocket> = new Map();

  /**
   * No clients timeout
   */
  private noClientsTimeout: NodeJS.Timeout | null = null;

  /**
   * Pending requests
   */
  private pendingRequests: Map<string, PendingRequest> = new Map();

  constructor(pipeName: string) {
    super(pipeName);
  }

  /**
   * Initialize server
   */
  async init(): Promise<void> {
    await new Promise<void>((resolve, reject) => {
      this.on('listening', () => resolve());
      this.on('error', error => reject(error));
      this.on('connected', (socket: IPCSocket) =>
        this.onClientConnected(socket)
      );
      this.on('disconnected', (socket: IPCSocket) =>
        this.onClientDisconnected(socket)
      );
      this.start();
    });
  }

  /**
   * Handle client connection
   * @param socket
   */
  private onClientConnected(socket: IPCSocket): void {
    const socketName = socket.name || socket.id;
    console.log('Client connected:', socketName);

    this.clients.set(socketName!, socket);
    if (socketName?.startsWith('project:')) {
      const projectName = socketName!.split(':')[1];
      this.projectClients.set(projectName, socket);
    }

    // Set up event listeners for this socket
    socket.on('request', (request: IPCRequest) =>
      this.onClientRequest(socket, request)
    );
    socket.on('response', (response: IPCResponse) =>
      this.onClientResponse(socket, response)
    );

    // Clear no clients timeout if a new client connects
    if (this.noClientsTimeout) {
      clearTimeout(this.noClientsTimeout);
      this.noClientsTimeout = null;
    }
  }

  /**
   * Handle client disconnection
   * @param socket
   */
  private onClientDisconnected(socket: IPCSocket): void {
    const socketName = socket.name || socket.id;
    console.log('Client disconnected:', socketName);

    this.clients.delete(socketName!);
    if (socketName?.startsWith('project:')) {
      const projectName = socketName!.split(':')[1];
      this.projectClients.delete(projectName);
    }

    // Start no clients timeout if all clients have disconnected
    if (this.clients.size === 0) {
      console.log(
        `No clients connected. Wait for new client (${IPC_DAEMON_NO_CLIENTS_TIMEOUT}ms)`
      );
      this.noClientsTimeout = setTimeout(() => {
        console.log('No new clients connected for timeout. Stop IPC server');
        this.emit('exit');
      }, IPC_DAEMON_NO_CLIENTS_TIMEOUT);
    }
  }

  /**
   * Handle request from client
   * @param socket
   * @param request
   */
  private async onClientRequest(
    socket: IPCSocket,
    request: IPCRequest
  ): Promise<void> {
    try {
      const targetClients = Array.from(this.projectClients.values());

      if (targetClients.length === 0) {
        socket.emit('response', {
          id: request.id,
          result: [],
        });
        return;
      }

      const targetRequestId = randomUUID();

      this.pendingRequests.set(targetRequestId, {
        socket: socket,
        requestId: request.id as string,
        pendingResponses: [],
        responsesCount: targetClients.length,
      });

      targetClients.forEach(targetSocket => {
        const targetRequest = {
          id: targetRequestId,
          params: request.params,
        };
        targetSocket.emit('request', targetRequest);
      });
    } catch (ex) {
      socket.emit('response', {
        id: request.id,
        result: {
          error: {
            message: (ex as Error).message || 'Unknown error',
            code: ErrorCode.REQUEST_HANDLER_ERROR,
            payload: request,
          },
        },
      });
    }
  }

  /**
   * Handle response from client
   * @param socket
   * @param response
   */
  private onClientResponse(socket: IPCSocket, response: IPCResponse): void {
    const targetRequestId = response.id as string;

    const pendingRequest = this.pendingRequests.get(targetRequestId);
    if (!pendingRequest) {
      return;
    }

    // add response
    pendingRequest.pendingResponses.push(response);

    // if all responses received
    if (
      pendingRequest.pendingResponses.length >= pendingRequest.responsesCount
    ) {
      const aggregatedResponse = {
        id: pendingRequest.requestId,
        result: pendingRequest.pendingResponses,
      };

      pendingRequest.socket.emit('response', aggregatedResponse);

      this.pendingRequests.delete(targetRequestId);
    }
  }
}
