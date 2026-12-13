import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LoadingService } from '../../../core/services/loading.service';

@Component({
  selector: 'app-book-loader',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (loadingService.isLoading()) {
      <div class="book-loader-backdrop" role="status" aria-live="polite" aria-busy="true" aria-label="Loading content">
        <div class="book-loader-card">
          <div class="book-stage" aria-hidden="true">
            <div class="book-ambient-glow"></div>

            <div class="book-3d">
              <!-- Outer Hardcovers -->
              <div class="book-cover cover-left">
                <div class="cover-gold-trim"></div>
              </div>
              <div class="book-cover cover-right">
                <div class="cover-gold-trim"></div>
              </div>

              <!-- Resting Base Pages -->
              <div class="book-base-page base-left">
                <div class="page-lines">
                  <span></span><span></span><span></span><span></span><span></span>
                </div>
              </div>
              <div class="book-base-page base-right">
                <div class="page-lines">
                  <span></span><span></span><span></span><span></span><span></span>
                </div>
              </div>

              <!-- Animated Opening & Turning Pages -->
              <div class="flip-page page-1">
                <div class="page-lines">
                  <span></span><span></span><span></span><span></span>
                </div>
              </div>
              <div class="flip-page page-2">
                <div class="page-lines">
                  <span></span><span></span><span></span><span></span>
                </div>
              </div>
              <div class="flip-page page-3">
                <div class="page-lines">
                  <span></span><span></span><span></span><span></span>
                </div>
              </div>
              <div class="flip-page page-4">
                <div class="page-lines">
                  <span></span><span></span><span></span><span></span>
                </div>
              </div>

              <!-- Center Binding Spine -->
              <div class="book-center-spine">
                <span class="spine-glyph">ப</span>
              </div>
            </div>
          </div>

          <div class="loader-copy">
            <span class="loader-eyebrow">RAGA BOOKS</span>
            <p class="loader-title">Turning the pages...</p>
            <div class="loader-gold-bar">
              <div class="loader-gold-shimmer"></div>
            </div>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    .book-loader-backdrop {
      position: fixed;
      inset: 0;
      z-index: 10001;
      display: grid;
      place-items: center;
      background: rgba(14, 32, 25, 0.38);
      backdrop-filter: blur(5px);
      -webkit-backdrop-filter: blur(5px);
      animation: backdropFadeIn 0.2s ease-out forwards;
    }

    @keyframes backdropFadeIn {
      from { opacity: 0; }
      to { opacity: 1; }
    }

    .book-loader-card {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 18px;
      padding: 28px 36px 24px;
      border-radius: 18px;
      background: linear-gradient(165deg, rgba(252, 249, 244, 0.98) 0%, rgba(245, 238, 227, 0.96) 100%);
      border: 1px solid rgba(201, 152, 82, 0.55);
      box-shadow:
        0 24px 54px rgba(14, 32, 25, 0.28),
        0 6px 18px rgba(23, 51, 41, 0.14),
        inset 0 1px 0 rgba(255, 255, 255, 0.85);
      animation: cardEntrance 0.26s cubic-bezier(0.16, 1, 0.3, 1) forwards;
    }

    @keyframes cardEntrance {
      from {
        opacity: 0;
        transform: translateY(10px) scale(0.95);
      }
      to {
        opacity: 1;
        transform: translateY(0) scale(1);
      }
    }

    .book-stage {
      position: relative;
      width: 148px;
      height: 98px;
      display: grid;
      place-items: center;
      perspective: 950px;
    }

    .book-ambient-glow {
      position: absolute;
      width: 132px;
      height: 44px;
      bottom: 4px;
      border-radius: 50%;
      background: radial-gradient(circle, rgba(201, 152, 82, 0.42) 0%, rgba(23, 51, 41, 0.16) 55%, transparent 75%);
      filter: blur(8px);
      animation: glowPulse 1.9s ease-in-out infinite;
    }

    @keyframes glowPulse {
      0%, 100% { transform: scale(0.92); opacity: 0.7; }
      50% { transform: scale(1.06); opacity: 1; }
    }

    .book-3d {
      position: relative;
      width: 128px;
      height: 82px;
      transform-style: preserve-3d;
      transform: rotateX(20deg);
      animation: bookOpenBreath 2.4s ease-in-out infinite;
    }

    @keyframes bookOpenBreath {
      0%, 100% { transform: rotateX(22deg) translateY(0); }
      50% { transform: rotateX(18deg) translateY(-3px); }
    }

    /* Hardcovers */
    .book-cover {
      position: absolute;
      top: 0;
      width: 64px;
      height: 82px;
      background: linear-gradient(145deg, #1e4335 0%, #173329 55%, #0e2019 100%);
      border: 1.5px solid #c99852;
      box-shadow: 0 8px 18px rgba(14, 32, 25, 0.28);
      transform-style: preserve-3d;
    }

    .cover-left {
      left: 0;
      border-radius: 6px 2px 2px 6px;
      transform-origin: right center;
      animation: openLeftCover 2.4s cubic-bezier(0.22, 1, 0.36, 1) infinite;
    }

    .cover-right {
      right: 0;
      border-radius: 2px 6px 6px 2px;
      transform-origin: left center;
      animation: openRightCover 2.4s cubic-bezier(0.22, 1, 0.36, 1) infinite;
    }

    @keyframes openLeftCover {
      0% { transform: rotateY(32deg); }
      35%, 80% { transform: rotateY(10deg); }
      100% { transform: rotateY(32deg); }
    }

    @keyframes openRightCover {
      0% { transform: rotateY(-32deg); }
      35%, 80% { transform: rotateY(-10deg); }
      100% { transform: rotateY(-32deg); }
    }

    .cover-gold-trim {
      position: absolute;
      inset: 4px;
      border: 1px dashed rgba(232, 196, 138, 0.55);
      border-radius: 3px;
    }

    /* Base Resting Pages */
    .book-base-page {
      position: absolute;
      top: 4px;
      width: 58px;
      height: 74px;
      background: linear-gradient(90deg, #fcf9f4 0%, #f5eee3 100%);
      border: 1px solid #dfd2be;
      padding: 11px 8px;
      box-shadow: inset 0 0 8px rgba(161, 116, 48, 0.08);
    }

    .base-left {
      left: 5px;
      border-radius: 4px 1px 1px 4px;
      transform-origin: right center;
      transform: rotateY(12deg);
      background: linear-gradient(90deg, #f5eee3 0%, #fcf9f4 78%, #e9decb 100%);
    }

    .base-right {
      right: 5px;
      border-radius: 1px 4px 4px 1px;
      transform-origin: left center;
      transform: rotateY(-12deg);
      background: linear-gradient(90deg, #e9decb 0%, #fcf9f4 22%, #f5eee3 100%);
    }

    /* Ruled Lines inside pages */
    .page-lines {
      display: flex;
      flex-direction: column;
      gap: 7px;
    }

    .page-lines span {
      display: block;
      height: 2px;
      border-radius: 2px;
      background: linear-gradient(90deg, rgba(161, 116, 48, 0.28), rgba(23, 51, 41, 0.16));
    }

    .page-lines span:nth-child(2) { width: 85%; }
    .page-lines span:nth-child(3) { width: 92%; }
    .page-lines span:nth-child(4) { width: 70%; }
    .page-lines span:nth-child(5) { width: 80%; }

    /* Flipping Animated Pages */
    .flip-page {
      position: absolute;
      top: 4px;
      left: 64px;
      width: 58px;
      height: 74px;
      padding: 11px 8px;
      border-radius: 1px 4px 4px 1px;
      background: linear-gradient(90deg, #efe4d2 0%, #fcf9f4 20%, #f8f2e8 100%);
      border: 1px solid #ded0ba;
      transform-origin: left center;
      transform-style: preserve-3d;
      backface-visibility: visible;
      box-shadow: 0 2px 8px rgba(23, 51, 41, 0.1);
      animation: pageTurn 1.8s cubic-bezier(0.45, 0.05, 0.55, 0.95) infinite;
    }

    .page-1 { animation-delay: 0s; }
    .page-2 { animation-delay: 0.35s; }
    .page-3 { animation-delay: 0.7s; }
    .page-4 { animation-delay: 1.05s; }

    @keyframes pageTurn {
      0% {
        transform: rotateY(-12deg);
        opacity: 0;
      }
      12% {
        transform: rotateY(-14deg);
        opacity: 1;
      }
      50% {
        transform: rotateY(-95deg);
        box-shadow: -8px 4px 14px rgba(14, 32, 25, 0.22);
        opacity: 1;
      }
      88% {
        transform: rotateY(-168deg);
        opacity: 1;
      }
      100% {
        transform: rotateY(-170deg);
        opacity: 0;
      }
    }

    /* Spine */
    .book-center-spine {
      position: absolute;
      left: 50%;
      top: -1px;
      transform: translateX(-50%) translateZ(4px);
      width: 14px;
      height: 84px;
      border-radius: 4px;
      background: linear-gradient(90deg, #0e2019 0%, #22493b 50%, #0e2019 100%);
      border: 1px solid #c99852;
      display: grid;
      place-items: center;
      box-shadow: 0 3px 10px rgba(14, 32, 25, 0.35);
      z-index: 4;
    }

    .spine-glyph {
      font-family: 'Noto Sans Tamil', serif;
      font-size: 9px;
      font-weight: 700;
      color: #e8c48a;
      line-height: 1;
    }

    /* Typography & Progress Bar */
    .loader-copy {
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
      min-width: 170px;
    }

    .loader-eyebrow {
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-size: 9.5px;
      font-weight: 800;
      letter-spacing: 0.16em;
      color: #a17430;
      text-transform: uppercase;
    }

    .loader-title {
      margin: 0;
      font-family: 'Playfair Display', Georgia, serif;
      font-style: italic;
      font-size: 16px;
      font-weight: 600;
      color: #173329;
    }

    .loader-gold-bar {
      margin-top: 6px;
      width: 140px;
      height: 3px;
      border-radius: 999px;
      background: rgba(201, 152, 82, 0.22);
      overflow: hidden;
    }

    .loader-gold-shimmer {
      width: 52%;
      height: 100%;
      border-radius: 999px;
      background: linear-gradient(90deg, #a17430 0%, #c99852 50%, #e8c48a 100%);
      animation: goldSweep 1.25s ease-in-out infinite;
    }

    @keyframes goldSweep {
      0% { transform: translateX(-110%); }
      100% { transform: translateX(220%); }
    }

    @media (prefers-reduced-motion: reduce) {
      .book-3d,
      .cover-left,
      .cover-right,
      .flip-page,
      .book-ambient-glow,
      .loader-gold-shimmer {
        animation: none;
      }
      .flip-page {
        opacity: 0.65;
        transform: rotateY(-35deg);
      }
    }
  `]
})
export class BookLoaderComponent {
  readonly loadingService = inject(LoadingService);
}
