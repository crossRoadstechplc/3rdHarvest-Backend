import { describe, expect, it, vi } from 'vitest';
import { createAuthService } from './auth.service.js';
import { createInMemoryOtpRepository } from './auth.repository.js';

describe('auth service', () => {
  it('OTP generation/verification happy path', async () => {
    const otpRepository = createInMemoryOtpRepository();
    const verifyLeadEmail = vi.fn();

    const service = createAuthService({
      otpRepository,
      mailer: { async sendOTP() {} },
      leadsService: { verifyLeadEmail },
      signSiteToken: () => 'jwt-token',
      generateOTP: () => '123456',
      now: () => 1000
    });

    await service.requestCode('user@example.com');
    const result = service.verifyCode('user@example.com', '123456');

    expect(result).toEqual({ token: 'jwt-token', expiresAt: 7201000 });
    expect(verifyLeadEmail).toHaveBeenCalledWith('user@example.com');
  });

  it('invalid code rejected and attempts increment', async () => {
    const otpRepository = createInMemoryOtpRepository();

    const service = createAuthService({
      otpRepository,
      mailer: { async sendOTP() {} },
      leadsService: { verifyLeadEmail() {} },
      signSiteToken: () => 'jwt-token',
      generateOTP: () => '123456',
      now: () => 1000
    });

    await service.requestCode('user@example.com');

    expect(() => service.verifyCode('user@example.com', '000000')).toThrow('Invalid code');

    const record = otpRepository.findByEmail('user@example.com');
    expect(record.attempts).toBe(1);
  });

  it('expired code rejected', async () => {
    const otpRepository = createInMemoryOtpRepository();
    let now = 1000;

    const service = createAuthService({
      otpRepository,
      mailer: { async sendOTP() {} },
      leadsService: { verifyLeadEmail() {} },
      signSiteToken: () => 'jwt-token',
      generateOTP: () => '123456',
      now: () => now
    });

    await service.requestCode('user@example.com');
    now = 1000 + 10 * 60 * 1000 + 1;

    expect(() => service.verifyCode('user@example.com', '123456')).toThrow('OTP expired');
  });

  it('successful verification persists verified email via leads service', async () => {
    const otpRepository = createInMemoryOtpRepository();
    const verifyLeadEmail = vi.fn();

    const service = createAuthService({
      otpRepository,
      mailer: { async sendOTP() {} },
      leadsService: { verifyLeadEmail },
      signSiteToken: () => 'jwt-token',
      generateOTP: () => '123456',
      now: () => 1000
    });

    await service.requestCode('person@example.com');
    service.verifyCode('person@example.com', '123456');

    expect(verifyLeadEmail).toHaveBeenCalledWith('person@example.com');
  });
});
