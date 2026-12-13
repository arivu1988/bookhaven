export interface Book {
  id: number;
  slug: string;
  title: string;
  titleTamil?: string;
  author: string;
  authorBio?: string;
  translator?: string;
  publisher: string;
  language: string;
  category: string;
  subject?: string;
  status?: 'draft' | 'active' | 'archived';
  price: number;
  mrp: number;
  rating: number;
  reviews: number;
  stock: number;
  badge?: string;
  cover: string;
  backCover?: string;
  samplePages?: string[];
  description: string;
  isbn: string;
  pages: number;
  year: number;
  format?: 'paperback' | 'hardcover';
  edition?: string;
  dimensions?: string;
  weight?: string;
  weightGrams?: number;
  expectedDate?: string;
  isComingSoon?: boolean;
  preOrder?: boolean;
}

export interface CartLine {
  book: Book;
  quantity: number;
  isPreOrder?: boolean;
}

export function parseWeightGrams(weight: string | number | undefined | null): number {
  if (typeof weight === 'number') {
    return Number.isFinite(weight) && weight > 0 ? Math.round(weight) : 300;
  }
  if (!weight) return 300;
  const str = String(weight).trim().toLowerCase();
  const kgMatch = str.match(/^([\d.]+)\s*kg/i);
  if (kgMatch) {
    const val = parseFloat(kgMatch[1]);
    return Number.isFinite(val) && val > 0 ? Math.round(val * 1000) : 300;
  }
  const gMatch = str.match(/^([\d.]+)\s*(?:g|gram|grams)?$/i);
  if (gMatch) {
    const val = parseFloat(gMatch[1]);
    return Number.isFinite(val) && val > 0 ? Math.round(val) : 300;
  }
  const numeric = parseFloat(str);
  return Number.isFinite(numeric) && numeric > 0 ? Math.round(numeric) : 300;
}

