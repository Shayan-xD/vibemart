// Some saved addresses repeat line 1 in line 2, so the copy is left out when showing or using them
export function cleanAddress(address) {
  if (!address) return null;
  const same = address.addressLine1?.trim().toLowerCase() === address.addressLine2?.trim().toLowerCase();
  return same ? { ...address, addressLine2: '' } : address;
}

export const isCompleteAddress = (address) =>
  Boolean(address?.addressLine1 && address.city && address.state && address.postalCode && address.country);

export function addressLines(address) {
  const { addressLine1, addressLine2, city, state, postalCode, country } = cleanAddress(address);
  return [addressLine1, addressLine2, [[city, state].filter(Boolean).join(', '), postalCode].filter(Boolean).join(' '), country].filter(Boolean);
}
