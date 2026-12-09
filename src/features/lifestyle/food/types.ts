import type { Day, ID, ISO, LText, Txt } from '@/data/types';

export type DishKind = 'main' | 'side' | 'drink';
export const DISH_KINDS: DishKind[] = ['main', 'side', 'drink'];

export type Allergen = 'peanuts' | 'gluten' | 'dairy' | 'egg' | 'sesame' | 'soy';

export type DishIcon = 'chicken' | 'pot' | 'wrap' | 'soup' | 'salad' | 'fruit' | 'grain' | 'plate' | 'nut' | 'cookie' | 'water' | 'milk' | 'juice' | 'can' | 'energy';

/** Categories a parent can block in the parent portal. */
export type BlockedCategory = 'energy';

export interface Dish {
  id: ID;
  kind: DishKind;
  name: LText;
  /** Two or three words, for tight places. */
  short: LText;
  desc: LText;
  /** JD */
  price: number;
  kcal: number;
  allergens: Allergen[];
  /** What the nutritionist counts: a balanced plate, a portion of fruit or vegetables, fried food, a sugary drink. */
  balanced?: boolean;
  produce?: boolean;
  fried?: boolean;
  sugary?: boolean;
  category?: BlockedCategory;
  icon: DishIcon;
}

/** What the cafeteria serves on one day of the school week. */
export interface DayMenu {
  dishOfDay: ID;
  mains: ID[];
  sides: ID[];
}

export type PickupSlot = 'break' | 'lunch';

export type OrderStatus = 'placed' | 'collected' | 'cancelled';

/** A meal bought at school: pre-ordered in the app, or paid at the counter with the student card. */
export interface Order {
  id: ID;
  day: Day;
  items: ID[];
  total: number;
  source: 'preorder' | 'counter';
  placedAt: ISO;
  status: OrderStatus;
  slot?: PickupSlot;
  pickupFrom?: ISO;
  pickupTo?: ISO;
  code?: string;
  rating?: number;
  /** To the cafeteria; seeded ones are bilingual, the learner's own are plain text. */
  comment?: Txt;
  ratedAt?: ISO;
}

export interface Tx {
  id: ID;
  kind: 'purchase' | 'topup' | 'refund';
  /** Always positive; the kind gives the direction. */
  amount: number;
  at: ISO;
  orderId?: ID;
  requestId?: ID;
}

export interface Tip {
  id: ID;
  /** The habit it speaks to; `always` tips fill the list. */
  about: 'sugary' | 'produce' | 'fried' | 'always';
  text: LText;
}

export interface FoodState {
  dishes: Dish[];
  /** Index = weekday, Sunday (0) to Thursday (4). */
  week: DayMenu[];
  /** Drinks are the same every day. */
  drinks: ID[];
  /** Mirrors the allergy on the learner's health record. */
  allergies: Allergen[];
  wallet: { balance: number; dailyLimit: number };
  /** Set by the parent in the parent portal. */
  blocked: BlockedCategory[];
  orders: Order[];
  transactions: Tx[];
  nutritionist: LText;
  tips: Tip[];
}
