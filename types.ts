export interface ReceiptItem {
  id: string;
  name: string;
  quantity: number;
  price: number;
}

export interface ParsedReceipt {
  items: ReceiptItem[];
  tax: number;
  tip: number;
}

export interface BillSplit {
  people: {
    [name: string]: {
      itemIds: string[];
    };
  };
  unassignedItemIds: string[];
}

export interface PersonSummary {
  name: string;
  items: ReceiptItem[];
  subtotal: number;
  shareOfTax: number;
  shareOfTip: number;
  total: number;
}

export interface ChatMessage {
  sender: 'user' | 'ai';
  text: string;
}
