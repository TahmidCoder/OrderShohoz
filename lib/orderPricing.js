export function isQuantityField(field) {
  const label = String(field?.label || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');

  return (
    field?.type === 'quantity' ||
    field?.type === 'product' ||
    label === 'quantity' ||
    label === 'number of product' ||
    label === 'number of products'
  );
}

export function getOrderQuantity(form, customerData) {
  const quantityField = form?.fields?.find(isQuantityField);
  if (!quantityField) return 1;

  const hasSubmittedValue = Object.prototype.hasOwnProperty.call(
    customerData || {},
    quantityField.label,
  );
  if (!hasSubmittedValue) return 1;

  const quantity = Number(customerData[quantityField.label]);
  return Number.isSafeInteger(quantity) && quantity >= 1 ? quantity : null;
}

export function calculateOrderItemsTotal(unitPrice, quantity) {
  return (Number(unitPrice) || 0) * quantity;
}
