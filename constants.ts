
import { Currency, InvoiceStatus, Seller, Settings, Invoice } from './types';

export const CURRENCIES: Currency[] = [
  { code: 'USD', name: 'United States Dollar', symbol: '$' },
  { code: 'EUR', name: 'Euro', symbol: '€' },
  { code: 'JPY', name: 'Japanese Yen', symbol: '¥' },
  { code: 'GBP', name: 'British Pound Sterling', symbol: '£' },
  // African Currencies
  { code: 'ZAR', name: 'South African Rand', symbol: 'R' },
  { code: 'NGN', name: 'Nigerian Naira', symbol: '₦' },
  { code: 'KES', name: 'Kenyan Shilling', symbol: 'KSh' },
  { code: 'EGP', name: 'Egyptian Pound', symbol: 'E£' },
  { code: 'XOF', name: 'West African CFA franc', symbol: 'CFA' },
  { code: 'GHS', name: 'Ghanaian Cedi', symbol: 'GH₵' },
  { code: 'TZS', name: 'Tanzanian Shilling', symbol: 'TSh' },
  { code: 'UGX', name: 'Ugandan Shilling', symbol: 'USh' },
  { code: 'MAD', name: 'Moroccan Dirham', symbol: 'MAD' },
  { code: 'CDF', name: 'Congolese Franc', symbol: 'FC' },
  { code: 'ETB', name: 'Ethiopian Birr', symbol: 'Br' },
  { code: 'AOA', name: 'Angolan Kwanza', symbol: 'Kz' },
  { code: 'ZMW', name: 'Zambian Kwacha', symbol: 'ZK' },
  { code: 'BWP', name: 'Botswana Pula', symbol: 'P' },
  { code: 'RWF', name: 'Rwandan Franc', symbol: 'R₣' },
  { code: 'MZN', name: 'Mozambican Metical', symbol: 'MT' },
  // Other major currencies
  { code: 'AUD', name: 'Australian Dollar', symbol: 'A$' },
  { code: 'CAD', name: 'Canadian Dollar', symbol: 'C$' },
  { code: 'CHF', name: 'Swiss Franc', symbol: 'CHF' },
  { code: 'CNY', name: 'Chinese Yuan', symbol: '¥' },
  { code: 'HKD', name: 'Hong Kong Dollar', symbol: 'HK$' },
  { code: 'INR', name: 'Indian Rupee', symbol: '₹' },
  { code: 'KRW', name: 'South Korean Won', symbol: '₩' },
  { code: 'MXN', name: 'Mexican Peso', symbol: '$' },
  { code: 'NZD', name: 'New Zealand Dollar', symbol: 'NZ$' },
  { code: 'RUB', name: 'Russian Ruble', symbol: '₽' },
  { code: 'SGD', name: 'Singapore Dollar', symbol: 'S$' },
];

export const DEFAULT_SELLER: Seller = {
  name: 'Your Company Name',
  address: '123 Business Rd, Suite 100, City, State 12345',
  contact: 'contact@yourcompany.com | 555-123-4567',
};

export const DEFAULT_SETTINGS: Settings = {
  theme: 'light',
  currency: CURRENCIES[0],
  logo: null,
  defaultSeller: DEFAULT_SELLER,
  accentColor: '#3b82f6', // blue-500
};

// FIX: Added 'Invoice' to the import statement above to resolve 'Cannot find name' error.
export const getNewInvoice = (seller: Seller): Omit<Invoice, 'id'> => ({
  invoiceNumber: `INV-${Date.now()}`,
  issueDate: new Date().toISOString().split('T')[0],
  dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
  seller: { ...seller },
  client: {
    name: '',
    address: '',
    contact: '',
  },
  items: [
    { id: `item-${Date.now()}`, description: '', quantity: 1, unitPrice: 0 }
  ],
  notes: 'Thank you for your business.',
  taxRate: 0,
  discount: { type: 'percentage', value: 0 },
  status: InvoiceStatus.Draft,
});
