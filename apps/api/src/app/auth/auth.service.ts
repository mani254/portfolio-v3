import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import type { UserEntity } from '@org/dal';
import {
  AuthSessionRepository,
  generateAccessibleColor,
  OtpRepository,
  UserRepository,
} from '@org/dal';
import type {
  BootstrapAdminRequest,
  BootstrapAdminStatusResponse,
} from '@org/shared';
import { hashPassword } from 'better-auth/crypto';
import type { Redis } from 'ioredis';
import crypto from 'node:crypto';
import { MailService } from '../mail/mail.service';
import { REDIS_CLIENT } from '../redis/redis.constants';
import { RedisPresenceService } from '../redis/redis-presence.service';
import { auth } from './better-auth.config';
import {
  AuthResponseDto,
  ForgotPasswordRequestDto,
  GoogleLoginRequestDto,
  LoginRequestDto,
  MessageResponseDto,
  RegisterRequestDto,
  ResendOtpRequestDto,
  SendOtpRequestDto,
  SendOtpResponseDto,
  SendPhoneOtpRequestDto,
  SendPhoneOtpResponseDto,
  UserResponseDto,
  VerifyOtpRequestDto,
  VerifyOtpResponseDto,
  VerifyPhoneOtpRequestDto,
  VerifyPhoneOtpResponseDto,
} from './dto';
import { GoogleAuthService } from './services/google-auth.service';
import { SmsService } from './services/sms.service';

