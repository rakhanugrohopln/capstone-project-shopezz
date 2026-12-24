import mongoose from 'mongoose';

const inventoryMovementSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
    sku: { type: String, required: true },
    productName: { type: String, required: true },
    movementType: {
      type: String,
      enum: [
        'initial',
        'stock_in',
        'stock_out',
        'adjustment',
        'order_deduction',
        'order_cancellation',
        'order_return',
      ],
      required: true,
    },
    previousStock: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true },
    updatedStock: { type: Number, required: true, min: 0 },
    reason: { type: String, default: '' },
    orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Orders', default: null },
    orderNumber: { type: String, default: null },
    performedBy: { type: String, default: 'system' },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    collection: 'inventoryMovements',
  }
);

inventoryMovementSchema.index({ createdAt: -1 });
inventoryMovementSchema.index({ movementType: 1, createdAt: -1 });

export const InventoryMovement =
  mongoose.models.InventoryMovement || mongoose.model('InventoryMovement', inventoryMovementSchema);
export default InventoryMovement;
