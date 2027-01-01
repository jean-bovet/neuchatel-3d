// Multiple RegBL points under one survey roof. Scene bounds only, never
// register matches. See docs/history-dates.md for selection and reproduction.
export const periods = new Map<string, [number, number]>();
function group(first: number, last: number, ids: string) {
 for (const id of ids.split(/\s+/)) periods.set(id, [first, last]);
}

group(
 1,
 1,
 `2055896E 9735B221 411325AE 27F6EDA6 6AF6CE4B 5FB2FAAF 072974D7 3BA913F4 BD87FC04 EF356615 E178D530
 2E90E80B 995CB9D2 8BDEAEFD 32839067 72C0E6A8 5870EE0F 040AE819 F2F76973 9428513C 610B2D53 D4D40371
 F13929A8 0411699E 573E9B32 F9C734E0 6A2FCF05 66F28D84 11C5A8D3 A91E0FFA 1DFD6B3B 53A91C21 CA50C56B
 EC5CAC04 249E0F8E 9241D3C9 F2587D8F D2116C8A 2C38E567 1E977585 97F2F73B 31C2F3A8 10EF8B71 962E873F`
);
group(2, 2, '5B2B52D1 BE735B2E 66C4FACD 6F8F624A 470B6967 FF4000B7 E4073E53 996AB37A 0A5EA1AA BCE169CF 1658D556');
group(2, 3, '6F1DD8E2 C9350510 FF1A0462');
group(2, 4, '001A0510');
group(2, 7, 'D4A6F4E0');
group(2, 13, '81013346 9C41C291');
group(3, 3, '536CC681 77430147 5371F6AF 51DC08FF E57C41D3 B8091EE1 4C33E991');
group(3, 4, '81266D65');
group(3, 8, '5A95E076');
group(4, 4, '35E4C73D AE7376B9 81DFEE96 F88C06B6 D20FE802 95C096FE 68B4779A');
group(4, 5, '12C3BEB3');
group(5, 5, 'BEDC0E63 36058ACF 906B8CDE 9D4760E2 7AC5A7ED');
group(5, 9, '1F4C85E5 54901EF0');
group(5, 13, '9A5A270E');
group(6, 6, 'A4F84ED6 B98A308F 9308F65C A789AAD2 C7DA0AE4 5A52D91A 4B9AAAE6 05B6E93A');
group(6, 7, '03151D45 C137A49E 979132A6');
group(6, 12, 'EA852B31');
group(7, 7, '59436873 183F2F87 672F8D3C B9DFECDE 04EE1CFE');
group(7, 8, '5850A6B0 C50F7C26');
group(8, 8, '462B21C1 EA481EE1');
group(8, 9, 'EE911EC4 180EE032');
group(9, 9, '728B0A9C B19C109E C76747AD 296F5884');
group(10, 10, '97E5CE29 F771E6E1');
group(10, 11, '6ADBD1BB');
group(12, 12, 'DD374D30');
group(12, 13, 'BDE7CDED');
group(13, 13, 'AFAFB89B B2F413D3');

// Seen standing in the Mittelholzer aerials of 1919 with a roof that matches
// the survey. The same bound as the register's first period, from a photograph.
// Probable identifications, never a construction year. See docs/history-dates.md.
export const standing1919 = 'ADDAAE15 AD575981 56E466BA';
group(1, 1, standing1919);
