import {
  All,
  Controller,
  NotFoundException,
  Req,
  Res,
  VERSION_NEUTRAL,
} from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { toWebHeaders } from '../../common';
import { auth } from './better-auth.config';
import { Public } from './decorators/public.decorator';

@ApiTags('Better Auth Engine')
@Public()
@Controller({ path: 'auth', version: VERSION_NEUTRAL })
export class BetterAuthController {
  /**
   * Catches all requests to /api/auth/* (e.g. /api/auth/get-session, /api/auth/sign-out, etc.)
   * without URI versioning prefix and passes them directly to the Better Auth handler.
   */
  @All('*')
  @ApiOperation({
    summary: 'Better Auth engine direct handler',
    description:
      'Passes client requests directly to Better Auth Web Standard request handler (e.g. /api/auth/get-session, /api/auth/sign-in/social, etc.)',
  })
  @ApiResponse({
    status: 200,
    description: 'Dynamic response from Better Auth handler',
  })
  async handleBetterAuth(
    @Req() req: FastifyRequest,
    @Res() reply: FastifyReply,
  ) {
    const url = `${req.protocol}://${req.hostname}${req.url}`;
    const headers = toWebHeaders(req.headers);
    headers.delete('content-length');

    let serializedBody: string | undefined;
    if (['POST', 'PUT', 'PATCH'].includes(req.method) && req.body !== undefined) {
      if (typeof req.body === 'string') {
        serializedBody = req.body;
      } else {
        serializedBody = JSON.stringify(req.body);
        headers.set('content-type', 'application/json');
      }
    }

    const webRequest = new Request(url, {
      method: req.method,
      headers,
      body: serializedBody,
    });

    const response = await auth.handler(webRequest);

    if (!response) {
      throw new NotFoundException(`Better Auth route not found: ${req.url}`);
    }

    if (response.status === 404) {
      throw new NotFoundException(`Route not found: ${req.url}`);
    }

    reply.status(response.status);

    // Preserve multi-value Set-Cookie headers cleanly alongside normal headers
    const setCookies =
      typeof response.headers.getSetCookie === 'function'
        ? response.headers.getSetCookie()
        : [];
    if (setCookies.length > 0) {
      reply.header('set-cookie', setCookies);
    }

    response.headers.forEach((value, key) => {
      if (key.toLowerCase() !== 'set-cookie') {
        reply.header(key, value);
      }
    });

    if (!response.body) {
      return reply.send();
    }

    const text = await response.text();
    return reply.send(text);
  }
}
