import { sql } from 'drizzle-orm';
import { db } from '../db';
import { currencies } from '../schema';

const values = [
  { code: 'USD', name: 'US Dollar', symbol: '$', decimalPlaces: 2 },
  { code: 'EUR', name: 'Euro', symbol: '€', decimalPlaces: 2 },
  { code: 'GBP', name: 'British Pound', symbol: '£', decimalPlaces: 2 },
  { code: 'KES', name: 'Kenyan Shilling', symbol: 'KSh', decimalPlaces: 2 },
  { code: 'UGX', name: 'Ugandan Shilling', symbol: 'USh', decimalPlaces: 0 },
  { code: 'TZS', name: 'Tanzanian Shilling', symbol: 'TSh', decimalPlaces: 2 },
  { code: 'ZAR', name: 'South African Rand', symbol: 'R', decimalPlaces: 2 },
  { code: 'NGN', name: 'Nigerian Naira', symbol: '₦', decimalPlaces: 2 },
  { code: 'INR', name: 'Indian Rupee', symbol: '₹', decimalPlaces: 2 },
  { code: 'JPY', name: 'Japanese Yen', symbol: '¥', decimalPlaces: 0 },
];

for (const currency of values) {
  await db.insert(currencies).values(currency).onConflictDoUpdate({
    target: currencies.code,
    set: { name: sql`excluded.name`, symbol: sql`excluded.symbol`, decimalPlaces: sql`excluded.decimal_places`, isActive: true },
  });
}
console.log(`Seeded ${values.length} currencies`);
process.exit(0);
