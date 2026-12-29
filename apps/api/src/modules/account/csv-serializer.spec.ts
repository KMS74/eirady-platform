import { escapeCsvCell, serializeToCsv } from './csv-serializer.js';

describe('csv-serializer', () => {
  it('neutralizes spreadsheet formula injection prefixes (=, +, -, @, tab, CR)', () => {
    expect(escapeCsvCell('=CMD()')).toBe("'=CMD()");
    expect(escapeCsvCell('+SUM(A1:A2)')).toBe("'+SUM(A1:A2)");
    expect(escapeCsvCell('-1+2')).toBe("'-1+2");
    expect(escapeCsvCell('@HYPERLINK("http://x")')).toBe(
      `"'@HYPERLINK(""http://x"")"`,
    );
    expect(escapeCsvCell('\t=1')).toBe("'\t=1");
  });

  it('produces UTF-8 BOM CSV preserving Arabic text and EGP decimals', () => {
    const csv = serializeToCsv(
      ['name', 'amount_egp', 'notes'],
      [['عمارة المعادي', '4500.50', 'دفعة, "نقدي"']],
    );

    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('name,amount_egp,notes\r\n');
    expect(csv).toContain('عمارة المعادي,4500.50,"دفعة, ""نقدي"""\r\n');
  });
});
