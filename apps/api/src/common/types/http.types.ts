import type { NodeRequest, NodeResponse } from '@nestjs/platform-node';

export type AppRequest = NodeRequest & {
  cookies?: Record<string, string | undefined>;
};

export type AppResponse = NodeResponse;

export type AppNextFunction = (err?: unknown) => void;
