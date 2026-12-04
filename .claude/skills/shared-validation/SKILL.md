---
name: shared-validation
description: Create or update Joi schemas and their error messages in the shared package so backend and frontend validate every field identically with identical messages. Use whenever a form, request body, query or params shape is added or changed, or when the user mentions validation, Joi, or error messages.
argument-hint: "<module-name> [schema name]"
---

# Shared validation (Joi)

Rules: `.claude/rules/validation.md`. Check current Joi syntax with context7 if unsure (the project uses Joi 18).

## Steps
1. **Collect fields** from the module spec, `db.md` (types, lengths, enums, nullability) and the Figma pages (labels, placeholders, required markers, helper text). Build a table: field | type | required | min/max | format | enum | cross-field rule | message keys. Ask the user about any rule that is not stated (for example password policy or phone format). Do not invent business rules.
2. **Messages first**: add constants to `shared/src/messages/<module>.messages.js`. Reuse `common.messages.js` for generic text. Use stable keys and human wording, for example:
   ```js
   export const itemMessages = {
     title: {
       required: 'Title is required',
       max: 'Title must be at most 150 characters',
     },
     price: {
       required: 'Price is required',
       positive: 'Price must be greater than 0',
     },
   };
   ```
3. **Schema**: `shared/src/schemas/<module>.schema.js`. Every rule passes a message constant, never a literal string:
   ```js
   import Joi from 'joi';
   import { itemMessages as m } from '../messages/item.messages.js';
   import { LIMITS } from '../limits.js';

   const title = Joi.string().trim().max(LIMITS.item.title).messages({
     'any.required': m.title.required,
     'string.base': m.title.required,
     'string.empty': m.title.required,
     'string.max': m.title.max,
   });
   const price = Joi.number().positive().messages({
     'any.required': m.price.required,
     'number.base': m.price.required,
     '*': m.price.positive,
   });

   export const createItemSchema = Joi.object({ title: title.required(), price: price.required() });
   export const updateItemSchema = Joi.object({ title, price });
   ```
   - Export the schemas and messages from `shared/src/index.js`.
   - Emails: `.email({ tlds: { allow: false } })`, otherwise domains missing from Joi's built-in list are rejected.
   - Passwords: at most 72 bytes (bcrypt limit); use `.custom()` with `new TextEncoder().encode(value).length`. `.max(72, 'utf8')` works in Node but throws in the browser.
   - Keep numeric limits in `shared/src/limits.js`, so migrations can import the same numbers for VARCHAR lengths.
   - Export separate schemas for create, update, list query (`page`, `pageSize`, filters, sort allow-list) and `:id` params.
   - Export inferred types or JSDoc typedefs if the project uses them.
4. **Tests** in `shared/src/schemas/__tests__/<module>.schema.test.js`: one valid fixture; then, per field and per rule, a failing case asserting `validateSchema(schema, data).fields` equals `{ [field]: [<message constant>] }`. Include boundary values (max, max+1, empty, whitespace-only).
5. **Wire up** (only if the apps exist): backend route `validate({ body: createItemSchema })`; frontend `useAppForm({ schema: createItemSchema, defaultValues })`; add a supertest case and a Playwright case asserting the same message (see the rules file).
6. If a column length or enum changed, flag that a migration is needed and that `/db-design-review` should be run.

## Done when
- [ ] No literal message strings in schemas, backend or frontend
- [ ] Every field has explicit type, required-ness, bounds and format
- [ ] Schema tests pass and cover every message
- [ ] Limits and enums match the DB