const BOOTSTRAP_LOCK_KEY = 'auth:bootstrap_master_admin_lock';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private bootstrapInProgress = false;

  constructor(
    private readonly userRepository: UserRepository,
    private readonly otpRepository: OtpRepository,
    private readonly authSessionRepository: AuthSessionRepository,
    private readonly mailService: MailService,
    private readonly smsService: SmsService,
    private readonly googleAuthService: GoogleAuthService,
    private readonly redisPresenceService: RedisPresenceService,
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
  ) {}

  /**
   * Helper: Map DAL UserEntity to API UserResponseDto
   */
  private toUserResponseDto(user: UserEntity): UserResponseDto {
    return {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role || 'user',
      gender: user.gender ?? undefined,
      birthday: user.birthday
        ? user.birthday instanceof Date
          ? user.birthday.toISOString()
          : String(user.birthday)
        : undefined,
      avatar: user.avatar,
      status: user.status,
      isOnline: user.isOnline,
      provider:
        (user.provider as 'credentials' | 'google' | 'both') || 'credentials',
      phone: user.phone ?? undefined,
      phoneVerified: user.phoneVerified ?? false,
      emailVerified: user.emailVerified,
      color: user.color ?? undefined,
      createdAt:
        user.createdAt instanceof Date
          ? user.createdAt.toISOString()
          : String(user.createdAt),
      updatedAt:
        user.updatedAt instanceof Date
          ? user.updatedAt.toISOString()
          : String(user.updatedAt),
    };
  }

  /**
   * Helper: Create a persistent server session in Better Auth sessions collection.
   */
  private async createBetterAuthSession(
    userId: string,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<string> {
    return this.authSessionRepository.createSession(
      userId,
      ipAddress,
      userAgent,
    );
  }

  /**
   * 1. Send Email OTP
   */
  async sendOtp(dto: SendOtpRequestDto): Promise<SendOtpResponseDto> {
    const email = dto.email.toLowerCase().trim();

    // Enforce 60-second cooldown on the server (including synthetic cooldown for unknown forgot_password emails)
    const cooldown = await this.otpRepository.checkCooldown(
      email,
      dto.purpose,
      60,
    );
    if (cooldown.inCooldown) {
      throw new BadRequestException(
        `Please wait ${cooldown.remainingSeconds} seconds before requesting a new OTP code.`,
      );
    }

    if (dto.purpose === 'forgot_password' && this.redis.status === 'ready') {
      const fpCdKey = `otp:fp_cooldown:${email}`;
      const ttl = await this.redis.ttl(fpCdKey).catch(() => -1);
      if (ttl > 0) {
        throw new BadRequestException(
          `Please wait ${ttl} seconds before requesting a new OTP code.`,
        );
      }
    }

    if (dto.purpose === 'register') {
      const userExists = await this.userRepository.findByEmail(email);
      if (userExists) {
        throw new BadRequestException(
          'An account with this email is already registered',
        );
      }
    } else if (dto.purpose === 'forgot_password') {
      const userExists = await this.userRepository.findByEmail(email);
      if (!userExists) {
        if (this.redis.status === 'ready') {
          await this.redis.set(`otp:fp_cooldown:${email}`, '1', 'EX', 60).catch(() => undefined);
        }
        // Return identical response to prevent email enumeration
        return {
          message: 'OTP sent successfully to your email address',
          expiresInSeconds: 600,
          email,
        };
      }
    }

    // Generate cryptographically secure 6-digit code
    const otpCode = crypto.randomInt(100000, 1000000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    await this.otpRepository.createOtp({
      target: email,
      email,
      targetType: 'email',
      otp: otpCode,
      purpose: dto.purpose,
      expiresAt,
    });

    // Always log OTP in development so developers can see it in terminal logs
    if (process.env['NODE_ENV'] !== 'production') {
      this.logger.log(
        `[DEV OTP LOG] Generated OTP for ${email} (${dto.purpose}): ${otpCode}`,
      );
    }

    const sent = await this.mailService.sendOtpEmail(
      email,
      otpCode,
      dto.purpose === 'verify_email'
        ? 'register'
        : (dto.purpose as 'register' | 'forgot_password'),
    );

    if (!sent) {
      this.logger.warn(`Email delivery failed for ${email}`);
      if (process.env['NODE_ENV'] === 'production') {
        throw new BadRequestException(
          'Failed to send OTP email. Please try again later.',
        );
      }
    }

    return {
      message: 'OTP sent successfully to your email address',
      expiresInSeconds: 600,
      email,
    };
  }

  /**
   * 2. Resend Email OTP
   */
  async resendOtp(dto: ResendOtpRequestDto): Promise<SendOtpResponseDto> {
    return this.sendOtp(dto);
  }

  /**
   * 3. Verify Email OTP
   */
  async verifyOtp(dto: VerifyOtpRequestDto): Promise<VerifyOtpResponseDto> {
    const email = dto.email.toLowerCase().trim();

    const result = await this.otpRepository.verifyOtpCode({
      target: email,
      email,
      otp: dto.otp,
      purpose: dto.purpose,
    });

    if (!result.valid) {
      if (result.reason === 'TOO_MANY_ATTEMPTS') {
        throw new BadRequestException(
          'Too many invalid verification attempts. For your security, this OTP code has been invalidated. Please request a new one.',
        );
      }
      if (result.reason === 'EXPIRED') {
        throw new BadRequestException(
          'OTP code has expired. Please request a new code.',
        );
      }
      if (result.reason === 'NOT_FOUND') {
        throw new BadRequestException(
          'No active OTP request found. Please request a new verification code.',
        );
      }
      const attemptsMsg =
        result.remainingAttempts !== undefined
          ? ` (${result.remainingAttempts} attempts remaining)`
          : '';
      throw new BadRequestException(
        `Invalid OTP code. Please check and try again${attemptsMsg}.`,
      );
    }

    return {
      message: 'OTP verified successfully',
      email,
      purpose: dto.purpose,
      verified: true,
    };
  }

  /**
   * 4. Registration via Better Auth Engine
   */
  async register(dto: RegisterRequestDto): Promise<AuthResponseDto> {
    const email = dto.email.toLowerCase().trim();

    const existingUser = await this.userRepository.findByEmail(email);
    if (existingUser) {
      throw new BadRequestException('User with this email already exists');
    }

    const consumed = await this.otpRepository.consumeVerifiedOtp(
      email,
      'register',
      dto.otp,
    );
    if (!consumed) {
      throw new BadRequestException(
        'Please verify your OTP code before submitting registration',
      );
    }

    let token: string;
    try {
      const authRes = await auth.api.signUpEmail({
        body: {
          email,
          password: dto.password,
          name: dto.name,
        },
      });
      token = (authRes as { token?: string })?.token ?? '';
    } catch (err: unknown) {
      const errorMsg =
        err instanceof Error ? err.message : 'Registration failed';
      this.logger.error(
        `Better Auth signUpEmail failed for ${email}: ${errorMsg}`,
      );
      throw new BadRequestException(errorMsg);
    }

    await this.otpRepository.deleteOtpsByEmailAndPurpose(email, 'register');

    // Fetch user entity from unified 'users' collection
    const userEntity = await this.userRepository.findByEmail(email);
    if (!userEntity) {
      throw new BadRequestException('User registration failed');
    }

    // If token wasn't returned by Better Auth, mint a secure session
    if (!token) {
      token = await this.createBetterAuthSession(userEntity._id);
    }

    // Ensure custom user profile fields are set
    const userColor = userEntity.color || generateAccessibleColor();
    const updatedUser =
      (await this.userRepository.updateById(userEntity._id, {
        provider: 'credentials',
        color: userColor,
        status: userEntity.status || 'Hey there! Welcome to my blog profile.',
        emailVerified: true,
        isOnline: true,
        role: userEntity.role || 'user',
      })) ?? userEntity;

    // Track online presence in Redis
    await this.redisPresenceService.setUserOnline(userEntity._id);

    return {
      user: this.toUserResponseDto(updatedUser),
      token,
      message: 'Registration successful',
    };
  }

  /**
   * 5. Login via Better Auth Engine
   */
  async login(dto: LoginRequestDto): Promise<AuthResponseDto> {
    const email = dto.email.toLowerCase().trim();

    let token: string;
    try {
      const authRes = await auth.api.signInEmail({
        body: {
          email,
          password: dto.password,
        },
      });
      token = (authRes as { token?: string })?.token ?? '';
    } catch (err: unknown) {
      const errorMsg =
        err instanceof Error ? err.message : 'Invalid email or password';
      this.logger.warn(
        `Better Auth signInEmail failed for ${email}: ${errorMsg}`,
      );
      throw new UnauthorizedException('Invalid email or password');
    }

    const userEntity = await this.userRepository.findByEmail(email);
    if (!userEntity) {
      throw new UnauthorizedException('User account not found');
    }

    if (!token) {
      token = await this.createBetterAuthSession(userEntity._id);
    }

    // Ensure credentials provider and accessible color are present
    const userColor = userEntity.color || generateAccessibleColor();
    const updatedUser =
      (await this.userRepository.updateById(userEntity._id, {
        provider: userEntity.provider || 'credentials',
        color: userColor,
        isOnline: true,
        role: userEntity.role || 'user',
      })) ?? userEntity;

    // Track online presence in Redis
    await this.redisPresenceService.setUserOnline(userEntity._id);

    return {
      user: this.toUserResponseDto(updatedUser),
      token,
      message: 'Login successful',
    };
  }

  /**
   * 6. Logout / Revoke Session
   */
  async logout(
    userId?: string,
    headers?: Headers,
  ): Promise<{ result: MessageResponseDto; setCookies: string[] }> {
    const setCookies: string[] = [];
    try {
      if (headers) {
        const res = await auth.api.signOut({ headers, asResponse: true });
        if (res && typeof res.headers.getSetCookie === 'function') {
          setCookies.push(...res.headers.getSetCookie());
        }
      }
    } catch (err: unknown) {
      this.logger.warn(
        `Better Auth signOut error: ${err instanceof Error ? err.message : 'unknown'}`,
      );
    }

    if (userId) {
      await this.redisPresenceService.setUserOffline(userId);
    }

    return {
      result: {
        message: 'Logged out successfully',
        success: true,
      },
      setCookies,
    };
  }

  /**
   * 7. Google Sign-In with Official Validation & Account Linking
   */
  async googleLogin(dto: GoogleLoginRequestDto): Promise<AuthResponseDto> {
    // 1. Cryptographically verify Google ID token with Google's official keys
    const verified = await this.googleAuthService.verifyIdToken(dto.idToken);
    const email = verified.email;

    this.logger.log(`Google authentication verified for: ${email}`);

    // 2. Check if a user with this email already exists
    let userEntity = await this.userRepository.findByEmail(email);

    if (userEntity) {
      // SCENARIO: Existing user
      if (!userEntity.emailVerified) {
        this.logger.warn(
          `Upgrading unverified account ${email} to verified via Google Sign-In. Purging unverified credentials.`,
        );
        await this.authSessionRepository.deleteAccountsByProvider(
          userEntity._id.toString(),
          'credential',
        );
      }

      const linked = await this.authSessionRepository.ensureGoogleAccountLinked(
        userEntity._id.toString(),
        verified.sub,
      );
      if (linked) {
        this.logger.log(`Linked Google account for user: ${email}`);
      }

      const updatedProvider =
        userEntity.provider === 'credentials' ? 'both' : userEntity.provider;

      userEntity =
        (await this.userRepository.updateById(userEntity._id, {
          provider: updatedProvider,
          emailVerified: true,
          isOnline: true,
          avatar: userEntity.avatar || verified.picture || '',
          role: userEntity.role || 'user',
        })) ?? userEntity;
    } else {
      // SCENARIO: New user registration via Google (handle concurrent first-time login E11000 cleanly)
      try {
        userEntity = await this.userRepository.create({
          name: verified.name,
          email,
          avatar: verified.picture || '',
          provider: 'google',
          providerId: verified.sub,
          emailVerified: true,
          color: generateAccessibleColor(),
          isOnline: true,
          role: 'user',
        });
      } catch (err: unknown) {
        const isDuplicate =
          err instanceof Error &&
          (err.message.includes('E11000') || err.message.includes('duplicate'));
        if (!isDuplicate) throw err;
        const racedUser = await this.userRepository.findByEmail(email);
        if (!racedUser) throw err;
        userEntity = racedUser;
      }

      await this.authSessionRepository.ensureGoogleAccountLinked(
        userEntity._id.toString(),
        verified.sub,
      );
    }

    // 3. Mint a valid Better Auth session token
    const token = await this.createBetterAuthSession(userEntity._id);

    // Track online presence in Redis
    await this.redisPresenceService.setUserOnline(userEntity._id);

    return {
      user: this.toUserResponseDto(userEntity),
      token,
      message: 'Google login successful',
    };
  }

  /**
   * 8. Forgot Password & Credential Management
   */
  async forgotPassword(
    dto: ForgotPasswordRequestDto,
  ): Promise<MessageResponseDto> {
    const email = dto.email.toLowerCase().trim();

    const userEntity = await this.userRepository.findByEmail(email);
    const consumed = userEntity
      ? await this.otpRepository.consumeVerifiedOtp(
          email,
          'forgot_password',
          dto.otp,
        )
      : false;

    if (!userEntity || !consumed) {
      throw new BadRequestException(
        'Invalid or expired password reset verification code',
      );
    }

    const hashedPassword = await hashPassword(dto.newPassword);
    const createdNewCredential =
      await this.authSessionRepository.upsertCredentialPassword(
        userEntity._id.toString(),
        hashedPassword,
      );

    if (createdNewCredential && userEntity.provider === 'google') {
      await this.userRepository.updateById(userEntity._id, {
        provider: 'both',
      });
    }

    // Security: Revoke all existing sessions on password reset
    await this.authSessionRepository.revokeAllUserSessions(
      userEntity._id.toString(),
    );
    this.logger.log(
      `Revoked all active sessions for ${email} following password reset`,
    );

    await this.otpRepository.deleteOtpsByEmailAndPurpose(
      email,
      'forgot_password',
    );

    return {
      message:
        'Password reset successfully. You can now login with your new password.',
      success: true,
    };
  }

  /**
   * 9. Send Phone OTP
   */
  async sendPhoneOtp(
    dto: SendPhoneOtpRequestDto,
  ): Promise<SendPhoneOtpResponseDto> {
    const normalizedPhone = this.smsService.normalizePhoneNumber(dto.phone);

    // Enforce 60-second cooldown
    const cooldown = await this.otpRepository.checkCooldown(
      normalizedPhone,
      'verify_phone',
      60,
    );
    if (cooldown.inCooldown) {
      throw new BadRequestException(
        `Please wait ${cooldown.remainingSeconds} seconds before requesting a new phone OTP.`,
      );
    }

    const otpCode = crypto.randomInt(100000, 1000000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    await this.otpRepository.createOtp({
      target: normalizedPhone,
      targetType: 'phone',
      otp: otpCode,
      purpose: 'verify_phone',
      expiresAt,
    });

    if (process.env['NODE_ENV'] !== 'production') {
      this.logger.log(
        `[DEV OTP LOG] Generated Phone OTP for ${normalizedPhone}: ${otpCode}`,
      );
    }

    await this.smsService.sendPhoneOtp(normalizedPhone, otpCode);

    return {
      message: 'OTP sent successfully to your phone number',
      expiresInSeconds: 600,
      phone: normalizedPhone,
    };
  }

  /**
   * 10. Verify Phone OTP
   */
  async verifyPhoneOtp(
    dto: VerifyPhoneOtpRequestDto,
    currentUser: UserEntity,
  ): Promise<VerifyPhoneOtpResponseDto> {
    const normalizedPhone = this.smsService.normalizePhoneNumber(dto.phone);

    const result = await this.otpRepository.verifyOtpCode({
      target: normalizedPhone,
      otp: dto.otp,
      purpose: 'verify_phone',
    });

    if (!result.valid) {
      if (result.reason === 'TOO_MANY_ATTEMPTS') {
        throw new BadRequestException(
          'Too many invalid verification attempts. This code has been invalidated for security. Please request a new code.',
        );
      }
      if (result.reason === 'EXPIRED') {
        throw new BadRequestException(
          'Phone OTP code has expired. Please request a new code.',
        );
      }
      if (result.reason === 'NOT_FOUND') {
        throw new BadRequestException(
          'No active phone OTP found. Please request a new code.',
        );
      }
      const attemptsMsg =
        result.remainingAttempts !== undefined
          ? ` (${result.remainingAttempts} attempts remaining)`
          : '';
      throw new BadRequestException(`Invalid OTP code${attemptsMsg}.`);
    }

    // Check if phone number is already verified by another user
    const existingWithPhone =
      await this.userRepository.findByPhone(normalizedPhone);
    if (
      existingWithPhone &&
      existingWithPhone._id !== currentUser._id &&
      existingWithPhone.phoneVerified
    ) {
      throw new BadRequestException(
        'This phone number is already verified on another account.',
      );
    }

    // Update user record with verified phone number
    await this.userRepository.updatePhone(
      currentUser._id,
      normalizedPhone,
      true,
    );

    // Atomically consume OTP
    if (result.record?._id) {
      await this.otpRepository.consumeOtp(result.record._id);
    }

    return {
      verified: true,
      message: 'Phone number verified successfully',
      phone: normalizedPhone,
    };
  }

  /**
   * 11. Get Authenticated User Details
   */
  getMe(user: UserEntity): UserResponseDto {
    return this.toUserResponseDto(user);
  }

  /**
   * 12. Check if initial Master Admin bootstrap is permitted (only when 0 users exist)
   */
  async getBootstrapStatus(): Promise<BootstrapAdminStatusResponse> {
    const totalUsers = await this.userRepository.countAll();
    return { canBootstrap: totalUsers === 0 };
  }

  /**
   * 13. Create the initial Master Admin when zero users exist in the database.
   * Guarded by both a distributed Redis lock + in-process mutex and a strict countAll() === 0 check.
   */
  async bootstrapMasterAdmin(
    dto: BootstrapAdminRequest,
  ): Promise<AuthResponseDto> {
    if (this.bootstrapInProgress) {
      throw new ConflictException(
        'Initial master admin setup is already in progress.',
      );
    }

    const lockToken = crypto.randomUUID();
    let acquiredRedisLock = false;
    if (this.redis.status === 'ready') {
      const lockResult = await this.redis.set(
        BOOTSTRAP_LOCK_KEY,
        lockToken,
        'EX',
        15,
        'NX',
      );
      if (lockResult !== 'OK') {
        throw new ConflictException(
          'Initial master admin setup is already in progress.',
        );
      }
      acquiredRedisLock = true;
    }

    this.bootstrapInProgress = true;
    try {
      const totalUsers = await this.userRepository.countAll();
      if (totalUsers > 0) {
        throw new ForbiddenException(
          'Initial setup is already complete. Master admin creation is only allowed when zero users exist.',
        );
      }

      const email = dto.email.toLowerCase().trim();
      const name = dto.name.trim();

      let token = '';
      try {
        const authRes = await auth.api.signUpEmail({
          body: {
            email,
            password: dto.password,
            name,
          },
        });
        token = (authRes as { token?: string })?.token ?? '';
      } catch (err: unknown) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Failed to initialize master admin account';
        this.logger.error(`Master admin signUpEmail failed: ${msg}`);
        throw new BadRequestException(msg);
      }

      const userEntity = await this.userRepository.findByEmail(email);
      if (!userEntity) {
        throw new BadRequestException('Master admin creation failed');
      }

      const updatedAdmin = await this.userRepository.updateById(userEntity._id, {
        role: 'admin',
        provider: 'credentials',
        emailVerified: true,
        isOnline: true,
        color: userEntity.color || generateAccessibleColor(),
        status: 'Platform Administrator',
      });

      if (!updatedAdmin || updatedAdmin.role !== 'admin') {
        // Roll back partial user so bootstrap isn't permanently locked out without an admin
        await this.authSessionRepository.revokeAllUserSessions(userEntity._id);
        await this.authSessionRepository.deleteAccountsByProvider(
          userEntity._id,
          'credential',
        );
        await this.userRepository.deleteById(userEntity._id);
        throw new BadRequestException('Failed to assign master admin role');
      }

      if (!token) {
        token = await this.createBetterAuthSession(updatedAdmin._id);
      }

      await this.redisPresenceService.setUserOnline(updatedAdmin._id);
      this.logger.log(`Initial master admin provisioned: ${email}`);

      return {
        user: this.toUserResponseDto(updatedAdmin),
        token,
        message: 'Master admin account created successfully',
      };
    } finally {
      this.bootstrapInProgress = false;
      if (acquiredRedisLock && this.redis.status === 'ready') {
        const currentToken = await this.redis
          .get(BOOTSTRAP_LOCK_KEY)
          .catch(() => null);
        if (currentToken === lockToken) {
          await this.redis.del(BOOTSTRAP_LOCK_KEY).catch(() => undefined);
        }
      }
    }
  }
}
