const bearer = [{ bearerAuth: [] }];
const jsonBody = (schema: Record<string, unknown>) => ({
  required: true,
  content: { 'application/json': { schema } }
});
const idParam = { name: 'id', in: 'path', required: true, schema: { type: 'integer', minimum: 1 } };
const errorResponse = {
  description: 'API error',
  content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } }
};

/** OpenAPI contract for the HTTP API. Keep this spec in sync with routes. */
export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Raga Books API',
    version: '1.0.0',
    description: 'Storefront, customer account, order, and admin APIs. Prices are integer paise. Get an access token from POST /auth/login; never use JWT_SECRET as a bearer token.'
  },
  servers: [{ url: '/api/v1', description: 'Current API origin' }],
  tags: [
    { name: 'Auth' }, { name: 'Storefront' }, { name: 'Account' }, { name: 'Cart and orders' },
    { name: 'Payments' }, { name: 'Reviews' }, { name: 'Admin' }
  ],
  paths: {
    '/auth/register': { post: { tags: ['Auth'], summary: 'Register a customer account', requestBody: jsonBody({ $ref: '#/components/schemas/RegisterRequest' }), responses: { '201': { description: 'Customer created; returns user and accessToken' }, '409': { description: 'Email already exists' }, default: errorResponse } } },
    '/auth/login': { post: { tags: ['Auth'], summary: 'Sign in and get an access token; sets an HttpOnly refresh cookie', requestBody: jsonBody({ $ref: '#/components/schemas/LoginRequest' }), responses: { '200': { description: 'Returns user and accessToken and sets a refresh cookie' }, '401': { description: 'Invalid credentials' }, default: errorResponse } } },
    '/auth/refresh': { post: { tags: ['Auth'], summary: 'Refresh the access token using the HttpOnly refresh cookie', responses: { '200': { description: 'Returns a new access token and rotates the refresh cookie' }, '401': { description: 'Refresh session expired' }, default: errorResponse } } },
    '/auth/logout': { post: { tags: ['Auth'], summary: 'Clear the refresh session cookie', responses: { '204': { description: 'Signed out' } } } },
    '/auth/me': { get: { tags: ['Auth'], summary: 'Get the signed-in user', security: bearer, responses: { '200': { description: 'User profile' }, '401': errorResponse } } },
    '/storefront/settings': { get: { tags: ['Storefront'], summary: 'Read public store contact and shipping settings', responses: { '200': { description: 'Store settings; freeShipThresholdPaise is in paise' } } } },
    '/storefront/shelves': { get: { tags: ['Storefront'], summary: 'List enabled homepage shelves', responses: { '200': { description: 'Enabled shelf configuration' } } } },
    '/book-facets': { get: { tags: ['Storefront'], summary: 'List languages used by active books', responses: { '200': { description: 'Distinct active book languages' } } } },
    '/books': { get: { tags: ['Storefront'], summary: 'Search and list active books', parameters: [
      { name: 'q', in: 'query', description: 'Search title, subtitle, description, ISBN, author, translator, publisher, category/subject, edition, format, language code, page count, or publication year.', schema: { type: 'string' } },
      { name: 'language', in: 'query', description: 'ISO code (ta) or common language name (Tamil).', schema: { type: 'string' } },
      { name: 'publisher', in: 'query', description: 'Publisher slug or exact name.', schema: { type: 'string' } },
      { name: 'author', in: 'query', description: 'Author slug or exact name.', schema: { type: 'string' } },
      { name: 'category', in: 'query', description: 'Category slug or exact name.', schema: { type: 'string' } },
      { name: 'subject', in: 'query', description: 'Subject slug or exact name; can be combined with category.', schema: { type: 'string' } },
      { name: 'minPrice', in: 'query', description: 'Paise', schema: { type: 'integer' } }, { name: 'maxPrice', in: 'query', description: 'Paise', schema: { type: 'integer' } },
      { name: 'inStock', in: 'query', schema: { type: 'boolean' } }, { name: 'sort', in: 'query', schema: { type: 'string', enum: ['newest', 'price_asc', 'price_desc', 'title'] } },
      { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } }, { name: 'limit', in: 'query', schema: { type: 'integer', default: 24, maximum: 100 } }
    ], responses: { '200': { description: 'Books and pagination' }, default: errorResponse } } },
    '/books/{slug}': { get: { tags: ['Storefront'], summary: 'Get book details', parameters: [{ name: 'slug', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'Book detail' }, '404': errorResponse } } },
    '/publishers': { get: { tags: ['Storefront'], summary: 'List publishers', responses: { '200': { description: 'Publisher list' } } } },
    '/publishers/{slug}': { get: { tags: ['Storefront'], summary: 'Get publisher details', parameters: [{ name: 'slug', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'Publisher detail' }, '404': errorResponse } } },
    '/publishers/{slug}/books': { get: { tags: ['Storefront'], summary: 'List a publisher’s books', parameters: [{ name: 'slug', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'Book list' } } } },
    '/authors': { get: { tags: ['Storefront'], summary: 'List authors', responses: { '200': { description: 'Author list' } } } },
    '/authors/{slug}': { get: { tags: ['Storefront'], summary: 'Get author details and books', parameters: [{ name: 'slug', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'Author detail' }, '404': errorResponse } } },
    '/categories': { get: { tags: ['Storefront'], summary: 'List active categories', responses: { '200': { description: 'Category list' } } } },
    '/categories/{slug}/books': { get: { tags: ['Storefront'], summary: 'List books in a category', parameters: [{ name: 'slug', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'Book list' } } } },
    '/hero-slides': { get: { tags: ['Storefront'], summary: 'Get homepage hero slides', responses: { '200': { description: 'Slides ordered for display' } } } },
    '/account/addresses': {
      get: { tags: ['Account'], summary: 'List own addresses', security: bearer, responses: { '200': { description: 'Address list' }, '401': errorResponse } },
      post: { tags: ['Account'], summary: 'Create an address', security: bearer, requestBody: jsonBody({ $ref: '#/components/schemas/AddressInput' }), responses: { '201': { description: 'Address created' }, default: errorResponse } }
    },
    '/account/addresses/{id}': {
      patch: { tags: ['Account'], summary: 'Update an address', security: bearer, parameters: [idParam], requestBody: jsonBody({ $ref: '#/components/schemas/AddressInput' }), responses: { '200': { description: 'Address updated' }, default: errorResponse } },
      delete: { tags: ['Account'], summary: 'Delete an address', security: bearer, parameters: [idParam], responses: { '200': { description: 'Address deleted' }, default: errorResponse } }
    },
    '/account/addresses/{id}/default': { post: { tags: ['Account'], summary: 'Set default address', security: bearer, parameters: [idParam], responses: { '200': { description: 'Default address updated' }, default: errorResponse } } },
    '/account/wishlist': { get: { tags: ['Account'], summary: 'List wishlist', security: bearer, responses: { '200': { description: 'Wishlist' } } } },
    '/account/wishlist/{bookId}': {
      post: { tags: ['Account'], summary: 'Add book to wishlist', security: bearer, parameters: [{ name: 'bookId', in: 'path', required: true, schema: { type: 'integer' } }], responses: { '201': { description: 'Added' }, default: errorResponse } },
      delete: { tags: ['Account'], summary: 'Remove book from wishlist', security: bearer, parameters: [{ name: 'bookId', in: 'path', required: true, schema: { type: 'integer' } }], responses: { '200': { description: 'Removed' }, default: errorResponse } }
    },
    '/cart': { get: { tags: ['Cart and orders'], summary: 'Get own cart', security: bearer, responses: { '200': { description: 'Cart and subtotal in paise' }, default: errorResponse } } },
    '/cart/items': { post: { tags: ['Cart and orders'], summary: 'Add item to cart', security: bearer, requestBody: jsonBody({ type: 'object', required: ['bookId', 'quantity'], properties: { bookId: { type: 'integer' }, quantity: { type: 'integer', minimum: 1 } } }), responses: { '200': { description: 'Updated cart' }, default: errorResponse } } },
    '/cart/items/{bookId}': {
      patch: { tags: ['Cart and orders'], summary: 'Change cart item quantity', security: bearer, parameters: [{ name: 'bookId', in: 'path', required: true, schema: { type: 'integer' } }], requestBody: jsonBody({ type: 'object', required: ['quantity'], properties: { quantity: { type: 'integer', minimum: 1 } } }), responses: { '200': { description: 'Updated cart' }, default: errorResponse } },
      delete: { tags: ['Cart and orders'], summary: 'Remove cart item', security: bearer, parameters: [{ name: 'bookId', in: 'path', required: true, schema: { type: 'integer' } }], responses: { '200': { description: 'Updated cart' }, default: errorResponse } }
    },
    '/orders': {
      get: { tags: ['Cart and orders'], summary: 'List own orders', security: bearer, responses: { '200': { description: 'Order list' }, default: errorResponse } },
      post: { tags: ['Cart and orders'], summary: 'Checkout', security: bearer, requestBody: jsonBody({ $ref: '#/components/schemas/CheckoutRequest' }), responses: { '201': { description: 'Order created' }, default: errorResponse } }
    },
    '/orders/{id}': { get: { tags: ['Cart and orders'], summary: 'Get own order details', security: bearer, parameters: [idParam], responses: { '200': { description: 'Order detail and items' }, default: errorResponse } } },
    '/orders/{id}/cancel': { post: { tags: ['Cart and orders'], summary: 'Cancel eligible own order', security: bearer, parameters: [idParam], responses: { '200': { description: 'Order cancelled' }, default: errorResponse } } },
    '/payments/razorpay/order': { post: { tags: ['Payments'], summary: 'Create or reuse Razorpay payment order', security: bearer, requestBody: jsonBody({ type: 'object', required: ['orderId'], properties: { orderId: { type: 'integer' } } }), responses: { '200': { description: 'Razorpay checkout details' }, default: errorResponse } } },
    '/payments/razorpay/webhook': { post: { tags: ['Payments'], summary: 'Razorpay signed webhook (provider only)', description: 'Configure payment.captured and payment.failed events. Signature verification is required.', responses: { '200': { description: 'Webhook accepted' }, default: errorResponse } } },
    '/books/{bookId}/reviews': {
      get: { tags: ['Reviews'], summary: 'List approved reviews', parameters: [{ name: 'bookId', in: 'path', required: true, schema: { type: 'integer' } }], responses: { '200': { description: 'Review list' } } },
      post: { tags: ['Reviews'], summary: 'Submit review for moderation', security: bearer, parameters: [{ name: 'bookId', in: 'path', required: true, schema: { type: 'integer' } }], requestBody: jsonBody({ type: 'object', required: ['rating'], properties: { rating: { type: 'integer', minimum: 1, maximum: 5 }, title: { type: 'string' }, body: { type: 'string' } } }), responses: { '201': { description: 'Review queued' }, default: errorResponse } }
    },
    '/admin/dashboard': { get: { tags: ['Admin'], summary: 'Get admin metrics', security: bearer, responses: { '200': { description: 'Order, sales, book and low-stock totals' }, default: errorResponse } } },
    '/admin/audit-logs': { get: { tags: ['Admin'], summary: 'List admin audit entries', security: bearer, parameters: [{ name: 'limit', in: 'query', schema: { type: 'integer', default: 100, maximum: 500 } }], responses: { '200': { description: 'Audit log list' }, default: errorResponse } } },
    '/admin/books': {
      get: { tags: ['Admin'], summary: 'List all books including drafts', security: bearer, parameters: [{ name: 'page', in: 'query', schema: { type: 'integer', default: 1 } }, { name: 'limit', in: 'query', schema: { type: 'integer', default: 50, maximum: 100 } }], responses: { '200': { description: 'Book list and pagination' }, default: errorResponse } },
      post: { tags: ['Admin'], summary: 'Create a book', security: bearer, requestBody: jsonBody({ $ref: '#/components/schemas/BookInput' }), responses: { '201': { description: 'Book created' }, default: errorResponse } }
    },
    '/admin/customers': { get: { tags: ['Admin'], summary: 'Search and list customers with lifetime order totals', security: bearer, parameters: [
      { name: 'q', in: 'query', schema: { type: 'string' } }, { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
      { name: 'limit', in: 'query', schema: { type: 'integer', default: 50, maximum: 100 } }
    ], responses: { '200': { description: 'Customer list and pagination' }, default: errorResponse } } },
    '/admin/books/import': { post: { tags: ['Admin'], summary: 'Import 1–500 books from CSV', description: 'Send raw CSV text. Required headers: title,slug,languageCode,pricePaise,stockQuantity. Optional: isbn13,format,description,coverImageUrl,mrpPaise,publisherSlug.', security: bearer, requestBody: { required: true, content: { 'text/csv': { schema: { type: 'string', example: 'title,slug,languageCode,pricePaise,stockQuantity\nSample Book,sample-book,en,29900,10' } } } }, responses: { '201': { description: 'Imported count' }, default: errorResponse } } },
    '/admin/books/{id}': { patch: { tags: ['Admin'], summary: 'Update book fields and author/category links', security: bearer, parameters: [idParam], requestBody: jsonBody({ $ref: '#/components/schemas/BookPatch' }), responses: { '200': { description: 'Book updated' }, default: errorResponse } } },
    '/admin/books/{id}/inventory': { put: { tags: ['Admin'], summary: 'Set on-hand stock', security: bearer, parameters: [idParam], requestBody: jsonBody({ type: 'object', required: ['quantityOnHand'], properties: { quantityOnHand: { type: 'integer', minimum: 0, maximum: 1000000 } } }), responses: { '200': { description: 'Inventory updated' }, default: errorResponse } } },
    '/admin/publishers': {
      get: { tags: ['Admin'], summary: 'List publishers', security: bearer, responses: { '200': { description: 'Publisher list' } } },
      post: { tags: ['Admin'], summary: 'Create publisher', security: bearer, requestBody: jsonBody({ $ref: '#/components/schemas/PublisherInput' }), responses: { '201': { description: 'Publisher created' }, default: errorResponse } }
    },
    '/admin/publishers/{id}': { patch: { tags: ['Admin'], summary: 'Update publisher', security: bearer, parameters: [idParam], requestBody: jsonBody({ $ref: '#/components/schemas/PublisherPatch' }), responses: { '200': { description: 'Publisher updated' }, default: errorResponse } } },
    '/admin/authors': {
      get: { tags: ['Admin'], summary: 'List authors', security: bearer, responses: { '200': { description: 'Author list' } } },
      post: { tags: ['Admin'], summary: 'Create author', security: bearer, requestBody: jsonBody({ $ref: '#/components/schemas/AuthorInput' }), responses: { '201': { description: 'Author created' }, default: errorResponse } }
    },
    '/admin/authors/{id}': { patch: { tags: ['Admin'], summary: 'Update author', security: bearer, parameters: [idParam], requestBody: jsonBody({ $ref: '#/components/schemas/AuthorPatch' }), responses: { '200': { description: 'Author updated' }, default: errorResponse } } },
    '/admin/categories': {
      get: { tags: ['Admin'], summary: 'List categories', security: bearer, responses: { '200': { description: 'Category list' } } },
      post: { tags: ['Admin'], summary: 'Create category', security: bearer, requestBody: jsonBody({ $ref: '#/components/schemas/CategoryInput' }), responses: { '201': { description: 'Category created' }, default: errorResponse } }
    },
    '/admin/categories/{id}': { patch: { tags: ['Admin'], summary: 'Update category', security: bearer, parameters: [idParam], requestBody: jsonBody({ $ref: '#/components/schemas/CategoryPatch' }), responses: { '200': { description: 'Category updated' }, default: errorResponse } } },
    '/admin/coupons': {
      get: { tags: ['Admin'], summary: 'List coupons', security: bearer, responses: { '200': { description: 'Coupon list' } } },
      post: { tags: ['Admin'], summary: 'Create coupon', security: bearer, requestBody: jsonBody({ $ref: '#/components/schemas/CouponInput' }), responses: { '201': { description: 'Coupon created' }, default: errorResponse } }
    },
    '/admin/coupons/{id}/status': { patch: { tags: ['Admin'], summary: 'Enable or disable coupon', security: bearer, parameters: [idParam], requestBody: jsonBody({ type: 'object', required: ['isActive'], properties: { isActive: { type: 'boolean' } } }), responses: { '200': { description: 'Coupon status updated' }, default: errorResponse } } },
    '/admin/orders': { get: { tags: ['Admin'], summary: 'List orders', security: bearer, parameters: [{ name: 'status', in: 'query', schema: { type: 'string' } }], responses: { '200': { description: 'Order list' }, default: errorResponse } } },
    '/admin/orders/{id}': { get: { tags: ['Admin'], summary: 'Get order detail and items', security: bearer, parameters: [idParam], responses: { '200': { description: 'Order detail' }, default: errorResponse } } },
    '/admin/orders/{id}/status': { patch: { tags: ['Admin'], summary: 'Update order and shipment status', security: bearer, parameters: [idParam], requestBody: jsonBody({ $ref: '#/components/schemas/OrderStatusInput' }), responses: { '200': { description: 'Order and shipment updated' }, default: errorResponse } } },
    '/admin/reviews/pending': { get: { tags: ['Admin'], summary: 'List reviews awaiting moderation', security: bearer, responses: { '200': { description: 'Pending review list' }, default: errorResponse } } },
    '/admin/reviews/{id}': { patch: { tags: ['Admin'], summary: 'Approve or reject pending review', security: bearer, parameters: [idParam], requestBody: jsonBody({ type: 'object', required: ['status'], properties: { status: { type: 'string', enum: ['approved', 'rejected'] } } }), responses: { '200': { description: 'Review moderated' }, default: errorResponse } } },
    '/admin/hero-slides': {
      get: { tags: ['Admin'], summary: 'List hero slides', security: bearer, responses: { '200': { description: 'Slides and maxSlides' }, default: errorResponse } },
      post: { tags: ['Admin'], summary: 'Create hero slide', security: bearer, requestBody: jsonBody({ $ref: '#/components/schemas/HeroSlideInput' }), responses: { '201': { description: 'Slide created' }, default: errorResponse } }
    },
    '/admin/hero-slides/{id}': {
      put: { tags: ['Admin'], summary: 'Replace hero slide fields', security: bearer, parameters: [idParam], requestBody: jsonBody({ $ref: '#/components/schemas/HeroSlideInput' }), responses: { '200': { description: 'Slide updated' }, default: errorResponse } },
      delete: { tags: ['Admin'], summary: 'Delete hero slide', security: bearer, parameters: [idParam], responses: { '200': { description: 'Slide deleted' }, default: errorResponse } }
    },
    '/admin/cms': {
      get: { tags: ['Admin'], summary: 'Read CMS store settings', security: bearer, responses: { '200': { description: 'Settings; freeShipThresholdPaise uses paise' }, default: errorResponse } },
      put: { tags: ['Admin'], summary: 'Save CMS store settings', security: bearer, requestBody: jsonBody({ $ref: '#/components/schemas/CmsSettingsInput' }), responses: { '200': { description: 'Settings saved' }, default: errorResponse } }
    },
    '/admin/shelves': { get: { tags: ['Admin'], summary: 'List homepage shelf configuration', security: bearer, responses: { '200': { description: 'Shelf list' }, default: errorResponse } } },
    '/admin/shelves/{id}': { patch: { tags: ['Admin'], summary: 'Set shelf visibility', security: bearer, parameters: [idParam], requestBody: jsonBody({ type: 'object', required: ['isEnabled'], properties: { isEnabled: { type: 'boolean' } } }), responses: { '200': { description: 'Shelf updated' }, default: errorResponse } } }
  },
  components: {
    securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT', description: 'Use accessToken returned by POST /auth/login. Do not use JWT_SECRET here.' } },
    schemas: {
      Error: { type: 'object', properties: { error: { type: 'object', properties: { code: { type: 'string' }, message: { type: 'string' } } } } },
      RegisterRequest: { type: 'object', required: ['fullName', 'email', 'password'], properties: { fullName: { type: 'string', minLength: 2, maxLength: 160 }, email: { type: 'string', format: 'email' }, password: { type: 'string', minLength: 6, maxLength: 128 } }, example: { fullName: 'Reader Name', email: 'reader@example.com', password: 'example-password' } },
      LoginRequest: { type: 'object', required: ['email', 'password'], properties: { email: { type: 'string', format: 'email' }, password: { type: 'string' } }, example: { email: 'admin@example.com', password: 'your-password' } },
      AddressInput: { type: 'object', required: ['recipientName', 'phone', 'addressLine1', 'city', 'state', 'postalCode'], properties: { recipientName: { type: 'string' }, phone: { type: 'string' }, addressLine1: { type: 'string' }, addressLine2: { type: 'string', nullable: true }, locality: { type: 'string', nullable: true }, city: { type: 'string' }, state: { type: 'string' }, postalCode: { type: 'string' }, countryCode: { type: 'string', default: 'IN' }, isDefault: { type: 'boolean' } } },
      CheckoutRequest: { type: 'object', required: ['addressId', 'paymentMethod'], properties: { addressId: { type: 'integer' }, paymentMethod: { type: 'string', enum: ['cod', 'razorpay'] }, couponCode: { type: 'string' } }, example: { addressId: 1, paymentMethod: 'cod', couponCode: 'WELCOME10' } },
      BookInput: { type: 'object', required: ['publisherId', 'title', 'slug', 'languageCode', 'pricePaise', 'authorIds', 'categoryIds'], properties: { publisherId: { type: 'integer', minimum: 1 }, title: { type: 'string' }, subtitle: { type: 'string', nullable: true }, slug: { type: 'string' }, description: { type: 'string', nullable: true }, isbn13: { type: 'string', nullable: true }, languageCode: { type: 'string', description: 'ISO language code, for example ta or en' }, format: { type: 'string', enum: ['paperback', 'hardcover'] }, edition: { type: 'string', nullable: true }, pageCount: { type: 'integer', nullable: true }, publicationDate: { type: 'string', format: 'date', nullable: true }, publicationYear: { type: 'integer', nullable: true, description: 'Publication year; when supplied, stored as January 1 of that year' }, coverImageUrl: { type: 'string', format: 'uri', nullable: true }, pricePaise: { type: 'integer', description: 'Integer paise' }, mrpPaise: { type: 'integer', nullable: true }, stockQuantity: { type: 'integer', minimum: 0, default: 0 }, status: { type: 'string', enum: ['draft', 'active', 'archived'] }, authorIds: { type: 'array', items: { type: 'integer' } }, translatorIds: { type: 'array', items: { type: 'integer' } }, categoryIds: { type: 'array', items: { type: 'integer' } } } },
      BookPatch: { type: 'object', description: 'Any subset of BookInput properties; supplied authorIds, translatorIds, or categoryIds replace only links of that type.', properties: { title: { type: 'string' }, slug: { type: 'string' }, languageCode: { type: 'string' }, pricePaise: { type: 'integer' }, mrpPaise: { type: 'integer', nullable: true }, publicationDate: { type: 'string', format: 'date', nullable: true }, publicationYear: { type: 'integer', nullable: true }, status: { type: 'string', enum: ['draft', 'active', 'archived'] }, authorIds: { type: 'array', items: { type: 'integer' } }, translatorIds: { type: 'array', items: { type: 'integer' } }, categoryIds: { type: 'array', items: { type: 'integer' } } } },
      PublisherInput: { type: 'object', required: ['name', 'slug'], properties: { name: { type: 'string' }, slug: { type: 'string' }, description: { type: 'string', nullable: true }, logoUrl: { type: 'string', format: 'uri', nullable: true }, websiteUrl: { type: 'string', format: 'uri', nullable: true }, status: { type: 'string', enum: ['active', 'inactive'] } } },
      PublisherPatch: { type: 'object', properties: { name: { type: 'string' }, slug: { type: 'string' }, description: { type: 'string', nullable: true }, logoUrl: { type: 'string', format: 'uri', nullable: true }, websiteUrl: { type: 'string', format: 'uri', nullable: true }, status: { type: 'string', enum: ['active', 'inactive'] } } },
      AuthorInput: { type: 'object', required: ['name', 'slug'], properties: { name: { type: 'string' }, slug: { type: 'string' }, biography: { type: 'string', nullable: true } } },
      AuthorPatch: { type: 'object', properties: { name: { type: 'string' }, slug: { type: 'string' }, biography: { type: 'string', nullable: true } } },
      CategoryInput: { type: 'object', required: ['name', 'slug'], properties: { parentId: { type: 'integer', nullable: true }, name: { type: 'string' }, slug: { type: 'string' }, description: { type: 'string', nullable: true }, sortOrder: { type: 'integer' }, isActive: { type: 'boolean' } } },
      CategoryPatch: { type: 'object', properties: { parentId: { type: 'integer', nullable: true }, name: { type: 'string' }, slug: { type: 'string' }, description: { type: 'string', nullable: true }, sortOrder: { type: 'integer' }, isActive: { type: 'boolean' } } },
      CouponInput: { type: 'object', required: ['code', 'discountType', 'discountValue'], properties: { code: { type: 'string' }, discountType: { type: 'string', enum: ['fixed', 'percent'] }, discountValue: { type: 'integer', description: 'Paise for fixed discounts; percent integer for percent type' }, minimumOrderPaise: { type: 'integer', default: 0 }, maximumDiscountPaise: { type: 'integer', nullable: true }, startsAt: { type: 'string', format: 'date-time', nullable: true }, endsAt: { type: 'string', format: 'date-time', nullable: true }, usageLimit: { type: 'integer', nullable: true } } },
      OrderStatusInput: { type: 'object', required: ['status'], properties: { status: { type: 'string', enum: ['processing', 'shipped', 'delivered', 'cancelled'] }, carrier: { type: 'string' }, trackingNumber: { type: 'string' }, trackingUrl: { type: 'string', format: 'uri' } } },
      HeroSlideInput: { type: 'object', required: ['bookId', 'heading', 'ctaLabel', 'theme'], properties: { bookId: { type: 'integer' }, heading: { type: 'string', minLength: 2, maxLength: 200 }, subheading: { type: 'string', maxLength: 260, nullable: true }, description: { type: 'string', maxLength: 1000, nullable: true }, ctaLabel: { type: 'string', maxLength: 80 }, theme: { type: 'string', enum: ['chola', 'world', 'kids'] }, sortOrder: { type: 'integer', minimum: 1, maximum: 5 } } },
      CmsSettingsInput: { type: 'object', required: ['address', 'whatsapp', 'supportHours', 'freeShipThresholdPaise'], properties: { address: { type: 'string', maxLength: 2000 }, whatsapp: { type: 'string', maxLength: 40 }, supportHours: { type: 'string', maxLength: 500 }, freeShipThresholdPaise: { type: 'integer', description: 'Integer paise; ₹2000 is 200000' } } }
    }
  }
} as const;
