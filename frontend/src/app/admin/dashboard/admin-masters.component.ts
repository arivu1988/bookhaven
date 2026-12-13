import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { AdminService } from '../../core/services/admin.service';
import { ToastService } from '../../core/services/toast.service';
import { BackendAuthor, BackendCategory, BackendPublisher } from '../../core/models/api.model';

type MasterType = 'authors' | 'publishers' | 'categories';
type MasterRecord = BackendAuthor | BackendPublisher | BackendCategory;

@Component({
  selector: 'app-admin-masters',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <main class="masters-page">
      <header class="page-head">
        <div>
          <a routerLink="/admin" class="back-link">← Admin dashboard</a>
          <p class="eyebrow">CATALOGUE SETUP</p>
          <h1>Book master details</h1>
          <p class="muted">Manage the authors, publishers, and categories used by the Add Book form.</p>
        </div>
        <a routerLink="/admin/books" class="btn btn-outline">Back to Books</a>
      </header>

      <nav class="master-tabs" aria-label="Book master lists">
        <button type="button" [class.active]="kind === 'authors'" (click)="setKind('authors')">Authors & translators</button>
        <button type="button" [class.active]="kind === 'publishers'" (click)="setKind('publishers')">Publishers</button>
        <button type="button" [class.active]="kind === 'categories'" (click)="setKind('categories')">Categories / subjects</button>
      </nav>

      <section class="master-layout">
        <form class="master-form" #masterForm="ngForm" (ngSubmit)="save()">
          <h2>{{ editingId ? 'Edit' : 'Add' }} {{ kindLabel }}</h2>
          <label>Name *
            <input class="form-control" name="name" [(ngModel)]="draft['name']" required maxlength="200" />
          </label>
          <label>Slug *
            <input class="form-control" name="slug" [(ngModel)]="draft['slug']" required maxlength="220" />
          </label>

          <label *ngIf="kind === 'authors'">Biography
            <textarea class="form-control" name="biography" [(ngModel)]="draft['biography']" rows="4" maxlength="10000"></textarea>
          </label>

          <ng-container *ngIf="kind === 'publishers'">
            <label>Description
              <textarea class="form-control" name="description" [(ngModel)]="draft['description']" rows="3" maxlength="10000"></textarea>
            </label>
            <label>Logo URL
              <input class="form-control" name="logoUrl" [(ngModel)]="draft['logoUrl']" type="url" maxlength="1000" />
            </label>
            <label>Website URL
              <input class="form-control" name="websiteUrl" [(ngModel)]="draft['websiteUrl']" type="url" maxlength="1000" />
            </label>
            <label>Status
              <select class="form-control" name="status" [(ngModel)]="draft['status']">
                <option value="active">Active</option><option value="inactive">Inactive</option>
              </select>
            </label>
          </ng-container>

          <ng-container *ngIf="kind === 'categories'">
            <label>Description
              <textarea class="form-control" name="description" [(ngModel)]="draft['description']" rows="3" maxlength="10000"></textarea>
            </label>
            <label>Parent category
              <select class="form-control" name="parentId" [(ngModel)]="draft['parentId']">
                <option [ngValue]="null">No parent</option>
                @for (category of categories; track category.id) {
                  <option *ngIf="category.id !== editingId" [ngValue]="category.id">{{ category.name }}</option>
                }
              </select>
            </label>
            <label>Sort order
              <input class="form-control" name="sortOrder" [(ngModel)]="draft['sortOrder']" type="number" min="-100000" max="100000" />
            </label>
            <label class="checkbox-row"><input type="checkbox" name="isActive" [(ngModel)]="draft['isActive']" /> Active in the storefront</label>
          </ng-container>

          <div class="form-actions">
            <button class="btn btn-primary" type="submit" [disabled]="masterForm.invalid || saving">{{ saving ? 'Saving…' : (editingId ? 'Save changes' : 'Add ' + kindLabel) }}</button>
            <button *ngIf="editingId" class="btn btn-outline" type="button" (click)="resetForm()" [disabled]="saving">Cancel</button>
          </div>
          <p *ngIf="kind === 'authors'" class="form-hint">Authors and translators share the same author list. Choose the person in the relevant book field.</p>
        </form>

        <section class="master-list">
          <div class="list-head">
            <h2>{{ kindLabel }} <span>{{ records.length }}</span></h2>
            <input class="form-control" [(ngModel)]="search" placeholder="Search {{ kindLabel.toLowerCase() }}" aria-label="Search master records" />
          </div>
          <div class="loading" *ngIf="loading">Loading master details…</div>
          <div class="empty" *ngIf="!loading && filteredRecords.length === 0">No {{ kindLabel.toLowerCase() }} found. Add one using the form.</div>
          <article class="record" *ngFor="let item of filteredRecords; trackBy: trackRecord">
            <div class="record-main">
              <strong>{{ item.name }}</strong>
              <small>{{ item.slug }}</small>
              <small *ngIf="kind === 'publishers' && isPublisher(item) && item.status === 'inactive'">Inactive</small>
              <small *ngIf="kind === 'categories' && isCategory(item) && item.isActive === false">Inactive</small>
            </div>
            <div class="record-actions">
              <button type="button" class="btn btn-small" (click)="edit(item)">Edit</button>
              <button type="button" class="btn btn-small btn-danger" (click)="remove(item)" [disabled]="saving">Delete</button>
            </div>
          </article>
        </section>
      </section>
    </main>
  `,
  styles: [`
    :host { display:block; min-height:100vh; background:#f7f7f4; color:#173329; }
    .masters-page { max-width:1200px; padding:36px 24px 64px; margin:auto; }
    .page-head { display:flex; align-items:flex-end; justify-content:space-between; gap:20px; margin-bottom:26px; }
    .back-link { color:#52645c; font-size:13px; text-decoration:none; }
    .eyebrow { color:#9c784a; font-size:11px; font-weight:800; letter-spacing:.12em; margin:20px 0 6px; }
    h1 { font:600 clamp(30px,4vw,42px) Georgia,serif; margin:0 0 8px; }
    .muted,.form-hint { color:#67746d; font-size:13px; margin:0; }
    .btn { cursor:pointer; border:1px solid #c8d0ca; background:white; color:#173329; border-radius:6px; padding:10px 14px; font-weight:700; text-decoration:none; }
    .btn:disabled { opacity:.55; cursor:wait; }
    .btn-primary { background:#173329; color:#fff; border-color:#173329; }
    .btn-danger { color:#a33434; border-color:#e2bcbc; }
    .btn-small { padding:7px 10px; font-size:12px; }
    .master-tabs { display:flex; flex-wrap:wrap; gap:8px; border-bottom:1px solid #ddd; margin-bottom:20px; }
    .master-tabs button { background:transparent; border:0; border-bottom:3px solid transparent; padding:12px 16px; color:#52645c; font-weight:700; cursor:pointer; }
    .master-tabs button.active { color:#173329; border-bottom-color:#bd9256; }
    .master-layout { display:grid; grid-template-columns:minmax(270px,360px) 1fr; gap:22px; align-items:start; }
    .master-form,.master-list { background:white; border:1px solid #e3e6e2; border-radius:10px; padding:22px; box-shadow:0 4px 18px #1733290a; }
    .master-form h2,.list-head h2 { font:600 21px Georgia,serif; margin:0 0 18px; }
    .master-form label { display:block; font-size:12px; font-weight:700; margin:0 0 13px; }
    .form-control { box-sizing:border-box; display:block; width:100%; border:1px solid #d8ded9; border-radius:6px; padding:10px 11px; margin-top:6px; color:#20372d; background:#fff; font:400 14px inherit; }
    textarea.form-control { resize:vertical; }
    .checkbox-row { display:flex!important; align-items:center; gap:8px; }
    .form-actions,.record-actions { display:flex; gap:8px; align-items:center; }
    .form-hint { margin-top:15px; line-height:1.5; }
    .list-head { display:flex; justify-content:space-between; align-items:center; gap:14px; margin-bottom:12px; }
    .list-head h2 { margin:0; }
    .list-head h2 span { display:inline-grid; place-items:center; min-width:24px; height:24px; margin-left:4px; border-radius:20px; background:#f2eee6; font:700 12px Arial,sans-serif; }
    .list-head input { max-width:250px; margin:0; }
    .record { display:flex; justify-content:space-between; align-items:center; gap:12px; border-top:1px solid #edf0ed; padding:12px 0; }
    .record-main { min-width:0; display:flex; flex-direction:column; gap:4px; }
    .record-main small { color:#758078; font-size:11px; overflow-wrap:anywhere; }
    .loading,.empty { color:#758078; padding:24px 0; font-size:13px; }
    @media(max-width:760px) { .master-layout { grid-template-columns:1fr; } .page-head { align-items:flex-start; flex-direction:column; } }
    @media(max-width:480px) { .masters-page { padding:24px 14px 48px; } .master-form,.master-list { padding:16px; } .list-head { align-items:stretch; flex-direction:column; } .list-head input { max-width:none; } .record { align-items:flex-start; flex-direction:column; } }
  `]
})
export class AdminMastersComponent implements OnInit {
  private readonly admin = inject(AdminService);
  private readonly toast = inject(ToastService);

  kind: MasterType = 'authors';
  authors: BackendAuthor[] = [];
  publishers: BackendPublisher[] = [];
  categories: BackendCategory[] = [];
  loading = false;
  saving = false;
  search = '';
  editingId: number | null = null;
  draft: Record<string, any> = this.emptyDraft('authors');

  get kindLabel(): string {
    return this.kind === 'authors' ? 'Authors & translators' : this.kind === 'publishers' ? 'Publishers' : 'Categories / subjects';
  }

  get records(): MasterRecord[] {
    return this.kind === 'authors' ? this.authors : this.kind === 'publishers' ? this.publishers : this.categories;
  }

  get filteredRecords(): MasterRecord[] {
    const query = this.search.trim().toLowerCase();
    if (!query) return this.records;
    return this.records.filter(item => `${item.name} ${item.slug}`.toLowerCase().includes(query));
  }

  ngOnInit(): void {
    this.reload();
  }

  setKind(kind: MasterType): void {
    if (this.kind === kind) return;
    this.kind = kind;
    this.search = '';
    this.resetForm();
  }

  reload(): void {
    this.loading = true;
    this.admin.getAuthors().subscribe({
      next: result => { this.authors = result.items; this.loadPublishers(); },
      error: error => { this.loading = false; this.showError(error, 'Could not load authors.'); }
    });
  }

  edit(item: MasterRecord): void {
    this.editingId = item.id;
    if (this.kind === 'authors' && this.isAuthor(item)) {
      this.draft = { name: item.name, slug: item.slug, biography: item.biography || '' };
    } else if (this.kind === 'publishers' && this.isPublisher(item)) {
      this.draft = { name: item.name, slug: item.slug, description: item.description || '', logoUrl: item.logoUrl || '', websiteUrl: item.websiteUrl || '', status: item.status || 'active' };
    } else if (this.kind === 'categories' && this.isCategory(item)) {
      this.draft = { name: item.name, slug: item.slug, description: item.description || '', parentId: item.parentId, sortOrder: item.sortOrder, isActive: item.isActive !== false };
    }
  }

  save(): void {
    const name = String(this.draft['name'] || '').trim();
    if (!name) return;
    const payload: Record<string, unknown> = { ...this.draft, name, slug: this.slugify(String(this.draft['slug'] || name)) };
    if (this.kind === 'authors') payload['biography'] = String(this.draft['biography'] || '').trim() || null;
    if (this.kind !== 'authors') payload['description'] = String(this.draft['description'] || '').trim() || null;
    if (this.kind === 'publishers') {
      payload['logoUrl'] = String(this.draft['logoUrl'] || '').trim() || null;
      payload['websiteUrl'] = String(this.draft['websiteUrl'] || '').trim() || null;
    }
    if (this.kind === 'categories') {
      payload['parentId'] = this.draft['parentId'] ? Number(this.draft['parentId']) : null;
      payload['sortOrder'] = Number(this.draft['sortOrder'] || 0);
      payload['isActive'] = this.draft['isActive'] !== false;
    }

    this.saving = true;
    let request: Observable<unknown>;
    if (this.kind === 'authors') {
      request = this.editingId
        ? this.admin.updateAuthor(this.editingId, payload)
        : this.admin.createAuthor(payload as { name: string; slug: string; biography?: string | null });
    } else if (this.kind === 'publishers') {
      request = this.editingId
        ? this.admin.updatePublisher(this.editingId, payload)
        : this.admin.createPublisher(payload as { name: string; slug: string; description?: string | null; logoUrl?: string | null; websiteUrl?: string | null });
    } else {
      request = this.editingId
        ? this.admin.updateCategory(this.editingId, payload)
        : this.admin.createCategory(payload as { name: string; slug: string; sortOrder: number; parentId?: number | null; description?: string | null });
    }

    request.subscribe({
      next: () => {
        this.saving = false;
        this.toast.success(`${this.kind === 'authors' ? 'Author' : this.kind === 'publishers' ? 'Publisher' : 'Category'} ${this.editingId ? 'updated' : 'added'}.`);
        this.resetForm();
        this.reload();
      },
      error: error => { this.saving = false; this.showError(error, `Could not save ${this.kindLabel.toLowerCase()}.`); }
    });
  }

  remove(item: MasterRecord): void {
    if (!window.confirm(`Delete "${item.name}"? This cannot be undone.`)) return;
    this.saving = true;
    const request = this.kind === 'authors'
      ? this.admin.deleteAuthor(item.id)
      : this.kind === 'publishers'
        ? this.admin.deletePublisher(item.id)
        : this.admin.deleteCategory(item.id);
    request.subscribe({
      next: () => {
        this.saving = false;
        this.toast.success(`${this.kindLabel.replace(/s$/, '')} deleted.`);
        if (this.editingId === item.id) this.resetForm();
        this.reload();
      },
      error: error => { this.saving = false; this.showError(error, `Could not delete ${item.name}.`); }
    });
  }

  resetForm(): void {
    this.editingId = null;
    this.draft = this.emptyDraft(this.kind);
  }

  trackRecord(_index: number, item: MasterRecord): number { return item.id; }
  isAuthor(item: MasterRecord): item is BackendAuthor { return 'biography' in item; }
  isPublisher(item: MasterRecord): item is BackendPublisher { return 'websiteUrl' in item || 'status' in item; }
  isCategory(item: MasterRecord): item is BackendCategory { return 'parentId' in item; }

  private emptyDraft(kind: MasterType): Record<string, any> {
    if (kind === 'authors') return { name: '', slug: '', biography: '' };
    if (kind === 'publishers') return { name: '', slug: '', description: '', logoUrl: '', websiteUrl: '', status: 'active' };
    return { name: '', slug: '', description: '', parentId: null, sortOrder: 0, isActive: true };
  }

  private slugify(value: string): string {
    return value.trim().toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 220);
  }

  private loadPublishers(): void {
    this.admin.getPublishers().subscribe({
      next: result => { this.publishers = result.items; this.loadCategories(); },
      error: error => { this.loading = false; this.showError(error, 'Could not load publishers.'); }
    });
  }

  private loadCategories(): void {
    this.admin.getCategories().subscribe({
      next: result => { this.categories = result.items; this.loading = false; },
      error: error => { this.loading = false; this.showError(error, 'Could not load categories.'); }
    });
  }

  private showError(error: unknown, fallback: string): void {
    const detail = (error as { error?: { error?: { message?: string }; message?: string } })?.error;
    this.toast.error(detail?.error?.message || detail?.message || fallback);
  }
}
