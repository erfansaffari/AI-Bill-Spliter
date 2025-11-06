import { GoogleGenAI, Type } from "@google/genai";
import type { ParsedReceipt, ReceiptItem, BillSplit } from '../types';

const receiptSchema = {
  type: Type.OBJECT,
  properties: {
    items: {
      type: Type.ARRAY,
      description: "A list of all items found on the receipt.",
      items: {
        type: Type.OBJECT,
        properties: {
          name: {
            type: Type.STRING,
            description: "The name of the item."
          },
          quantity: {
            type: Type.NUMBER,
            description: "The quantity of the item purchased."
          },
          price: {
            type: Type.NUMBER,
            description: "The total price for this line item (quantity * unit price)."
          }
        },
        required: ["name", "quantity", "price"]
      }
    },
    tax: {
      type: Type.NUMBER,
      description: "The total tax amount. If not found, return 0."
    },
    tip: {
      type: Type.NUMBER,
      description: "The total tip or gratuity amount. If not found, return 0."
    }
  },
  required: ["items", "tax", "tip"]
};

export async function parseReceiptFromImage(
  ai: GoogleGenAI,
  mimeType: string,
  imageData: string
): Promise<ParsedReceipt> {
  const imagePart = {
    inlineData: {
      mimeType: mimeType,
      data: imageData,
    },
  };

  const textPart = {
    text: "Analyze this receipt image. Extract all line items with their quantity and price. Also, identify the total tax and tip amounts. Return the data as a JSON object matching the provided schema. Ensure all monetary values are numbers.",
  };

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: { parts: [imagePart, textPart] },
    config: {
      responseMimeType: "application/json",
      responseSchema: receiptSchema,
    },
  });

  const jsonText = response.text.trim();
  const parsed = JSON.parse(jsonText);
  
  // Basic validation to ensure we got something sensible
  if (!parsed || !Array.isArray(parsed.items)) {
    throw new Error("AI response did not match expected format.");
  }
  
  return parsed as ParsedReceipt;
}

const billSplitUpdateSchema = {
    type: Type.OBJECT,
    properties: {
        people: {
            type: Type.ARRAY,
            description: "An array of objects, where each object represents a person and contains their name and a list of item IDs assigned to them.",
            items: {
                type: Type.OBJECT,
                properties: {
                    name: {
                        type: Type.STRING,
                        description: "The person's name."
                    },
                    itemIds: {
                        type: Type.ARRAY,
                        description: "An array of strings representing the IDs of the items assigned to this person.",
                        items: {
                            type: Type.STRING
                        }
                    }
                },
                required: ['name', 'itemIds']
            }
        }
    },
    required: ["people"]
};


export async function updateBillSplitFromChat(
  ai: GoogleGenAI,
  chatMessage: string,
  items: ReceiptItem[],
  currentBillSplit: BillSplit
): Promise<{ people: { [name: string]: { itemIds: string[] } } }> {
  
  const currentAssignmentsArray = Object.entries(currentBillSplit.people).map(([name, data]) => ({
    name,
    itemIds: data.itemIds
  }));

  const prompt = `You are a bill splitting assistant.
  
  Here are the items from the receipt:
  ${JSON.stringify(items.map(i => ({ id: i.id, name: i.name, price: i.price })), null, 2)}
  
  Here is the current assignment of items to people:
  ${JSON.stringify(currentAssignmentsArray, null, 2)}
  
  The user just said: "${chatMessage}"
  
  Analyze the user's message to update the item assignments.
  - A person's name is usually a proper noun.
  - An item can be shared by multiple people. If "Sarah and Sue shared the pizza", both Sarah and Sue should be assigned the pizza's item ID.
  - If a person is assigned an item they already have, keep the assignment.
  - If the user says "I had the burger", and there are multiple people, you need to infer who "I" is based on the context of the names already mentioned. If no names are mentioned, assume a new person named 'Me'.
  
  Return the entire updated assignment object. Your response MUST be a JSON object that strictly follows this schema. The 'people' field should be an array of objects.`;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: billSplitUpdateSchema,
    },
  });

  const jsonText = response.text.trim();
  const parsed = JSON.parse(jsonText);

  if (!parsed || !Array.isArray(parsed.people)) {
     throw new Error("AI response for bill split update did not match expected format.");
  }
  
  const peopleMap: { [name: string]: { itemIds: string[] } } = {};
  parsed.people.forEach((person: { name: string, itemIds: string[] }) => {
    if (person.name && Array.isArray(person.itemIds)) {
        peopleMap[person.name] = { itemIds: person.itemIds };
    }
  });

  return { people: peopleMap };
}