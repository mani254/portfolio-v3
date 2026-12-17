import {
  All,
  Controller,
  ForbiddenException,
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

const BLOCKED_DIRECT_AUTH_PATHS = [
  '/api/auth/sign-up',
  '/api/auth/forget-password',
  '/api/auth/request-password-reset',
  '/api/auth/reset-password',
];

@ApiTags('Better Auth Engine')
@Public()
@Controller({ path: 'auth', version: VERSION_NEUTRAL })
export class BetterAuthController {
  /**
   * Catches all requests to /api/auth/* (e.g. /api/auth/get-session, /api/auth/sign-out, etc.)
   * without URI versioning prefix and passes them directly to the Better Auth handler.
   * Blocks raw sign-up/password-reset paths so OTP-verified AuthController routes are enforced.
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
    const pathname = req.url.split('?')[0]?.toLowerCase() ?? '';
    if (
      BLOCKED_DIRECT_AUTH_PATHS.some(
        (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
      )
    ) {
      throw new ForbiddenException(
        'Use OTP-verified /api/v1/auth endpoints for registration and password resets.',
      );
    }

    const host = req.host || req.headers.host || 'localhost';
    const url = `${req.protocol}://${host}${req.url}`;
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
