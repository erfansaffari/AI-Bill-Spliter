import React from 'react';
import type { ParsedReceipt, BillSplit } from '../types';
import { formatCurrency } from '../utils/helpers';
import { UserIcon } from './icons';

interface ReceiptDisplayProps {
  receipt: ParsedReceipt;
  billSplit: BillSplit;
  receiptImage: string | null;
}

const ReceiptDisplay: React.FC<ReceiptDisplayProps> = ({ receipt, billSplit, receiptImage }) => {
  const getItemAssignments = (itemId: string): string[] => {
    const names: string[] = [];
    Object.entries(billSplit.people).forEach(([name, data]) => {
      if (data.itemIds.includes(itemId)) {
        names.push(name);
      }
    });
    return names;
  };

  const subtotal = receipt.items.reduce((sum, item) => sum + item.price, 0);
  const total = subtotal + receipt.tax + receipt.tip;

  return (
    <div className="bg-white p-6 rounded-xl shadow-lg h-full">
      <h2 className="text-xl font-bold text-gray-800 mb-4">Receipt Details</h2>
      
      {receiptImage && (
        <div className="mb-6 rounded-lg overflow-hidden">
          <img src={`data:image/png;base64,${receiptImage}`} alt="Uploaded Receipt" className="w-full h-auto object-contain max-h-48" />
        </div>
      )}

      <ul className="divide-y divide-gray-200">
        {receipt.items.map((item) => {
          const assignments = getItemAssignments(item.id);
          return (
            <li key={item.id} className="py-3">
              <div className="flex justify-between items-center">
                <span className="text-gray-700">{item.name} {item.quantity > 1 ? `(x${item.quantity})` : ''}</span>
                <span className="font-medium text-gray-900">{formatCurrency(item.price)}</span>
              </div>
              <div className="flex items-center gap-2 mt-1 text-sm text-gray-500">
                {assignments.length > 0 ? (
                  <>
                    <UserIcon className="w-4 h-4" />
                    <span>{assignments.join(', ')}</span>
                  </>
                ) : (
                  <span className="text-red-500">Unassigned</span>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      <div className="mt-6 pt-4 border-t border-gray-200">
        <div className="flex justify-between text-gray-600 mb-1">
          <span>Subtotal</span>
          <span>{formatCurrency(subtotal)}</span>
        </div>
        <div className="flex justify-between text-gray-600 mb-1">
          <span>Tax</span>
          <span>{formatCurrency(receipt.tax)}</span>
        </div>
        <div className="flex justify-between text-gray-600 mb-2">
          <span>Tip</span>
          <span>{formatCurrency(receipt.tip)}</span>
        </div>
        <div className="flex justify-between font-bold text-lg text-gray-900">
          <span>Total</span>
          <span>{formatCurrency(total)}</span>
        </div>
      </div>
    </div>
  );
};

export default ReceiptDisplay;
