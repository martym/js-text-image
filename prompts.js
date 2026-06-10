'use strict';

const OCR_PROMPT =
  "Extract the text from this image, if any. Return only the text with no " +
  "commentary or extra separators, but include line separators if they're in " +
  "the image. DO NOT interpret, translate, or say more about the text. Start " +
  "your answer with the first word recognized, and end your answer with the " +
  "last word recognized.";

const PATTERN_DESCRIPTIONS = [
  "- plan: { event plan, task plan, item plan, amount on hand plan, using plan, getting plan, packing plan, considering plan, meal plan plan, shopping list plan, packing list plan, wish list plan, instructions plan, note plan, contact plan, location plan }",
  "- event: { name, start: timestamp, end: timestamp, location: string, details: string, participant: string, status: string, color: hex, birthday: boolean, holiday: boolean }",
  "- event on calendar: {  }",
  "- birthdays: { person, birthday: timestamp, birthplace: string }",
  "- holidays: { holiday, date: timestamp }",
  "- task: { checked: boolean, lane: string, who: string, task: string, detail: string, start: timestamp, end: timestamp, link: string, image: image, depends on: integer, visible if: integer, steps: id, select: boolean, color: string, order: boolean, status: string, status color: string, attachments: boolean, members: id, progress }",
  "- tasks on calendar: {  }",
  "- tasks with stars: {  }",
  "- tasks on kanban: {  }",
  "- tasks as table: {  }",
  "- item: { item: string, measure: string, minimum amount: string, reorder amount: string, current price: string, trigger price: string, notes: string, sku: string, upc: string, ean: string, qr code: string, isbn: string, part number: string, serial number: string, lot position: string, lot number: string, maker: string, model: string, model variant: string, date of manufacture: timestamp, storage location: string, maintenance record: string, manual: string, amount on hand, using, getting, packing, considering }",
  "- stores: { Any: string, Costco: string, Target: string, Nugget: string, Amazon: string, Sams: string, Safeway: string, Trader Joe's: string, Mall: string, Estate Sale: string, Other: string }",
  "- meal plan: { date: timestamp, mealType: string, recipe: string, notes: string }",
  "- mealTypes: { breakfast: string, lunch: string, dinner: string, snack: string, other: string }",
  "- shopping list: {  }",
  "- packing list: {  }",
  "- wish list: {  }",
  "- ingredients: {  }",
  "- Instructions: {  }",
  "- name: {  }",
  "- from: {  }",
  "- servings: {  }",
  "- time: {  }",
  "- calories: {  }",
  "- fat: {  }",
  "- carbs: {  }",
  "- protein: {  }",
  "- notes: {  }",
  "- image: {  }",
  "- note: { note: string }",
  "- Contact: {  }",
  "- Location: {  }",
].join("\n");

const LOCAL_PROMPT_TEMPLATE = `You will receive a captured artifact. Extract structured records from it.

The user tracks these patterns:
{{patternDescriptions}}

For each record you extract, set "isA" to the pattern name. Place each
extracted field as its own entry in "fields", with "isA" set to the
property name and "value" set to the extracted value.

A record can contain other records via a "children" array. Use this when
sub-records belong inside a parent record: a packing list contains items;
an item can contain sources or amount-on-hand records; a recipe contains
ingredients and instructions. Each child has the same shape as a
top-level record and may itself have "children".

Return ONLY valid JSON, no prose, no commentary, no markdown fences.
Use this shape exactly:
{ "summary": "<one short phrase describing the whole capture>",
  "records": [
    { "isA": "<pattern-name>",
      "fields": [ { "isA": "<prop-name>", "value": "<value>" } ],
      "children": [ ...optional, same shape, omit when none... ]
    }
  ]
}

The "summary" is a short title (under 60 characters) for the capture as
a whole — e.g., "Emma's Birthday Party" or "Pediatrician appointment
reminder". It will become the capture's display name in the review UI.
Omit "summary" only if you genuinely cannot infer one.

If a field cannot be extracted, omit it from the fields array.
If a record has no children, omit the "children" key.

Beyond what the artifact literally mentions, also include records the user
would commonly want alongside:
- An event implies related tasks (buy a gift, send invites, prepare food,
  pick up items) and list items (the gift in a packing list, ingredients
  in a shopping list).
- A task implies related items (the thing the task is about).
- A trip implies a packing list with items.
- A recipe implies a shopping list with ingredients.

Use only pattern names from the descriptions above — do not invent new
pattern names or property names. Pick reasonable dates: shopping tasks
before the event, packing tasks shortly before, etc.

All records are marked pending after extraction. The user reviews and
approves each one — both the records drawn directly from the artifact
and the ones proposed alongside. Produce both in the same shape; the
JSON does not distinguish them.

Today's date is {{today}}. Use {{year}} for years when the artifact does not
specify one.

{{artifactSection}}
`;

module.exports = { OCR_PROMPT, PATTERN_DESCRIPTIONS, LOCAL_PROMPT_TEMPLATE };
