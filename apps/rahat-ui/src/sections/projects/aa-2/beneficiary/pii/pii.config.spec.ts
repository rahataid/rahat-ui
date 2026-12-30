import {
  getAttribute,
  getExtraFields,
  getFamilySize,
  isPiiVisible,
} from './pii.config';

describe('isPiiVisible', () => {
  it.each([
    { showPii: true },
    { showPii: 'true' },
    { showPii: 'TRUE ' },
    { SHOWPII: 'true' },
  ])('shows for %p', (value) => expect(isPiiVisible(value)).toBe(true));

  it.each([undefined, null, {}, 'yes', { showPii: 'yes' }, { showPii: false }])(
    'hides for %p',
    (value) => expect(isPiiVisible(value)).toBe(false),
  );
});

describe('getAttribute', () => {
  it('reads name, age and phone from extras on a list row', () => {
    // List rows carry blank placeholders at the top level.
    const row = {
      name: '',
      phone: 'N/A',
      projectData: { age: null },
      extras: { name: 'A', age: 30, phone: 98 },
    };
    expect(getAttribute(row, 'name')).toBe('A');
    expect(getAttribute(row, 'age')).toBe(30);
    expect(getAttribute(row, 'phone')).toBe(98);
  });

  it.each([
    { projectData: { extras: { age: '41' } } },
    { piiData: { extras: { age: '41' } } },
  ])('reads nested extras: %p', (row) =>
    expect(getAttribute(row, 'age')).toBe('41'),
  );

  it('prefers extras for name, and projectData for age', () => {
    const row = {
      piiData: { name: 'old' },
      projectData: { age: 1 },
      extras: { name: 'A', age: 2 },
    };
    expect(getAttribute(row, 'name')).toBe('A');
    expect(getAttribute(row, 'age')).toBe(1);
  });

  it('falls back when extras has no value', () => {
    expect(getAttribute({ piiData: { name: 'A' } }, 'name')).toBe('A');
    expect(getAttribute({ projectData: { age: 0 } }, 'age')).toBe(0);
    expect(getAttribute({ phone: '98' }, 'phone')).toBe('98');
  });

  // Beneficiary group members carry the personal record as `pii`.
  it('reads a group member with a `pii` record', () => {
    const member = {
      pii: { name: 'A', phone: '98', extras: { age: 30 } },
    };
    expect(getAttribute(member, 'name')).toBe('A');
    expect(getAttribute(member, 'phone')).toBe('98');
    expect(getAttribute(member, 'age')).toBe(30);
  });

  it('treats empty and "N/A" as missing', () => {
    expect(getAttribute({ phone: 'N/A' }, 'phone')).toBeUndefined();
    expect(getAttribute({ name: '' }, 'name')).toBeUndefined();
    expect(getAttribute(undefined, 'name')).toBeUndefined();
  });
});

describe('getExtraFields', () => {
  const beneficiary = {
    extras: {
      name: 'A',
      Age: 3,
      phone: '98',
      ward_no: 1,
      father_name: 'B',
      paid: false,
      members: 0,
      crops: ['rice', 'wheat'],
      nested: {},
      blank: '',
    },
    projectData: { extras: { father_name: 'old', district: 'X' } },
  };

  it('lists extras not already shown, without duplicates or empties', () => {
    expect(getExtraFields(beneficiary)).toEqual([
      { key: 'father_name', label: 'Father Name', value: 'B' },
      { key: 'paid', label: 'Paid', value: false },
      { key: 'members', label: 'Members', value: 0 },
      { key: 'crops', label: 'Crops', value: 'rice, wheat' },
      { key: 'district', label: 'District', value: 'X' },
    ]);
  });

  it('is empty without a beneficiary', () => {
    expect(getExtraFields(undefined)).toEqual([]);
  });
});

describe('getFamilySize', () => {
  it.each([
    [{ family_size: '6' }, 6],
    [{ total_number_of_family_members: 4 }, 4],
    [{ family_size: 3, total_number_of_family_members: 9 }, 3],
    [{ number_of_family_members: '5' }, 5],
    [{ total_family_members: 7 }, 7],
    [{ family_size: '5-7' }, undefined],
    [{ family_size: 0 }, undefined],
    [null, undefined],
  ])('reads %p as %p, as the formula does', (extras, size) =>
    expect(getFamilySize({ extras })).toBe(size),
  );
});
