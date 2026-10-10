export function foundationFixture() {
  return {
    schemaVersion: 1 as const,
    provenance: {
      kind: 'synthetic' as const,
      caseId: 'FND-SCALAR-01',
      purpose: 'foundation numeric boundaries',
      productionUse: false as const,
    },
    id: '22222222-2222-4222-8222-222222222222',
    at: '2026-10-09T00:00:00.123Z',
    currency: 'INR' as const,
    values: { minor: '900719925474', revision: '9223372036854775807', quantity: '1.250000' },
    expected: {
      minorAccepted: true,
      revisionAccepted: true,
      minorAboveLimit: '1000000000001',
      revisionAboveLimit: '9223372036854775808',
    },
  };
}
