
export interface Seller {
  name: string;
  address: string;
  contact: string;
}

export interface Client {
  name: string;
  address: string;
  contact: string;
}

export interface LineItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
}

export enum InvoiceStatus {
  Draft = 'draft',
  Finalized = 'finalized',
  Paid = 'paid',
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  issueDate: string;
  dueDate: string;
  seller: Seller;
  client: Client;
  items: LineItem[];
  notes: string;
  taxRate: number; // as a percentage, e.g., 10 for 10%
  discount: {
    type: 'percentage' | 'fixed';
    value: number;
  };
  status: InvoiceStatus;
}

export interface Currency {
    code: string;
    name: string;
    symbol: string;
}

export interface Settings {
  theme: 'light' | 'dark';
  currency: Currency;
  logo: string | null; // base64 string
  defaultSeller: Seller;
  accentColor: string;
}

export type View = 'list' | 'editor' | 'settings';
