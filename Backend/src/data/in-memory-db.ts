import bcrypt from 'bcryptjs';
import { MOCK_BOOKS, MOCK_AUTHORS, MOCK_CATEGORIES, MOCK_PUBLISHERS, MockBook } from './mock-catalog';

export interface InMemoryUser {
  id: number;
  email: string;
  fullName: string;
  passwordHash: string;
  role: 'customer' | 'admin';
  status: 'active' | 'disabled';
  phone?: string | null;
}

export interface InMemoryAddress {
  id: number;
  userId: number;
  recipientName: string;
  phone: string;
  addressLine1: string;
  addressLine2?: string | null;
  locality?: string | null;
  city: string;
  state: string;
  postalCode: string;
  countryCode: string;
  isDefault: boolean;
}

export interface InMemoryCartItem {
  bookId: number;
  quantity: number;
}

export interface InMemoryOrderItem {
  id: number;
  bookId: number;
  title: string;
  isbn13?: string | null;
  pricePaise: number;
  quantity: number;
}

export interface InMemoryOrder {
  id: number;
  orderNumber: string;
  userId: number;
  subtotalPaise: number;
  discountPaise: number;
  shippingPaise: number;
  totalPaise: number;
  paymentMethod: 'razorpay' | 'cod';
  status: 'pending_payment' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  addressSnapshot: InMemoryAddress;
  items: InMemoryOrderItem[];
  createdAt: string;
  trackingNumber?: string;
  carrier?: string;
}

export interface InMemoryCoupon {
  id: number;
  code: string;
  discountType: 'fixed' | 'percent';
  discountValue: number;
  minimumOrderPaise: number;
  maximumDiscountPaise?: number | null;
  usageLimit?: number | null;
  usedCount: number;
  startsAt?: string | null;
  endsAt?: string | null;
  isActive: boolean;
}

export interface InMemoryReview {
  id: number;
  bookId: number;
  userId: number;
  userName: string;
  rating: number;
  title?: string | null;
  body?: string | null;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
}

class InMemoryStore {
  users: InMemoryUser[] = [
    {
      id: 1,
      email: 'admin@bookhaven.in',
      fullName: 'BookHaven Administrator',
      passwordHash: bcrypt.hashSync('Admin-BookHaven-2026!', 10),
      role: 'admin',
      status: 'active',
      phone: '+91 98765 00001'
    },
    {
      id: 2,
      email: 'reader@bookhaven.in',
      fullName: 'Meera Srinivasan',
      passwordHash: bcrypt.hashSync('Reader-BookHaven-2026!', 10),
      role: 'customer',
      status: 'active',
      phone: '+91 98765 43210'
    }
  ];

  addresses: InMemoryAddress[] = [
    {
      id: 1,
      userId: 2,
      recipientName: 'Meera Srinivasan',
      phone: '+91 98765 43210',
      addressLine1: '14, Temple Avenue',
      addressLine2: 'Mylapore',
      locality: 'Near Kapaleeshwarar Temple',
      city: 'Chennai',
      state: 'Tamil Nadu',
      postalCode: '600004',
      countryCode: 'IN',
      isDefault: true
    }
  ];

  carts: Map<number, InMemoryCartItem[]> = new Map();
  wishlists: Map<number, Set<number>> = new Map([[2, new Set([1, 3])]]);

  orders: InMemoryOrder[] = [
    {
      id: 1048,
      orderNumber: 'BH-1048',
      userId: 2,
      subtotalPaise: 58400,
      discountPaise: 0,
      shippingPaise: 0,
      totalPaise: 58400,
      paymentMethod: 'cod',
      status: 'processing',
      addressSnapshot: {
        id: 1,
        userId: 2,
        recipientName: 'Meera Srinivasan',
        phone: '+91 98765 43210',
        addressLine1: '14, Temple Avenue',
        city: 'Chennai',
        state: 'Tamil Nadu',
        postalCode: '600004',
        countryCode: 'IN',
        isDefault: true
      },
      items: [
        { id: 1, bookId: 1, title: 'Ponniyin Selvan — Volume 1: Puthu Vellam', pricePaise: 29900, quantity: 1 },
        { id: 2, bookId: 2, title: 'Oru Puliyamarathin Kathai', pricePaise: 22000, quantity: 1 }
      ],
      createdAt: new Date().toISOString()
    },
    {
      id: 1047,
      orderNumber: 'BH-1047',
      userId: 2,
      subtotalPaise: 89900,
      discountPaise: 0,
      shippingPaise: 0,
      totalPaise: 89900,
      paymentMethod: 'razorpay',
      status: 'shipped',
      addressSnapshot: {
        id: 1,
        userId: 2,
        recipientName: 'Arun Kumar',
        phone: '+91 98765 88990',
        addressLine1: '42, Cathedral Road',
        city: 'Chennai',
        state: 'Tamil Nadu',
        postalCode: '600086',
        countryCode: 'IN',
        isDefault: true
      },
      items: [
        { id: 3, bookId: 3, title: 'The Alchemist', pricePaise: 29900, quantity: 1 },
        { id: 4, bookId: 4, title: 'Sapiens: A Brief History of Humankind', pricePaise: 49900, quantity: 1 }
      ],
      createdAt: new Date(Date.now() - 86400000).toISOString()
    }
  ];

  coupons: InMemoryCoupon[] = [
    { id: 1, code: 'BOOKS10', discountType: 'percent', discountValue: 10, minimumOrderPaise: 29900, usageLimit: 500, usedCount: 142, isActive: true },
    { id: 2, code: 'TAMIL20', discountType: 'percent', discountValue: 20, minimumOrderPaise: 49900, usageLimit: 200, usedCount: 88, isActive: true },
    { id: 3, code: 'CHOLA25', discountType: 'percent', discountValue: 25, minimumOrderPaise: 59900, usageLimit: 100, usedCount: 54, isActive: true }
  ];

  reviews: InMemoryReview[] = [
    {
      id: 1,
      bookId: 1,
      userId: 2,
      userName: 'Sundaram K.',
      rating: 5,
      title: 'A Collector Edition',
      body: 'Pristine packaging and crisp Tamil font. A collector edition.',
      status: 'approved',
      createdAt: new Date().toISOString()
    },
    {
      id: 2,
      bookId: 2,
      userId: 2,
      userName: 'Geetha R.',
      rating: 5,
      title: 'Realistic Tamil fiction',
      body: 'One of the best realistic novels ever written in Tamil.',
      status: 'pending',
      createdAt: new Date().toISOString()
    }
  ];

  auditLogs: Array<{ id: number; actorUserId: number; method: string; path: string; responseStatus: number; createdAt: string }> = [];

  // Helper method to check if DB is down
  isDbError(err: any): boolean {
    return !err || err.code === 'ECONNREFUSED' || err.code === 'ETIMEDOUT' || err.code === 'ENOTFOUND' || err.code === 'PROTOCOL_CONNECTION_LOST';
  }
}

export const inMemoryDb = new InMemoryStore();
