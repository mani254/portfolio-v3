import mongoose, { InferSchemaType, Schema, model } from 'mongoose';
import { DB_COLLECTIONS } from '../connection/database.constants.js';

// ─── Schema ───────────────────────────────────────────────────────────────────

const userSchema = new Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: [50, 'Name should be less than 50 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      trim: true,
      lowercase: true,
      match: [/\S+@\S+\.\S+/, 'Please provide a valid email address'],
    },
    password: {
      type: String,
      select: false,
    },
    role: {
      type: String,
      enum: {
        values: ['user', 'admin'],
        message: '{VALUE} is not a valid user role',
      },
      default: 'user',
    },
    gender: {
      type: String,
      enum: ['male', 'female', 'other'],
    },
    birthday: {
      type: Date,
    },
    avatar: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      default: 'Hey there! Welcome to my blog profile.',
      maxlength: [100, 'Status should be less than 100 characters'],
      trim: true,
    },
    isOnline: {
      type: Boolean,
      default: false,
    },
    // Authentication & OAuth fields
    provider: {
      type: String,
      enum: ['credentials', 'google', 'both'],
      default: 'credentials',
    },
    providerId: {
      type: String,
      sparse: true,
    },
    phone: {
      type: String,
      trim: true,
    },
    phoneVerified: {
      type: Boolean,
      default: false,
    },
    emailVerified: {
      type: Boolean,
      default: false,
    },
    color: {
      type: String,
    },
  },
  { timestamps: true },
);

// ─── Indexes ──────────────────────────────────────────────────────────────────

userSchema.index(
  { provider: 1, providerId: 1 },
  {
    unique: true,
    partialFilterExpression: { providerId: { $type: 'string' } },
  },
);
userSchema.index({ role: 1 });
userSchema.index({ isOnline: 1 });
userSchema.index({ name: 1 });
userSchema.index({ createdAt: -1 });
userSchema.index({ emailVerified: 1 });
userSchema.index({ phone: 1 });
userSchema.index({ phoneVerified: 1 });
userSchema.index({ gender: 1 });

// ─── Color Generation Helpers ────────────────────────────────────────────────

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  s /= 100;
  l /= 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) =>
    l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [
    Math.round(255 * f(0)),
    Math.round(255 * f(8)),
    Math.round(255 * f(4)),
  ];
}

function rgbToHex(r: number, g: number, b: number): string {
  return '#' + [r, g, b].map((x) => x.toString(16).padStart(2, '0')).join('');
}

function relativeLuminance(r: number, g: number, b: number): number {
  const srgb = [r, g, b].map((v) => v / 255);
  const toLinear = (c: number) =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  const [R, G, B] = srgb.map(toLinear);
  if (R !== undefined && G !== undefined && B !== undefined) {
    return 0.2126 * R + 0.7152 * G + 0.0722 * B;
  }
  return 0;
}

function contrastRatioWithWhite(r: number, g: number, b: number): number {
  const L1 = 1.0;
  const L2 = relativeLuminance(r, g, b);
  return (L1 + 0.05) / (L2 + 0.05);
}

export function generateAccessibleColor(): string {
  const MIN_CONTRAST = 4.5;
  for (let i = 0; i < 10; i++) {
    const h = Math.floor(Math.random() * 360);
    const s = 60 + Math.floor(Math.random() * 25); // 60–85%
    const l = 20 + Math.floor(Math.random() * 18); // 20–38%
    const [r, g, b] = hslToRgb(h, s, l);
    const ratio = contrastRatioWithWhite(r, g, b);
    if (ratio >= MIN_CONTRAST) {
      return rgbToHex(r, g, b);
    }
  }
  return '#333333';
}

// ─── Hooks ────────────────────────────────────────────────────────────────────

userSchema.pre('save', async function () {
  // Assign accessible color if missing
  if (
    !this.color ||
    typeof this.color !== 'string' ||
    this.color.trim() === ''
  ) {
    this.color = generateAccessibleColor();
  }
});

// ─── Internal Types ───────────────────────────────────────────────────────────

/**
 * Raw Mongoose document type — derived directly from the schema.
 * Never exported. Used only within the DAL to wire schema → entity.
 */
export type RawUserDocument = InferSchemaType<typeof userSchema> & {
  _id: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
};

// ─── Model (private to DAL) ───────────────────────────────────────────────────

/**
 * The Mongoose User model.
 *
 * This is intentionally NOT exported. Only UserRepository may use it.
 * Consumers must go through the repository — never directly through the model.
 */
export const UserModel =
  (mongoose.models['User'] as mongoose.Model<RawUserDocument> | undefined) ??
  model<RawUserDocument>('User', userSchema, DB_COLLECTIONS.USERS);
