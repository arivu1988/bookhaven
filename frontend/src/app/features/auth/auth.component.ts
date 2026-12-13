import { Component, inject, signal, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';

type AuthMode = 'phone_otp' | 'email_pass' | 'reset_pass';
type AuthStage = 'input' | 'verify';

interface CountryCode {
  country: string;
  code: string;
  flag: string;
}

const COUNTRY_CODES: CountryCode[] = [
  { country: 'India', code: '+91', flag: '🇮🇳' },
  { country: 'Singapore', code: '+65', flag: '🇸🇬' },
  { country: 'Malaysia', code: '+60', flag: '🇲🇾' },
  { country: 'United States', code: '+1', flag: '🇺🇸' },
  { country: 'United Kingdom', code: '+44', flag: '🇬🇧' },
  { country: 'United Arab Emirates', code: '+971', flag: '🇦🇪' },
  { country: 'Sri Lanka', code: '+94', flag: '🇱🇰' },
  { country: 'Canada', code: '+1', flag: '🇨🇦' },
  { country: 'Australia', code: '+61', flag: '🇦🇺' }
];

@Component({
  selector: 'app-auth',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
<main class="auth-page">
  <div class="auth-wrapper">

    <!-- Modern Luxury Auth Card -->
    <div class="auth-card modern-card">

      <div class="auth-card-head">
        <a routerLink="/" class="brand-link">
          <div class="brand-emblem">ப</div>
          <span class="brand-name">Raga Books</span>
        </a>
        <div class="eyebrow" style="margin-top: 14px;">READERS GUILD & SANCTUARY</div>
      </div>

      <!-- TABS -->
      @if (stage === 'input') {
        <div class="auth-tabs">
          <button [class.active]="mode === 'phone_otp'" (click)="mode = 'phone_otp'">
            Phone OTP
          </button>
          <button [class.active]="mode === 'email_pass'" (click)="mode = 'email_pass'">
            Email Password
          </button>
          <button [class.active]="mode === 'reset_pass'" (click)="mode = 'reset_pass'">
            Reset Key
          </button>
        </div>
      }

      <!-- MODE 1: PHONE OTP -->
      @if (mode === 'phone_otp') {
        @if (stage === 'input') {
          <div class="form-title-wrap">
            <h2>Sign in with phone</h2>
            <p class="muted">Instant verification via SMS or WhatsApp OTP code.</p>
          </div>

          <form (ngSubmit)="sendOtp()">
            <label class="field-label">Mobile Number *</label>
            <div class="phone-input-group">
              <select [(ngModel)]="selectedCountryCode" name="countryCode" class="country-select">
                @for (c of countries; track c.code + c.country) {
                  <option [value]="c.code">{{ c.flag }} {{ c.code }}</option>
                }
              </select>
              <input class="form-control phone-field" type="tel" [(ngModel)]="phoneNumber" name="phoneNumber" required placeholder="Your 10-digit mobile number" maxlength="12" />
            </div>

            <div class="field-error" *ngIf="phoneError">{{ phoneError }}</div>

            <button type="submit" class="btn btn-auth" [disabled]="loading">
              {{ loading ? 'SENDING OTP...' : 'GET OTP VERIFICATION CODE →' }}
            </button>
          </form>

          <div class="social-divider"><span>OR CONTINUE WITH</span></div>

          <button class="google-btn" (click)="signInWithGoogle()">
            <span class="g-icon">G</span> Continue with Google
          </button>
        } @else {
          <!-- OTP VERIFY STAGE -->
          <div class="form-title-wrap">
            <h2>Enter 6-digit code</h2>
            <p class="muted">Sent to <b>{{ selectedCountryCode }} {{ phoneNumber }}</b>.</p>
          </div>

          <form (ngSubmit)="verifyOtp()">
            <label class="field-label">One-Time Password (OTP) *</label>
            <input class="form-control otp-input" [(ngModel)]="otpCode" name="otpCode" maxlength="6" placeholder="• • • • • •" />

            <div class="field-error" *ngIf="otpError">{{ otpError }}</div>

            <button type="submit" class="btn btn-auth" [disabled]="loading || otpCode.length !== 6">
              {{ loading ? 'VERIFYING...' : 'VERIFY & SIGN IN ↗' }}
            </button>

            <div class="otp-timer-row">
              <span *ngIf="timerCount > 0" class="timer-text">Resend in <b>{{ timerCount }}s</b></span>
              <button *ngIf="timerCount === 0" type="button" class="resend-btn" (click)="sendOtp()">Resend OTP Code</button>
              <button type="button" class="change-number-btn" (click)="stage = 'input'">Change Phone Number</button>
            </div>
          </form>
        }
      }

      <!-- MODE 2: EMAIL PASSWORD -->
      @if (mode === 'email_pass') {
        <div class="form-title-wrap">
          <h2>{{ isRegistering ? 'Create your account' : 'Sign in with email' }}</h2>
          <p class="muted">{{ isRegistering ? 'Join Raga Books Readers Guild & discover timeless literature.' : 'Access your account, order archives, and reading lists.' }}</p>
        </div>

        <form (ngSubmit)="submitEmail()">
          <div *ngIf="isRegistering" style="margin-bottom: 14px;">
            <label class="field-label">Full Name *</label>
            <input class="form-control" type="text" [(ngModel)]="fullName" name="fullName" required placeholder="Srinivasan" />
          </div>

          <label class="field-label">Email Address *</label>
          <input class="form-control" type="email" [(ngModel)]="email" name="email" required placeholder="you@example.com" />

          <label class="field-label" style="margin-top: 14px;">Password * {{ isRegistering ? '(min 12 characters)' : '' }}</label>
          <input class="form-control" type="password" [(ngModel)]="password" name="password" required placeholder="••••••••••••" />

          <div class="forgot-row" style="display: flex; justify-content: space-between; align-items: center; margin-top: 10px;">
            <button type="button" class="text-link" (click)="isRegistering = !isRegistering">
              {{ isRegistering ? 'Already have an account? Sign in' : 'New reader? Create account' }}
            </button>
            <button *ngIf="!isRegistering" type="button" class="text-link" (click)="mode = 'reset_pass'">Forgot password?</button>
          </div>

          <button type="submit" class="btn btn-auth" [disabled]="loading">
            {{ loading ? 'PLEASE WAIT...' : (isRegistering ? 'CREATE ACCOUNT & SIGN IN ↗' : 'SIGN IN TO ACCOUNT ↗') }}
          </button>
        </form>
      }

      <!-- MODE 3: RESET PASSWORD -->
      @if (mode === 'reset_pass') {
        <div class="form-title-wrap">
          <h2>Reset password</h2>
          <p class="muted">Enter your email or phone to receive a recovery passkey.</p>
        </div>

        <form (ngSubmit)="submitReset()">
          <label class="field-label">Email Address or Phone *</label>
          <input class="form-control" [(ngModel)]="resetTarget" name="resetTarget" required placeholder="you@example.com / 9876543210" />

          <button type="submit" class="btn btn-auth" [disabled]="loading">
            {{ loading ? 'SENDING RESET LINK...' : 'SEND RECOVERY LINK ↗' }}
          </button>

          <div style="text-align: center; margin-top: 18px;">
            <button type="button" class="text-link" (click)="mode = 'phone_otp'">← Back to Sign In</button>
          </div>
        </form>
      }

      <div class="auth-card-foot">
        <small>By continuing, you agree to Raga Books’s <a routerLink="/terms">Terms</a> and <a routerLink="/privacy">Privacy Policy</a>.</small>
      </div>

    </div>

  </div>
</main>
`,
  styles: [`
    .auth-page { min-height: 85vh; display: grid; place-items: center; padding: 48px 16px; background: var(--ivory); }
    .auth-wrapper { width: 100%; display: grid; place-items: center; }

    .auth-card {
      width: min(100%, 440px);
      background: #ffffff;
      border: 1px solid var(--line);
      border-radius: var(--radius-md);
      padding: 38px 34px;
      box-shadow: var(--shadow-lg);
    }
    .auth-card-head { text-align: center; margin-bottom: 26px; }
    .brand-link { display: inline-flex; align-items: center; gap: 10px; text-decoration: none; color: var(--forest); }
    .brand-emblem {
      width: 36px;
      height: 36px;
      border-radius: 8px;
      background: var(--forest);
      color: var(--gold-light);
      display: flex;
      align-items: center;
      justify-content: center;
      font: 700 20px 'Noto Sans Tamil', serif;
    }
    .brand-name { font: 700 24px 'Playfair Display', serif; }

    .auth-tabs {
      display: flex;
      background: #fbf7ee;
      border: 1px solid var(--line);
      border-radius: var(--radius-pill);
      padding: 4px;
      margin-bottom: 26px;
      box-shadow: inset 0 1px 3px rgba(0, 0, 0, 0.04);
    }
    .auth-tabs button {
      flex: 1;
      border: none;
      outline: none;
      background: transparent;
      padding: 10px 0;
      font-size: 12px;
      font-weight: 700;
      color: var(--muted);
      cursor: pointer;
      border-radius: var(--radius-pill);
      transition: all .2s cubic-bezier(0.16, 1, 0.3, 1);
    }
    .auth-tabs button:hover:not(.active) {
      color: var(--forest);
    }
    .auth-tabs button.active {
      background: var(--forest);
      color: #ffffff;
      box-shadow: 0 3px 10px rgba(23, 51, 41, 0.22);
    }

    .form-title-wrap { margin-bottom: 22px; }
    .form-title-wrap h2 { font: 700 22px 'Playfair Display', serif; color: var(--forest); margin: 0 0 6px; }
    .form-title-wrap p { font-size: 12.5px; color: var(--muted); margin: 0; line-height: 1.5; }

    .field-label { font-size: 11.5px; font-weight: 700; color: var(--ink-secondary); display: block; margin-bottom: 6px; }

    .phone-input-group {
      display: flex;
      border: 1.5px solid var(--line);
      border-radius: var(--radius-sm);
      overflow: hidden;
      background: #fff;
    }
    .phone-input-group:focus-within {
      border-color: var(--forest);
      box-shadow: 0 0 0 3px rgba(23, 51, 41, 0.08);
    }
    .country-select {
      background: #fbf7ee;
      border: none;
      border-right: 1px solid var(--line);
      padding: 0 10px;
      font-size: 12px;
      font-weight: 600;
      color: var(--forest);
      outline: none;
      width: 100px;
    }
    .phone-field {
      border: none;
      flex: 1;
      border-radius: 0;
      padding: 12px 14px;
      font-size: 14px;
      outline: none;
    }

    .otp-input { text-align: center; font-size: 24px; letter-spacing: 0.35em; font-weight: 800; padding: 14px; color: var(--forest); }
    .field-error { color: #dc2626; font-size: 11px; font-weight: 600; margin-top: 6px; }

    .btn-auth {
      width: 100%;
      margin-top: 22px;
      background: linear-gradient(135deg, var(--forest) 0%, #10241d 100%);
      border: 1px solid var(--gold);
      padding: 14px 20px;
      color: #ffffff;
      font-size: 12px;
      font-weight: 800;
      letter-spacing: .08em;
      text-transform: uppercase;
      border-radius: var(--radius-sm);
      cursor: pointer;
      box-shadow: 0 4px 14px rgba(23, 51, 41, 0.18);
      transition: all .25s ease;
    }
    .btn-auth:hover:not(:disabled) {
      background: linear-gradient(135deg, var(--forest-2) 0%, var(--forest) 100%);
      transform: translateY(-2px);
      box-shadow: 0 6px 20px rgba(23, 51, 41, 0.28);
      color: var(--gold-light);
    }
    .btn-auth:disabled {
      opacity: 0.55;
      cursor: not-allowed;
      transform: none;
      box-shadow: none;
    }

    .text-link {
      background: none;
      border: none;
      outline: none;
      box-shadow: none;
      padding: 6px 10px;
      font-family: inherit;
      font-size: 13px;
      font-weight: 600;
      color: var(--forest);
      cursor: pointer;
      text-decoration: underline;
      text-underline-offset: 3px;
      text-decoration-color: var(--gold);
      border-radius: 4px;
      transition: all .2s ease;
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }
    .text-link:hover {
      color: var(--terra);
      text-decoration-color: var(--terra);
      background: rgba(198, 155, 98, 0.1);
    }

    .social-divider { text-align: center; margin: 24px 0 18px; position: relative; }
    .social-divider::before { content: ''; position: absolute; top: 50%; left: 0; right: 0; height: 1px; background: var(--line); }
    .social-divider span { position: relative; background: #fff; padding: 0 12px; font-size: 9.5px; font-weight: 800; letter-spacing: .12em; color: var(--muted); }

    .google-btn {
      width: 100%;
      border: 1.5px solid var(--line);
      background: #fff;
      padding: 12px 16px;
      border-radius: var(--radius-sm);
      font-size: 13px;
      font-weight: 600;
      color: var(--forest);
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      cursor: pointer;
      transition: all .2s;
    }
    .google-btn:hover { background: #faf8f5; border-color: #cbbfaf; }
    .g-icon { font-weight: 800; color: #ea4335; font-size: 15px; }

    .otp-timer-row { display: flex; justify-content: space-between; align-items: center; margin-top: 18px; font-size: 11.5px; }
    .timer-text { color: var(--muted); }
    .timer-text b { color: var(--forest); }
    .resend-btn { border: none; background: transparent; color: var(--terra); font-weight: 700; cursor: pointer; padding: 0; }
    .change-number-btn { border: none; background: transparent; color: var(--muted); text-decoration: underline; cursor: pointer; }

    .forgot-row { text-align: right; margin-top: 10px; }

    .auth-card-foot { text-align: center; margin-top: 28px; border-top: 1px solid var(--line); padding-top: 16px; font-size: 11.5px; color: var(--muted); line-height: 1.5; }
    .auth-card-foot a { color: var(--forest); font-weight: 600; }
  `]
})
export class AuthComponent implements OnInit, OnDestroy {
  private auth = inject(AuthService);
  private toast = inject(ToastService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  countries = COUNTRY_CODES;
  selectedCountryCode = '+91';

  mode: AuthMode = 'email_pass';
  stage: AuthStage = 'input';

  phoneNumber = '';
  phoneError = '';

  otpCode = '';
  otpError = '';

  fullName = '';
  email = '';
  password = '';
  isRegistering = false;
  resetTarget = '';

  loading = false;
  timerCount = 30;
  private timerRef: any;
  private returnUrl = '/account';

  ngOnInit() {
    this.route.queryParams.subscribe(params => {
      if (params['returnUrl']) this.returnUrl = params['returnUrl'];
    });
  }

  ngOnDestroy() {
    if (this.timerRef) clearInterval(this.timerRef);
  }

  sendOtp() {
    this.toast.show('Phone OTP login is not enabled yet. Please sign in with Email & Password.', 'info');
    this.mode = 'email_pass';
  }

  startTimer() {
    this.timerCount = 30;
    if (this.timerRef) clearInterval(this.timerRef);
    this.timerRef = setInterval(() => {
      if (this.timerCount > 0) {
        this.timerCount--;
      } else {
        clearInterval(this.timerRef);
      }
    }, 1000);
  }

  verifyOtp() {
    this.toast.show('Phone OTP verification is not enabled yet. Please use Email & Password.', 'error');
    this.mode = 'email_pass';
  }

  submitEmail() {
    if (!this.email || !this.password) {
      this.toast.show('Please fill in email and password.', 'error');
      return;
    }

    if (this.isRegistering) {
      if (!this.fullName.trim()) {
        this.toast.show('Please enter your full name.', 'error');
        return;
      }
      if (this.password.length < 12) {
        this.toast.show('Password must be at least 12 characters.', 'error');
        return;
      }

      this.loading = true;
      const toastId = this.toast.loading('Creating your Raga Books account...');
      this.auth.register(this.fullName, this.email, this.password).subscribe({
        next: (res) => {
          this.loading = false;
          this.toast.resolve(
            toastId,
            this.toast.extractSuccessMessage(res, `Welcome to Raga Books, ${res.user.fullName}!`),
            'success'
          );
          this.router.navigateByUrl(this.returnUrl);
        },
        error: (err) => {
          this.loading = false;
          this.toast.resolve(
            toastId,
            this.toast.extractErrorMessage(err, 'Registration failed. An account with this email may already exist.'),
            'error'
          );
        }
      });
    } else {
      this.loading = true;
      const toastId = this.toast.loading('Signing in to your account...');
      this.auth.login(this.email, this.password).subscribe({
        next: (res) => {
          this.loading = false;
          this.toast.resolve(
            toastId,
            this.toast.extractSuccessMessage(res, `Welcome back, ${res.user.fullName}!`),
            'success'
          );
          this.router.navigateByUrl(this.returnUrl);
        },
        error: (err) => {
          this.loading = false;
          this.toast.resolve(
            toastId,
            this.toast.extractErrorMessage(err, 'Login failed. Invalid email or password.'),
            'error'
          );
        }
      });
    }
  }

  submitReset() {
    this.toast.show('Password reset via email is not configured yet. Please contact support or sign in.', 'info');
    this.mode = 'email_pass';
  }

  signInWithGoogle() {
    this.toast.show('Google sign-in is not enabled yet. Please use Email & Password.', 'info');
    this.mode = 'email_pass';
  }
}
