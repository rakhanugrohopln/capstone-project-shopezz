import mongoose from 'mongoose';

const orderAccessTokenSchema = new mongoose.Schema(
  {
    orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Orders', required: true, unique: true },
    orderNumber: { type: String, required: true, index: true },
    tokenHash: { type: String, required: true, unique: true },
    guestSessionReference: { type: String, default: '' },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    collection: 'orderAccessTokens',
  }
);

export const OrderAccessToken =
  mongoose.models.OrderAccessToken || mongoose.model('OrderAccessToken', orderAccessTokenSchema);
export default OrderAccessToken;
