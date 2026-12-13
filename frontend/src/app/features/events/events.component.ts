import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ToastService } from '../../core/services/toast.service';
import { CartService } from '../../core/services/cart.service';
import { BookService } from '../../core/services/book.service';
import { Book } from '../../core/models/book.model';

interface LiteraryEvent {
  id: number;
  slug: string;
  title: string;
  titleTamil?: string;
  type: 'Author Meet' | 'Book Launch' | 'Panel Discussion' | 'Literary Screening';
  day: string;
  month: string;
  time: string;
  venue: string;
  isOnline: boolean;
  onlineLink?: string;
  capacityLeft: number;
  totalCapacity: number;
  description: string;
  featuredBookSlug?: string;
  eventCoupon: string;
  eventDiscountPct: number;
  speaker: string;
  speakerRole: string;
  bannerImage: string;
}

interface PastEvent {
  id: number;
  title: string;
  date: string;
  speaker: string;
  recordingUrl: string;
  photo: string;
}

const UPCOMING_EVENTS: LiteraryEvent[] = [];

const PAST_EVENTS: PastEvent[] = [];

@Component({
  selector: 'app-events',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
<main class="container events-page">
  <!-- PAGE HEADER -->
  <div class="events-head">
    <div>
      <div class="eyebrow">LITERARY GATHERINGS & DIALOGUES</div>
      <h1 class="page-title">Events & Reading Community.</h1>
      <p class="muted">Author meets, historical symposiums, book launches, and translation workshops in Chennai and online.</p>
    </div>

    <!-- CALENDAR / LIST TOGGLE (FE-11 STEP 1) -->
    <div class="view-toggle">
      <button [class.active]="viewMode === 'list'" (click)="viewMode = 'list'">☰ List View</button>
      <button [class.active]="viewMode === 'calendar'" (click)="viewMode = 'calendar'">📅 Calendar View</button>
    </div>
  </div>

  <!-- UPCOMING EVENTS LIST / CALENDAR VIEW -->
  @if (viewMode === 'list') {
    <div class="events-list">
      @for (ev of events; track ev.id) {
        <article class="event-card">
          <!-- MAROON DATE BLOCK (FE-11 STEP 2) -->
          <div class="date-block">
            <span class="date-month">{{ ev.month }}</span>
            <span class="date-day">{{ ev.day }}</span>
            <span class="date-year">2024</span>
          </div>

          <div class="event-body">
            <div class="event-meta-top">
              <span class="type-pill">{{ ev.type }}</span>
              <span class="online-tag" *ngIf="ev.isOnline">🌐 Virtual Stream</span>
              <span class="capacity-warning">🔥 Only {{ ev.capacityLeft }} seats left</span>
            </div>

            <h3 class="event-title">{{ ev.titleTamil || ev.title }}</h3>
            <div class="event-title-en" *ngIf="ev.titleTamil">{{ ev.title }}</div>

            <p class="event-desc">{{ ev.description }}</p>

            <div class="event-details-row">
              <span class="detail-item">🕒 {{ ev.time }}</span>
              <span class="dot">•</span>
              <span class="detail-item">📍 {{ ev.venue }}</span>
              <span class="dot">•</span>
              <span class="detail-item">🎙 <b>{{ ev.speaker }}</b> ({{ ev.speakerRole }})</span>
            </div>

            <!-- EVENT SPECIAL BOOK COUPON (FE-11 STEP 4) -->
            <div class="special-coupon-box" *ngIf="ev.eventCoupon">
              <span class="coupon-badge">EVENT SPECIAL PRICE</span>
              <span>Use code <code>{{ ev.eventCoupon }}</code> for <b>{{ ev.eventDiscountPct }}% off</b> on featured books!</span>
            </div>
          </div>

          <div class="event-actions">
            <!-- RSVP BUTTON (FE-11 STEP 2) -->
            <button class="btn btn-sm rsvp-btn" (click)="openRsvp(ev)">RSVP NOW 🎟</button>
            <button class="btn btn-outline btn-sm cal-btn" (click)="addToCalendar(ev)">+ Add to Calendar</button>
            <button class="wa-reminder-btn" (click)="optInWhatsApp(ev)">💬 Remind via WhatsApp</button>
          </div>
        </article>
      }
    </div>
  } @else {
    <!-- CALENDAR GRID VIEW -->
    <div class="calendar-grid">
      <div class="cal-month-head">
        <h2>November – December 2024</h2>
      </div>
      <div class="calendar-cells">
        @for (ev of events; track ev.id) {
          <div class="cal-day-card" (click)="openRsvp(ev)">
            <div class="cal-date-badge">{{ ev.day }} {{ ev.month }}</div>
            <h4>{{ ev.titleTamil || ev.title }}</h4>
            <small>{{ ev.time }} · {{ ev.venue }}</small>
            <div class="cal-foot">
              <span class="cal-cap">{{ ev.capacityLeft }} seats remaining</span>
              <button class="btn btn-sm">RSVP ↗</button>
            </div>
          </div>
        }
      </div>
    </div>
  }

  <!-- PAST EVENTS STRIP (FE-11 STEP 5) -->
  <section class="past-events-section">
    <div class="section-head">
      <div>
        <div class="eyebrow">ARCHIVE & MEMORIES</div>
        <h2>Past literary meets & recordings.</h2>
      </div>
    </div>

    <div class="past-grid">
      @for (p of pastEvents; track p.id) {
        <div class="past-card">
          <img [src]="p.photo" [alt]="p.title" class="past-thumb" />
          <div class="past-body">
            <span class="past-date">{{ p.date }}</span>
            <h4>{{ p.title }}</h4>
            <small>Featured speaker: {{ p.speaker }}</small>
            <a [href]="p.recordingUrl" target="_blank" class="watch-link">▶ Watch Recording on YouTube</a>
          </div>
        </div>
      }
    </div>
  </section>

  <!-- RSVP MODAL (FE-11 STEP 3: RSVP form with email/phone confirmation) -->
  <div class="modal-backdrop" *ngIf="activeRsvpEvent" (click)="activeRsvpEvent = null">
    <div class="rsvp-modal" (click)="$event.stopPropagation()">
      <div class="modal-head">
        <div>
          <h3>RSVP for {{ activeRsvpEvent.title }}</h3>
          <small>{{ activeRsvpEvent.day }} {{ activeRsvpEvent.month }} 2024 · {{ activeRsvpEvent.time }}</small>
        </div>
        <button class="close-btn" (click)="activeRsvpEvent = null">✕</button>
      </div>

      @if (!confirmedTicket) {
        <form class="rsvp-form" (ngSubmit)="submitRsvp()">
          <label>Full Name *
            <input class="form-control" [(ngModel)]="rsvpForm.name" name="name" required placeholder="Srinivasan" />
          </label>
          <label>Email Address *
            <input class="form-control" type="email" [(ngModel)]="rsvpForm.email" name="email" required placeholder="srini@example.com" />
          </label>
          <label>WhatsApp Phone Number *
            <input class="form-control" type="tel" [(ngModel)]="rsvpForm.phone" name="phone" required placeholder="Your 10-digit mobile number" />
          </label>
          <label>Number of Attendees
            <select class="form-control" [(ngModel)]="rsvpForm.attendees" name="attendees">
              <option [value]="1">1 Attendee</option>
              <option [value]="2">2 Attendees</option>
              <option [value]="3">3 Attendees</option>
            </select>
          </label>

          <label class="check-row">
            <input type="checkbox" [(ngModel)]="rsvpForm.remindWhatsapp" name="remindWhatsapp" />
            <span>Send me a WhatsApp reminder with directions 24 hours before event</span>
          </label>

          <button type="submit" class="btn rsvp-submit">CONFIRM MY RESERVATION 🎟</button>
        </form>
      } @else {
        <!-- INSTANT TICKET CONFIRMATION -->
        <div class="ticket-confirm-box">
          <div class="ticket-stamp">✓ RESERVATION CONFIRMED</div>
          <h2>Ticket {{ confirmedTicket }}</h2>
          <p>We're thrilled to welcome you, <b>{{ rsvpForm.name }}</b>! Your entry passes and calendar invite have been delivered to <b>{{ rsvpForm.email }}</b> and WhatsApp <b>{{ rsvpForm.phone }}</b>.</p>

          <div class="ticket-meta">
            <div><small>VENUE</small><b>{{ activeRsvpEvent.venue }}</b></div>
            <div><small>TIME</small><b>{{ activeRsvpEvent.time }}</b></div>
            <div><small>SPECIAL PERK</small><b>{{ activeRsvpEvent.eventDiscountPct }}% off book stall on presentation of this ticket</b></div>
          </div>

          <button class="btn btn-sm btn-gold" (click)="activeRsvpEvent = null; confirmedTicket = ''">Done</button>
        </div>
      }
    </div>
  </div>

</main>
`,
  styles: [`
    .events-page { padding: 40px 0 70px; }
    .events-head { display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 32px; border-bottom: 1px solid var(--line); padding-bottom: 20px; flex-wrap: wrap; gap: 16px; }
    .view-toggle { display: flex; border: 1px solid var(--line); border-radius: 4px; overflow: hidden; background: #fff; }
    .view-toggle button { border: none; background: transparent; padding: 8px 16px; font-size: 12px; font-weight: 700; color: var(--muted); cursor: pointer; }
    .view-toggle button.active { background: var(--forest); color: #fff; }

    .events-list { display: flex; flex-direction: column; gap: 24px; margin-bottom: 60px; }
    .event-card { display: flex; gap: 24px; background: #fff; border: 1px solid var(--line); border-radius: 6px; padding: 24px; transition: transform .2s, box-shadow .2s; }
    .event-card:hover { transform: translateY(-2px); box-shadow: var(--shadow-md); }

    /* MAROON DATE BLOCK (FE-11 STEP 2) */
    .date-block { width: 90px; height: 110px; background: var(--forest); color: #fff; border-radius: 6px; display: flex; flex-direction: column; align-items: center; justify-content: center; flex-shrink: 0; box-shadow: 0 4px 12px rgba(36,61,53,0.2); }
    .date-month { font-size: 11px; font-weight: 700; color: var(--gold); letter-spacing: .12em; text-transform: uppercase; }
    .date-day { font: 700 36px/1 'Playfair Display'; margin: 4px 0 2px; }
    .date-year { font-size: 10px; opacity: 0.7; }

    .event-body { flex: 1; }
    .event-meta-top { display: flex; align-items: center; gap: 10px; margin-bottom: 8px; flex-wrap: wrap; }
    .type-pill { background: rgba(167,95,72,0.1); color: var(--terra); font-size: 10px; font-weight: 700; padding: 2px 8px; border-radius: 2px; text-transform: uppercase; }
    .online-tag { background: #e0f2fe; color: #0284c7; font-size: 10px; font-weight: 700; padding: 2px 8px; border-radius: 2px; }
    .capacity-warning { font-size: 10px; font-weight: 700; color: #b45309; }

    .event-title { font: 600 20px 'Playfair Display'; color: var(--forest); margin: 0 0 4px; }
    .event-title-en { font-size: 13px; color: var(--muted); font-style: italic; margin-bottom: 10px; }
    .event-desc { font-size: 13px; color: var(--ink); line-height: 1.6; margin-bottom: 14px; max-width: 650px; }
    .event-details-row { display: flex; gap: 8px; align-items: center; font-size: 11px; color: var(--muted); flex-wrap: wrap; margin-bottom: 14px; }
    .event-details-row b { color: var(--forest); }

    .special-coupon-box { background: #fffdf9; border: 1px dashed var(--gold); border-radius: 4px; padding: 8px 14px; font-size: 11px; color: var(--forest); display: flex; align-items: center; gap: 10px; width: max-content; }
    .coupon-badge { background: var(--gold); color: var(--forest); font-size: 9px; font-weight: 700; padding: 2px 6px; border-radius: 2px; }
    .special-coupon-box code { font-weight: 700; color: var(--terra); }

    .event-actions { display: flex; flex-direction: column; gap: 8px; justify-content: center; min-width: 170px; }
    .rsvp-btn { background: var(--terra); }
    .cal-btn { font-size: 10px; }
    .wa-reminder-btn { border: none; background: transparent; color: #166534; font-size: 10px; font-weight: 700; cursor: pointer; text-decoration: underline; padding: 4px 0; }

    /* CALENDAR GRID */
    .calendar-grid { margin-bottom: 60px; }
    .cal-month-head { margin-bottom: 20px; }
    .cal-month-head h2 { font: 600 22px 'Playfair Display'; color: var(--forest); }
    .calendar-cells { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; }
    .cal-day-card { background: #fff; border: 1px solid var(--line); border-radius: 6px; padding: 20px; cursor: pointer; display: flex; flex-direction: column; transition: transform .2s; }
    .cal-day-card:hover { transform: translateY(-3px); box-shadow: var(--shadow-sm); }
    .cal-date-badge { font-size: 12px; font-weight: 700; color: var(--gold); margin-bottom: 8px; text-transform: uppercase; }
    .cal-day-card h4 { font: 600 16px 'Playfair Display'; color: var(--forest); margin: 0 0 6px; flex: 1; }
    .cal-day-card small { color: var(--muted); font-size: 11px; margin-bottom: 14px; display: block; }
    .cal-foot { display: flex; justify-content: space-between; align-items: center; border-top: 1px solid var(--line); padding-top: 10px; }
    .cal-cap { font-size: 10px; color: var(--terra); font-weight: 700; }

    /* PAST EVENTS */
    .past-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 24px; }
    .past-card { display: flex; gap: 16px; background: #fff; border: 1px solid var(--line); border-radius: 6px; overflow: hidden; align-items: center; padding: 14px; }
    .past-thumb { width: 110px; height: 90px; object-fit: cover; border-radius: 4px; }
    .past-body { flex: 1; }
    .past-date { font-size: 10px; color: var(--muted); text-transform: uppercase; }
    .past-body h4 { font: 600 15px 'Playfair Display'; color: var(--forest); margin: 2px 0 4px; }
    .past-body small { color: var(--muted); font-size: 11px; display: block; margin-bottom: 6px; }
    .watch-link { font-size: 11px; font-weight: 700; color: #dc2626; text-decoration: none; }

    /* RSVP MODAL */
    .modal-backdrop { position: fixed; inset: 0; background: rgba(0,0,0,0.6); z-index: 10000; display: grid; place-items: center; padding: 20px; }
    .rsvp-modal { background: #fff; border-radius: 8px; max-width: 520px; width: 100%; box-shadow: var(--shadow-lg); overflow: hidden; }
    .modal-head { padding: 18px 24px; background: #faf8f5; border-bottom: 1px solid var(--line); display: flex; justify-content: space-between; align-items: center; }
    .modal-head h3 { font: 600 18px 'Playfair Display'; color: var(--forest); margin: 0; }
    .close-btn { border: none; background: transparent; font-size: 18px; cursor: pointer; color: var(--muted); }
    .rsvp-form { padding: 24px; display: flex; flex-direction: column; gap: 14px; }
    .rsvp-form label { font-size: 11px; font-weight: 700; color: var(--forest); display: block; }
    .rsvp-form .form-control { margin-top: 6px; }
    .check-row { display: flex; align-items: center; gap: 8px; cursor: pointer; font-size: 11px; font-weight: normal; color: var(--ink); }
    .rsvp-submit { width: 100%; margin-top: 10px; }

    .ticket-confirm-box { padding: 32px 24px; text-align: center; }
    .ticket-stamp { display: inline-block; background: #dcfce7; color: #166534; font-size: 10px; font-weight: 700; padding: 4px 10px; border-radius: 2px; margin-bottom: 12px; }
    .ticket-confirm-box h2 { font: 700 28px 'Playfair Display'; color: var(--forest); margin-bottom: 12px; }
    .ticket-confirm-box p { font-size: 13px; color: var(--ink); line-height: 1.6; margin-bottom: 24px; }
    .ticket-meta { background: #faf8f5; border: 1px solid var(--line); border-radius: 6px; padding: 16px; margin-bottom: 24px; display: flex; flex-direction: column; gap: 10px; text-align: left; }
    .ticket-meta small { display: block; font-size: 9px; color: var(--muted); letter-spacing: .08em; }
    .ticket-meta b { font-size: 12px; color: var(--forest); }

    @media (max-width: 860px) {
      .event-card { flex-direction: column; }
      .date-block { width: 100%; height: auto; padding: 10px; flex-direction: row; gap: 12px; }
      .date-day { font-size: 20px; margin: 0; }
      .calendar-cells { grid-template-columns: 1fr; }
      .past-grid { grid-template-columns: 1fr; }
    }
  `]
})
export class EventsComponent implements OnInit {
  private toast = inject(ToastService);

  events = UPCOMING_EVENTS;
  pastEvents = PAST_EVENTS;
  viewMode: 'list' | 'calendar' = 'list';

  activeRsvpEvent: LiteraryEvent | null = null;
  confirmedTicket = '';

  rsvpForm = {
    name: '',
    email: '',
    phone: '',
    attendees: 1,
    remindWhatsapp: true
  };

  ngOnInit() {}

  openRsvp(ev: LiteraryEvent) {
    this.activeRsvpEvent = ev;
    this.confirmedTicket = '';
    this.rsvpForm = { name: '', email: '', phone: '', attendees: 1, remindWhatsapp: true };
  }

  submitRsvp() {
    if (!this.rsvpForm.name || !this.rsvpForm.email || !this.rsvpForm.phone) {
      this.toast.show('Please fill in all RSVP fields.', 'error');
      return;
    }

    this.confirmedTicket = '#EV-' + Math.floor(1000 + Math.random() * 9000);
    if (this.activeRsvpEvent) {
      this.activeRsvpEvent.capacityLeft = Math.max(0, this.activeRsvpEvent.capacityLeft - this.rsvpForm.attendees);
    }
    this.toast.show(`Reservation confirmed! Ticket ${this.confirmedTicket}`, 'success');
  }

  addToCalendar(ev: LiteraryEvent) {
    // Generate Google Calendar link
    const title = encodeURIComponent(ev.title);
    const details = encodeURIComponent(ev.description);
    const location = encodeURIComponent(ev.venue);
    const url = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&details=${details}&location=${location}`;
    window.open(url, '_blank');
    this.toast.show('Opened calendar event creator!', 'info');
  }

  optInWhatsApp(ev: LiteraryEvent) {
    this.toast.show(`WhatsApp reminder confirmed for ${ev.title}!`, 'success');
  }
}
