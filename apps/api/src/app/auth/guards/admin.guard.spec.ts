import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { AdminGuard } from './admin.guard';

function createMockContext(user?: { role?: string }): ExecutionContext {
  return {
    switchToHttp: () => ({
      getRequest: () => ({ user }),
    }),
  } as unknown as ExecutionContext;
}

describe('AdminGuard', () => {
  const guard = new AdminGuard();

  it('throws UnauthorizedException when user is missing', () => {
    assert.throws(
      () => guard.canActivate(createMockContext(undefined)),
      UnauthorizedException,
    );
  });

  it('throws ForbiddenException when user is not admin', () => {
    assert.throws(
      () => guard.canActivate(createMockContext({ role: 'user' })),
      ForbiddenException,
    );
  });

  it('returns true when user role is admin', () => {
    assert.equal(guard.canActivate(createMockContext({ role: 'admin' })), true);
  });
});
