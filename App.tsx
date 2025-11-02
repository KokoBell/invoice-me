
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Invoice, Settings, LineItem, View, InvoiceStatus, Client, Seller } from './types';
import { CURRENCIES, getNewInvoice } from './constants';
import * as db from './services/db';
import { generateInvoicePDF } from './services/pdfGenerator';

// --- Reusable UI Components ---
const Button: React.FC<{
  onClick: () => void;
  children: React.ReactNode;
  variant?: 'primary' | 'secondary' | 'danger';
  className?: string;
}> = ({ onClick, children, variant = 'primary', className = '' }) => {
  const baseClasses = 'px-4 py-2 rounded-md font-semibold focus:outline-none focus:ring-2 focus:ring-offset-2 transition-colors duration-200';
  const variantClasses = {
    primary: 'bg-primary-600 text-white hover:bg-primary-700 focus:ring-primary-500',
    secondary: 'bg-gray-200 text-gray-800 hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600 focus:ring-gray-500',
    danger: 'bg-red-600 text-white hover:bg-red-700 focus:ring-red-500',
  };
  return (
    <button onClick={onClick} className={`${baseClasses} ${variantClasses[variant]} ${className}`}>
      {children}
    </button>
  );
};

const Input: React.FC<React.InputHTMLAttributes<HTMLInputElement>> = (props) => {
  return (
    <input
      {...props}
      className={`w-full px-3 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500 ${props.className}`}
    />
  );
};

const Textarea: React.FC<React.TextareaHTMLAttributes<HTMLTextAreaElement>> = (props) => {
  return (
    <textarea
      {...props}
      className={`w-full px-3 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500 ${props.className}`}
    />
  );
};

const Card: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
  <div className={`bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 ${className}`}>
    {children}
  </div>
);

