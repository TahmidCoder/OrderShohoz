const asObject = (data) => {
  if (data instanceof Map) return Object.fromEntries(data);
  return data && typeof data === 'object' ? data : {};
};

const getValue = (entries, keywords) => {
  const found = entries.find(([key]) =>
    keywords.some((keyword) => key.toLowerCase().includes(keyword)),
  );
  return found?.[1] == null ? '' : String(found[1]).trim();
};

export function getCustomerInfo(customerData) {
  const details = asObject(customerData);
  const entries = Object.entries(details);

  return {
    details,
    name: getValue(entries, ['name', 'customer', 'fullname']) || 'Customer',
    phone: getValue(entries, ['phone', 'mobile', 'contact', 'whatsapp']),
    email: getValue(entries, ['email', 'e-mail']),
    address: getValue(entries, ['address', 'location', 'area', 'city'])
  };
}

export function normalizePhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (digits.startsWith('880') && digits.length === 13) {
    return `0${digits.slice(3)}`;
  }
  return digits;
}

export function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

export async function recordOrderCustomer({
  Customer,
  userId,
  customerData
}) {
  const info = getCustomerInfo(customerData);
  const normalizedPhone = normalizePhone(info.phone);
  const normalizedEmail = normalizeEmail(info.email);
  const identity = [];

  if (normalizedPhone) identity.push({ normalizedPhone });
  if (normalizedEmail) identity.push({ normalizedEmail });

  let customer = identity.length
    ? await Customer.findOne({ userId, $or: identity })
    : null;

  if (!customer) {
    customer = new Customer({
      userId,
      name: info.name,
      phone: info.phone,
      email: info.email,
      address: info.address,
      details: info.details,
      normalizedPhone,
      normalizedEmail
    });
  } else {
    customer.name = info.name || customer.name;
    customer.phone = info.phone || customer.phone;
    customer.email = info.email || customer.email;
    customer.address = info.address || customer.address;
    customer.details = info.details;
    customer.normalizedPhone = normalizedPhone || customer.normalizedPhone;
    customer.normalizedEmail = normalizedEmail || customer.normalizedEmail;
  }

  await customer.save();

  return customer;
}
