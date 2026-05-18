import { randomUUID } from 'node:crypto';
import { IPCClient, IPCSocket } from 'ipc-eventer';
import { JSONObject } from '@runium/types-plugin';
import { ErrorCode } from '../constants.js';
import { IPCRequest, IPCResponse, RequestHandler } from '../types.js';

/**
 * IPC client for task manager
 */
export class TaskManagerIPCClient extends IPCClient {
  /**
   * Connected socket
   */
  private socket: IPCSocket | null = null;

  /**
   * Request resolvers
   */
  private requestResolvers: Map<string, (value: IPCResponse<unknown>) => void> =
    new Map();

  /**
   * Server request handler
   */
  private requestHandler: RequestHandler | null = null;

  constructor(pipeName: string, name: string) {
    super(pipeName, {
      name,
      reconnect: false,
    });
  }

  /**
   * Initialize client connection
   */
  async init(): Promise<void> {
    await new Promise<void>((resolve, reject) => {
      this.on('connected', (socket: IPCSocket) => {
        this.socket = socket;
        socket.on('response', (response: IPCResponse) =>
          this.onResponse(response)
        );
        socket.on('request', (request: IPCRequest) => this.onRequest(request));
        resolve();
      });
      this.on('error', error => reject(error));

      this.connect().catch(error => reject(error));
    });
  }

  /**
   * Set the request handler
   * @param handler
   */
  setRequestHandler(handler: RequestHandler): void {
    this.requestHandler = handler;
  }

  /**
   * Send request to server and wait for response
   * @param params
   */
  async sendRequest<P = JSONObject, T = JSONObject>(
    params?: P
  ): Promise<IPCResponse<T>> {
    return new Promise<IPCResponse<T>>(resolve => {
      const id = randomUUID();
      this.requestResolvers.set(
        id,
        resolve as (value: IPCResponse<unknown>) => void
      );

      this.socket?.emit('request', { id, params });
    });
  }

  /**
   * Handle response from server
   * @param response
   */
  private onResponse(response: IPCResponse<unknown>): void {
    const resolver = this.requestResolvers.get(response.id as string);
    if (resolver) {
      this.requestResolvers.delete(response.id as string);
      resolver(response);
    }
  }

  /**
   * Handle request
   * @param request
   */
  private async onRequest(request: IPCRequest): Promise<void> {
    const requestId = request.id as string;
    const requestParams = request.params;

    try {
      const result = await this.requestHandler?.(requestParams);

      // send response back to server
      this.socket?.emit('response', {
        id: requestId,
        result,
      });
    } catch (ex) {
      this.socket?.emit('response', {
        id: requestId,
        result: {
          error: {
            message: (ex as Error).message || JSON.stringify(ex),
            code: ErrorCode.REQUEST_HANDLER_ERROR,
            payload: request,
          },
        },
      });
    }
  }
}
