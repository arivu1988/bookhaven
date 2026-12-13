export interface MockBook {
  id: number;
  title: string;
  subtitle: string | null;
  slug: string;
  description: string;
  isbn13: string;
  languageCode: string;
  format: 'paperback' | 'hardcover';
  edition: string;
  pageCount: number;
  publicationDate: string;
  coverImageUrl: string;
  pricePaise: number;
  mrpPaise: number;
  publisherId: number;
  publisherName: string;
  publisherSlug: string;
  availableQuantity: number;
  weightGrams?: number;
  weight?: string;
  authors: Array<{ id: number; name: string; slug: string; authorRole: string }>;
  categories: Array<{ id: number; name: string; slug: string }>;
}

export const MOCK_PUBLISHERS = [
  { id: 1, name: 'Kalaignan Publications', slug: 'kalaignan-publications', description: 'Tamil literary and historical masterworks.', logoUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=120', bookCount: 3 },
  { id: 2, name: 'Kizhakku Pathippagam', slug: 'kizhakku-pathippagam', description: 'Contemporary Tamil non-fiction, politics, and culture.', logoUrl: 'https://images.unsplash.com/photo-1512820790803-83ca734da794?w=120', bookCount: 2 },
  { id: 3, name: 'HarperCollins', slug: 'harpercollins', description: 'World-renowned literary publisher.', logoUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=120', bookCount: 2 },
  { id: 4, name: 'Penguin Books', slug: 'penguin', description: 'Pioneering publisher of modern and classic literature.', logoUrl: 'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?w=120', bookCount: 2 },
  { id: 5, name: 'Uyirmmai Pathippagam', slug: 'uyirmmai', description: 'Independent voice for modern Tamil literature and poetry.', logoUrl: 'https://images.unsplash.com/photo-1495446815901-a7297e633e8d?w=120', bookCount: 2 }
];

export const MOCK_AUTHORS = [
  { id: 1, name: 'Kalki Krishnamurthy', slug: 'kalki-krishnamurthy', biography: 'Celebrated pioneer of Tamil historical fiction and author of Ponniyin Selvan.', bookCount: 2 },
  { id: 2, name: 'Sundara Ramaswamy', slug: 'sundara-ramaswamy', biography: 'Seminal modernist Tamil novelist, essayist, and poet.', bookCount: 1 },
  { id: 3, name: 'Paulo Coelho', slug: 'paulo-coelho', biography: 'Brazilian lyricist and author of The Alchemist, translated into 80+ languages.', bookCount: 1 },
  { id: 4, name: 'Yuval Noah Harari', slug: 'yuval-noah-harari', biography: 'Historian, philosopher, and bestselling author of Sapiens.', bookCount: 1 },
  { id: 5, name: 'Cal Newport', slug: 'cal-newport', biography: 'Associate Professor of Computer Science at Georgetown University and author of Deep Work.', bookCount: 1 },
  { id: 6, name: 'Thiruvalluvar', slug: 'thiruvalluvar', biography: 'Immortal ancient Tamil philosopher-poet, author of the Tirukkural.', bookCount: 1 }
];

export const MOCK_CATEGORIES = [
  { id: 1, parentId: null, name: 'Tamil Fiction', slug: 'tamil-fiction', description: 'Classic and modern novels written in Tamil.', sortOrder: 1 },
  { id: 2, parentId: null, name: 'Historical Fiction', slug: 'historical-fiction', description: 'Rich epics exploring royal dynasties and past eras.', sortOrder: 2 },
  { id: 3, parentId: null, name: 'World Literature', slug: 'world-literature', description: 'Global award-winners and celebrated translations.', sortOrder: 3 },
  { id: 4, parentId: null, name: 'History & Society', slug: 'history', description: 'Factual explorations of human evolution and culture.', sortOrder: 4 },
  { id: 5, parentId: null, name: 'Philosophy & Classics', slug: 'philosophy', description: 'Timeless ethical treatises and cultural philosophy.', sortOrder: 5 },
  { id: 6, parentId: null, name: 'Productivity & Science', slug: 'productivity', description: 'Actionable cognitive science, career focus, and logic.', sortOrder: 6 }
];

export const MOCK_BOOKS: MockBook[] = [
  {
    id: 1,
    title: 'Ponniyin Selvan — Volume 1: Puthu Vellam',
    subtitle: 'பொன்னியின் செல்வன் — புது வெள்ளம்',
    slug: 'ponniyin-selvan-vol-1',
    description: 'The monumental Chola saga opens with Vandiyathevan carrying secret messages across the river Kaveri amidst whispers of palace treason.',
    isbn13: '9788184762953',
    languageCode: 'ta',
    format: 'paperback',
    edition: 'Classic Heritage Edition',
    pageCount: 384,
    publicationDate: '2024-01-10',
    coverImageUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=500',
    pricePaise: 29900,
    mrpPaise: 39900,
    publisherId: 1,
    publisherName: 'Kalaignan Publications',
    publisherSlug: 'kalaignan-publications',
    availableQuantity: 34,
    weightGrams: 420,
    weight: '420g',
    authors: [{ id: 1, name: 'Kalki Krishnamurthy', slug: 'kalki-krishnamurthy', authorRole: 'author' }],
    categories: [{ id: 2, name: 'Historical Fiction', slug: 'historical-fiction' }]
  },
  {
    id: 2,
    title: 'Oru Puliyamarathin Kathai',
    subtitle: 'ஒரு புளியமரத்தின் கதை',
    slug: 'oru-puliyamarathin-kathai',
    description: 'A tamarind tree at a town junction witnesses decades of social transformation, gossip, human ambition, and quiet tragedies.',
    isbn13: '9788184762960',
    languageCode: 'ta',
    format: 'paperback',
    edition: '2nd Modern Edition',
    pageCount: 224,
    publicationDate: '2023-05-15',
    coverImageUrl: 'https://images.unsplash.com/photo-1512820790803-83ca734da794?w=500',
    pricePaise: 22000,
    mrpPaise: 28000,
    publisherId: 2,
    publisherName: 'Kizhakku Pathippagam',
    publisherSlug: 'kizhakku-pathippagam',
    availableQuantity: 18,
    weightGrams: 250,
    weight: '250g',
    authors: [{ id: 2, name: 'Sundara Ramaswamy', slug: 'sundara-ramaswamy', authorRole: 'author' }],
    categories: [{ id: 1, name: 'Tamil Fiction', slug: 'tamil-fiction' }]
  },
  {
    id: 3,
    title: 'The Alchemist',
    subtitle: null,
    slug: 'the-alchemist',
    description: 'A magical fable about Santiago, an Andalusian shepherd boy who journeys in search of a treasure and learns to listen to his heart.',
    isbn13: '9780062315007',
    languageCode: 'en',
    format: 'paperback',
    edition: 'International Bestseller Edition',
    pageCount: 208,
    publicationDate: '2022-09-01',
    coverImageUrl: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=600',
    pricePaise: 29900,
    mrpPaise: 39900,
    publisherId: 3,
    publisherName: 'HarperCollins',
    publisherSlug: 'harpercollins',
    availableQuantity: 52,
    weightGrams: 200,
    weight: '200g',
    authors: [{ id: 3, name: 'Paulo Coelho', slug: 'paulo-coelho', authorRole: 'author' }],
    categories: [{ id: 3, name: 'World Literature', slug: 'world-literature' }]
  },
  {
    id: 4,
    title: 'Sapiens: A Brief History of Humankind',
    subtitle: null,
    slug: 'sapiens',
    description: 'An ambitious narrative tracing how an insignificant ape became the master of Earth through cognitive and scientific revolutions.',
    isbn13: '9780062316097',
    languageCode: 'en',
    format: 'paperback',
    edition: 'Standard Trade Paperback',
    pageCount: 498,
    publicationDate: '2021-04-18',
    coverImageUrl: 'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?w=500',
    pricePaise: 49900,
    mrpPaise: 69900,
    publisherId: 4,
    publisherName: 'Penguin Books',
    publisherSlug: 'penguin',
    availableQuantity: 21,
    weightGrams: 550,
    weight: '550g',
    authors: [{ id: 4, name: 'Yuval Noah Harari', slug: 'yuval-noah-harari', authorRole: 'author' }],
    categories: [{ id: 4, name: 'History & Society', slug: 'history' }]
  },
  {
    id: 5,
    title: 'Deep Work: Rules for Focused Success',
    subtitle: null,
    slug: 'deep-work',
    description: 'Mastering the superpower of undistracted focus in a distracted world to produce elite, rare, and durable work.',
    isbn13: '9781455586691',
    languageCode: 'en',
    format: 'hardcover',
    edition: 'Executive Hardcover',
    pageCount: 304,
    publicationDate: '2020-03-12',
    coverImageUrl: 'https://images.unsplash.com/photo-1506880018603-83d5b814b5a6?w=500',
    pricePaise: 44000,
    mrpPaise: 59900,
    publisherId: 3,
    publisherName: 'HarperCollins',
    publisherSlug: 'harpercollins',
    availableQuantity: 12,
    weightGrams: 380,
    weight: '380g',
    authors: [{ id: 5, name: 'Cal Newport', slug: 'cal-newport', authorRole: 'author' }],
    categories: [{ id: 6, name: 'Productivity & Science', slug: 'productivity' }]
  },
  {
    id: 6,
    title: 'Thirukkural with Modern Commentary',
    subtitle: 'திருக்குறள் — எளிய உரை',
    slug: 'thirukkural-commentary',
    description: 'All 1330 sacred couplets categorized into Virtue, Wealth, and Love with clear, illuminating contemporary prose notes.',
    isbn13: '9788184762991',
    languageCode: 'ta',
    format: 'hardcover',
    edition: 'Heritage Gold Foil',
    pageCount: 560,
    publicationDate: '2025-01-01',
    coverImageUrl: 'https://images.unsplash.com/photo-1495446815901-a7297e633e8d?w=500',
    pricePaise: 38000,
    mrpPaise: 48000,
    publisherId: 5,
    publisherName: 'Uyirmmai Pathippagam',
    publisherSlug: 'uyirmmai',
    availableQuantity: 28,
    weightGrams: 1000,
    weight: '1000g',
    authors: [{ id: 6, name: 'Thiruvalluvar', slug: 'thiruvalluvar', authorRole: 'author' }],
    categories: [{ id: 5, name: 'Philosophy & Classics', slug: 'philosophy' }]
  }
];