const InvoiceStatusBadge: React.FC<{ status: InvoiceStatus }> = ({ status }) => {
  const statusInfo = {
    [InvoiceStatus.Draft]: { text: 'Draft', color: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300' },
    [InvoiceStatus.Finalized]: { text: 'Finalized', color: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300' },
    [InvoiceStatus.Paid]: { text: 'Paid', color: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300' },
  };
  const { text, color } = statusInfo[status];
  return <span className={`px-2 py-1 text-xs font-medium rounded-full ${color}`}>{text}</span>;
};


// --- Main App Component ---
export default function App() {
  const [view, setView] = useState<View>('list');
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [currentInvoiceId, setCurrentInvoiceId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<InvoiceStatus | 'all'>('all');

  useEffect(() => {
    const loadInitialData = async () => {
      try {
        const [loadedInvoices, loadedSettings] = await Promise.all([
          db.getAllInvoices(),
          db.getSettings(),
        ]);
        setInvoices(loadedInvoices);
        setSettings(loadedSettings);
      } catch (error) {
        console.error("Failed to load data from IndexedDB", error);
      } finally {
        setIsLoading(false);
      }
    };
    loadInitialData();
  }, []);

  useEffect(() => {
    if (settings) {
      if (settings.theme === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    }
  }, [settings]);

  const handleCreateInvoice = () => {
    if (!settings) return;
    const newInvoiceData = getNewInvoice(settings.defaultSeller);
    const newInvoice: Invoice = {
      ...newInvoiceData,
      id: `invoice-${Date.now()}`,
    };
    db.addInvoice(newInvoice).then(id => {
      setInvoices(prev => [newInvoice, ...prev]);
      setCurrentInvoiceId(id);
      setView('editor');
    });
  };

  const handleEditInvoice = (id: string) => {
    setCurrentInvoiceId(id);
    setView('editor');
  };

  const handleDeleteInvoice = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this invoice?')) {
        await db.deleteInvoice(id);
        setInvoices(invoices.filter(inv => inv.id !== id));
    }
  };

  const handleSaveInvoice = async (invoice: Invoice) => {
    await db.updateInvoice(invoice);
    setInvoices(invoices.map(inv => inv.id === invoice.id ? invoice : inv));
    setView('list');
    setCurrentInvoiceId(null);
  };
  
  const handleExportInvoice = async (id: string) => {
      const invoice = invoices.find(inv => inv.id === id);
      if(invoice && settings) {
          generateInvoicePDF(invoice, settings);
      }
  };

  const handleSaveSettings = async (newSettings: Settings) => {
    await db.saveSettings(newSettings);
    setSettings(newSettings);
    setView('list');
  };
  
  const filteredInvoices = useMemo(() => {
    return invoices
      .filter(invoice => {
        const searchLower = searchTerm.toLowerCase();
        return (
          invoice.invoiceNumber.toLowerCase().includes(searchLower) ||
          invoice.client.name.toLowerCase().includes(searchLower)
        );
      })
      .filter(invoice => filterStatus === 'all' || invoice.status === filterStatus)
      .sort((a, b) => new Date(b.issueDate).getTime() - new Date(a.issueDate).getTime());
  }, [invoices, searchTerm, filterStatus]);
  

  if (isLoading || !settings) {
    return (
      <div className="flex items-center justify-center min-h-screen text-gray-600 dark:text-gray-300">
        Loading...
      </div>
    );
  }

  const currentInvoice = currentInvoiceId ? invoices.find(inv => inv.id === currentInvoiceId) : null;

  return (
    <div className="min-h-screen text-gray-900 dark:text-gray-100">
      <header className="bg-white dark:bg-gray-800 shadow-md p-4 flex justify-between items-center sticky top-0 z-10">
        <h1 className="text-2xl font-bold text-primary-600">InvoiceMe</h1>
        <nav className="flex items-center space-x-4">
          <Button onClick={() => setView('list')}>Invoices</Button>
          <Button onClick={() => setView('settings')} variant="secondary">Settings</Button>
        </nav>
      </header>

      <main className="p-4 sm:p-6 lg:p-8">
        {view === 'list' && (
          <InvoiceList 
            invoices={filteredInvoices} 
            onCreate={handleCreateInvoice} 
            onEdit={handleEditInvoice}
            onDelete={handleDeleteInvoice}
            onExport={handleExportInvoice}
            settings={settings}
            searchTerm={searchTerm}
            setSearchTerm={setSearchTerm}
            filterStatus={filterStatus}
            setFilterStatus={setFilterStatus}
          />
        )}
        {view === 'editor' && currentInvoice && (
          <InvoiceEditor
            key={currentInvoice.id}
            invoice={currentInvoice}
            onSave={handleSaveInvoice}
            onCancel={() => setView('list')}
            settings={settings}
          />
        )}
        {view === 'settings' && (
          <SettingsView
            settings={settings}
            onSave={handleSaveSettings}
            onCancel={() => setView('list')}
          />
        )}
      </main>
      <footer className="text-center p-4 text-sm text-gray-500 dark:text-gray-400">
        All data is stored securely in your browser.
      </footer>
    </div>
  );
}

// --- View Components ---

const InvoiceList: React.FC<{
  invoices: Invoice[];
  onCreate: () => void;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
  onExport: (id: string) => void;
  settings: Settings;
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  filterStatus: InvoiceStatus | 'all';
  setFilterStatus: (status: InvoiceStatus | 'all') => void;
}> = ({ invoices, onCreate, onEdit, onDelete, onExport, settings, searchTerm, setSearchTerm, filterStatus, setFilterStatus }) => {
  return (
    <div>
      <div className="flex flex-col sm:flex-row justify-between items-center mb-6 gap-4">
        <h2 className="text-3xl font-bold">Invoices</h2>
        <Button onClick={onCreate}>+ New Invoice</Button>
      </div>
      <Card>
        <div className="flex flex-col md:flex-row gap-4 mb-4">
          <Input 
            type="text"
            placeholder="Search by client or invoice #"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="flex-grow"
          />
          <select 
            value={filterStatus}
            onChange={e => setFilterStatus(e.target.value as InvoiceStatus | 'all')}
            className="px-3 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500"
          >
            <option value="all">All Statuses</option>
            <option value={InvoiceStatus.Draft}>Draft</option>
            <option value={InvoiceStatus.Finalized}>Finalized</option>
            <option value={InvoiceStatus.Paid}>Paid</option>
          </select>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="border-b dark:border-gray-700">
              <tr>
                <th className="p-3">Status</th>
                <th className="p-3">Invoice #</th>
                <th className="p-3">Client</th>
                <th className="p-3">Date</th>
                <th className="p-3 text-right">Amount</th>
                <th className="p-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {invoices.map(invoice => {
                const total = invoice.items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
                return (
                  <tr key={invoice.id} className="border-b dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50">
                    <td className="p-3"><InvoiceStatusBadge status={invoice.status} /></td>
                    <td className="p-3 font-mono">{invoice.invoiceNumber}</td>
                    <td className="p-3">{invoice.client.name}</td>
                    <td className="p-3">{invoice.issueDate}</td>
                    <td className="p-3 text-right">{settings.currency.symbol}{total.toFixed(2)}</td>
                    <td className="p-3">
                      <div className="flex justify-center items-center space-x-2">
                        <Button onClick={() => onEdit(invoice.id)} variant="secondary" className="text-xs !px-2 !py-1">Edit</Button>
                        <Button onClick={() => onExport(invoice.id)} variant="secondary" className="text-xs !px-2 !py-1">PDF</Button>
                        <Button onClick={() => onDelete(invoice.id)} variant="danger" className="text-xs !px-2 !py-1">Delete</Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {invoices.length === 0 && <p className="text-center p-6 text-gray-500">No invoices found.</p>}
        </div>
      </Card>
    </div>
  );
};


const InvoiceEditor: React.FC<{
  invoice: Invoice;
  onSave: (invoice: Invoice) => void;
  onCancel: () => void;
  settings: Settings;
}> = ({ invoice, onSave, onCancel, settings }) => {
    const [editedInvoice, setEditedInvoice] = useState<Invoice>(invoice);

    const updateField = <K extends keyof Invoice>(field: K, value: Invoice[K]) => {
        setEditedInvoice(prev => ({ ...prev, [field]: value }));
    };

    const updateNestedField = <T, K extends keyof T>(
        objKey: keyof Invoice,
        field: K,
        value: T[K]
    ) => {
        setEditedInvoice(prev => ({
            ...prev,
            [objKey]: {
                ...(prev[objKey] as unknown as T),
                [field]: value
            }
        }));
    };
    
    const handleItemChange = (itemId: string, field: keyof LineItem, value: string | number) => {
        const newItems = editedInvoice.items.map(item =>
            item.id === itemId ? { ...item, [field]: value } : item
        );
        updateField('items', newItems);
    };

    const addItem = () => {
        const newItem: LineItem = { id: `item-${Date.now()}`, description: '', quantity: 1, unitPrice: 0 };
        updateField('items', [...editedInvoice.items, newItem]);
    };

    const removeItem = (itemId: string) => {
        updateField('items', editedInvoice.items.filter(item => item.id !== itemId));
    };

    const subtotal = useMemo(() => editedInvoice.items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0), [editedInvoice.items]);
    const taxAmount = useMemo(() => (subtotal * editedInvoice.taxRate) / 100, [subtotal, editedInvoice.taxRate]);
    const discountAmount = useMemo(() => {
        return editedInvoice.discount.type === 'percentage'
            ? (subtotal * editedInvoice.discount.value) / 100
            : editedInvoice.discount.value;
    }, [subtotal, editedInvoice.discount]);
    const total = useMemo(() => subtotal + taxAmount - discountAmount, [subtotal, taxAmount, discountAmount]);

    const handleSave = () => {
        onSave(editedInvoice);
    };

    // FIX: Converted DetailsSection to a generic component to handle Seller/Client types correctly and resolve type errors.
    const DetailsSection = <T extends Client | Seller>({
        title,
        data,
        onUpdate,
    }: {
        title: string;
        data: T;
        onUpdate: (field: keyof T, value: string) => void;
    }) => (
        <div>
            <h3 className="text-lg font-semibold mb-2">{title}</h3>
            <div className="space-y-2">
                <Input placeholder="Name" value={data.name} onChange={e => onUpdate('name', e.target.value)} />
                <Textarea placeholder="Address" value={data.address} onChange={e => onUpdate('address', e.target.value)} rows={3}/>
                <Input placeholder="Contact Info (Email, Phone)" value={data.contact} onChange={e => onUpdate('contact', e.target.value)} />
            </div>
        </div>
    );
    
    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h2 className="text-3xl font-bold">Edit Invoice #{editedInvoice.invoiceNumber}</h2>
                <div className="flex space-x-2">
                    <Button onClick={onCancel} variant="secondary">Cancel</Button>
                    <Button onClick={handleSave}>Save Invoice</Button>
                </div>
            </div>

            <Card className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                    <label>Invoice Number</label>
                    <Input value={editedInvoice.invoiceNumber} onChange={e => updateField('invoiceNumber', e.target.value)} />
                </div>
                 <div className="space-y-2">
                    <label>Status</label>
                     <select 
                        value={editedInvoice.status}
                        onChange={e => updateField('status', e.target.value as InvoiceStatus)}
                        className="w-full px-3 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500"
                    >
                        <option value={InvoiceStatus.Draft}>Draft</option>
                        <option value={InvoiceStatus.Finalized}>Finalized</option>
                        <option value={InvoiceStatus.Paid}>Paid</option>
                    </select>
                </div>
                <div className="space-y-2">
                    <label>Issue Date</label>
                    <Input type="date" value={editedInvoice.issueDate} onChange={e => updateField('issueDate', e.target.value)} />
                </div>
                <div className="space-y-2">
                    <label>Due Date</label>
                    <Input type="date" value={editedInvoice.dueDate} onChange={e => updateField('dueDate', e.target.value)} />
                </div>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* FIX: Simplified onUpdate prop to allow for correct type inference in the generic DetailsSection component. */}
                <Card><DetailsSection title="Seller Details" data={editedInvoice.seller} onUpdate={(field, value) => updateNestedField('seller', field, value)} /></Card>
                <Card><DetailsSection title="Client Details" data={editedInvoice.client} onUpdate={(field, value) => updateNestedField('client', field, value)} /></Card>
            </div>

            <Card>
                <h3 className="text-lg font-semibold mb-4">Line Items</h3>
                <div className="space-y-2">
                    {editedInvoice.items.map((item, index) => (
                        <div key={item.id} className="grid grid-cols-12 gap-2 items-center">
                            <Input className="col-span-12 sm:col-span-5" placeholder="Description" value={item.description} onChange={e => handleItemChange(item.id, 'description', e.target.value)} />
                            <Input className="col-span-4 sm:col-span-2" type="number" placeholder="Qty" value={item.quantity} onChange={e => handleItemChange(item.id, 'quantity', parseFloat(e.target.value) || 0)} />
                            <Input className="col-span-4 sm:col-span-2" type="number" placeholder="Price" value={item.unitPrice} onChange={e => handleItemChange(item.id, 'unitPrice', parseFloat(e.target.value) || 0)} />
                            <div className="col-span-4 sm:col-span-2 text-right font-medium pr-2">
                                {settings.currency.symbol}{(item.quantity * item.unitPrice).toFixed(2)}
                            </div>
                            <div className="col-span-12 sm:col-span-1 text-right">
                                <Button onClick={() => removeItem(item.id)} variant="danger" className="!px-2 !py-1 text-xs">X</Button>
                            </div>
                        </div>
                    ))}
                </div>
                <Button onClick={addItem} variant="secondary" className="mt-4">+ Add Item</Button>
            </Card>

             <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card>
                    <h3 className="text-lg font-semibold mb-2">Notes</h3>
                    <Textarea placeholder="Terms and conditions..." value={editedInvoice.notes} onChange={e => updateField('notes', e.target.value)} rows={5} />
                </Card>
                <Card className="space-y-4">
                     <div className="flex justify-between items-center">
                        <span className="font-semibold">Subtotal</span>
                        <span>{settings.currency.symbol}{subtotal.toFixed(2)}</span>
                    </div>
                     <div className="flex justify-between items-center">
                        <label className="font-semibold">Tax (%)</label>
                        <Input type="number" className="w-24" value={editedInvoice.taxRate} onChange={e => updateField('taxRate', parseFloat(e.target.value) || 0)} />
                    </div>
                    <div className="flex justify-between items-center">
                        <label className="font-semibold">Discount</label>
                        <div className="flex items-center gap-2">
                             <select value={editedInvoice.discount.type} onChange={e => updateNestedField('discount', 'type', e.target.value as 'fixed'|'percentage')} className="px-2 py-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md">
                                <option value="percentage">%</option>
                                <option value="fixed">{settings.currency.symbol}</option>
                            </select>
                            <Input type="number" className="w-24" value={editedInvoice.discount.value} onChange={e => updateNestedField('discount', 'value', parseFloat(e.target.value) || 0)} />
                        </div>
                    </div>
                     <hr className="border-gray-300 dark:border-gray-600"/>
                    <div className="flex justify-between items-center text-xl font-bold">
                        <span>Total</span>
                        <span>{settings.currency.symbol}{total.toFixed(2)}</span>
                    </div>
                </Card>
            </div>
        </div>
    );
};

const SettingsView: React.FC<{
  settings: Settings;
  onSave: (settings: Settings) => void;
  onCancel: () => void;
}> = ({ settings, onSave, onCancel }) => {
    const [editedSettings, setEditedSettings] = useState<Settings>(settings);

    const handleSave = () => {
        onSave(editedSettings);
    };

    const handleLogoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setEditedSettings(prev => ({...prev, logo: reader.result as string}));
            };
            reader.readAsDataURL(file);
        }
    };
    
    const updateSeller = <K extends keyof Seller>(field: K, value: Seller[K]) => {
        setEditedSettings(prev => ({
            ...prev,
            defaultSeller: { ...prev.defaultSeller, [field]: value }
        }));
    };

    return (
        <div className="space-y-6 max-w-4xl mx-auto">
            <div className="flex justify-between items-center">
                <h2 className="text-3xl font-bold">Settings</h2>
                <div className="flex space-x-2">
                    <Button onClick={onCancel} variant="secondary">Cancel</Button>
                    <Button onClick={handleSave}>Save Settings</Button>
                </div>
            </div>

            <Card className="grid grid-cols-1 md:grid-cols-2 gap-6">
                 <div className="space-y-2">
                    <label className="font-semibold">Theme</label>
                    <select
                        value={editedSettings.theme}
                        onChange={(e) => setEditedSettings(prev => ({ ...prev, theme: e.target.value as 'light' | 'dark' }))}
                        className="w-full px-3 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md"
                    >
                        <option value="light">Light</option>
                        <option value="dark">Dark</option>
                    </select>
                </div>
                 <div className="space-y-2">
                    <label className="font-semibold">Default Currency</label>
                    <select
                        value={editedSettings.currency.code}
                        onChange={(e) => {
                            const newCurrency = CURRENCIES.find(c => c.code === e.target.value);
                            if (newCurrency) {
                                setEditedSettings(prev => ({ ...prev, currency: newCurrency }));
                            }
                        }}
                        className="w-full px-3 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md"
                    >
                        {CURRENCIES.map(c => <option key={c.code} value={c.code}>{c.name} ({c.symbol})</option>)}
                    </select>
                </div>
                 <div className="space-y-2">
                    <label className="font-semibold">Accent Color</label>
                    <Input 
                        type="color" 
                        value={editedSettings.accentColor} 
                        onChange={e => setEditedSettings(prev => ({...prev, accentColor: e.target.value}))}
                        className="w-full h-10 p-1"
                    />
                </div>
                 <div className="space-y-2">
                    <label className="font-semibold">Company Logo</label>
                    <Input type="file" accept="image/png, image/jpeg" onChange={handleLogoUpload} />
                     {editedSettings.logo && (
                         <div className="mt-2 p-2 border rounded-md inline-block bg-gray-100 dark:bg-gray-700">
                             <img src={editedSettings.logo} alt="logo preview" className="h-16 w-auto"/>
                             <button onClick={() => setEditedSettings(prev => ({...prev, logo: null}))} className="text-red-500 text-xs mt-1">Remove</button>
                         </div>
                     )}
                </div>
            </Card>

            <Card>
                <h3 className="text-xl font-bold mb-4">Default Seller Information</h3>
                <div className="space-y-4">
                    <div className="space-y-2">
                        <label>Company Name</label>
                        <Input value={editedSettings.defaultSeller.name} onChange={e => updateSeller('name', e.target.value)} />
                    </div>
                     <div className="space-y-2">
                        <label>Address</label>
                        <Textarea value={editedSettings.defaultSeller.address} onChange={e => updateSeller('address', e.target.value)} rows={3} />
                    </div>
                     <div className="space-y-2">
                        <label>Contact Info</label>
                        <Input value={editedSettings.defaultSeller.contact} onChange={e => updateSeller('contact', e.target.value)} />
                    </div>
                </div>
            </Card>
        </div>
    );
};
