import { describe, expect, it } from 'vitest';
import { heroSlideSchema, MAX_HERO_SLIDES } from './hero-slides';

describe('heroSlideSchema', () => {
  it('accepts valid payload and applies defaults', () => {
    const parsed = heroSlideSchema.parse({
      bookId: 1,
      heading: "Tamil Literature's Greatest Saga"
    });

    expect(parsed.bookId).toBe(1);
    expect(parsed.heading).toBe("Tamil Literature's Greatest Saga");
    expect(parsed.ctaLabel).toBe('Explore This Book');
    expect(parsed.theme).toBe('chola');
  });

  it('trims whitespace on text columns', () => {
    const parsed = heroSlideSchema.parse({
      bookId: 4,
      heading: '  World Classics  ',
      subheading: '  FEATURED  ',
      description: '  Curated pick  ',
      ctaLabel: '  Read Now  ',
      theme: 'world',
      sortOrder: 4
    });

    expect(parsed.heading).toBe('World Classics');
    expect(parsed.subheading).toBe('FEATURED');
    expect(parsed.description).toBe('Curated pick');
    expect(parsed.ctaLabel).toBe('Read Now');
    expect(parsed.sortOrder).toBe(4);
  });

  it('rejects missing or non-positive bookId', () => {
    expect(heroSlideSchema.safeParse({ bookId: 0, heading: 'Valid Heading' }).success).toBe(false);
    expect(heroSlideSchema.safeParse({ bookId: -2, heading: 'Valid Heading' }).success).toBe(false);
    expect(heroSlideSchema.safeParse({ bookId: 1.5, heading: 'Valid Heading' }).success).toBe(false);
  });

  it('enforces heading length bounds (2..200)', () => {
    expect(heroSlideSchema.safeParse({ bookId: 1, heading: 'A' }).success).toBe(false);
    expect(heroSlideSchema.safeParse({ bookId: 1, heading: '   A   ' }).success).toBe(false);
    expect(heroSlideSchema.safeParse({ bookId: 1, heading: 'x'.repeat(201) }).success).toBe(false);
    expect(heroSlideSchema.safeParse({ bookId: 1, heading: 'x'.repeat(200) }).success).toBe(true);
  });

  it('enforces subheading (max 260), description (max 1000), and ctaLabel (1..80)', () => {
    expect(heroSlideSchema.safeParse({ bookId: 1, heading: 'Valid', subheading: 'x'.repeat(261) }).success).toBe(false);
    expect(heroSlideSchema.safeParse({ bookId: 1, heading: 'Valid', description: 'x'.repeat(1001) }).success).toBe(false);
    expect(heroSlideSchema.safeParse({ bookId: 1, heading: 'Valid', ctaLabel: '   ' }).success).toBe(false);
    expect(heroSlideSchema.safeParse({ bookId: 1, heading: 'Valid', ctaLabel: 'x'.repeat(81) }).success).toBe(false);
  });

  it('enforces sortOrder between 1 and MAX_HERO_SLIDES (5) and valid theme', () => {
    expect(MAX_HERO_SLIDES).toBe(5);
    expect(heroSlideSchema.safeParse({ bookId: 1, heading: 'Valid', sortOrder: 0 }).success).toBe(false);
    expect(heroSlideSchema.safeParse({ bookId: 1, heading: 'Valid', sortOrder: 6 }).success).toBe(false);
    expect(heroSlideSchema.safeParse({ bookId: 1, heading: 'Valid', sortOrder: 5 }).success).toBe(true);
    expect(heroSlideSchema.safeParse({ bookId: 1, heading: 'Valid', theme: 'unknown' }).success).toBe(false);
  });
});
