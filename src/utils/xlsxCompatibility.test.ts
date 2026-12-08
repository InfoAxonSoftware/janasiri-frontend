import { describe, expect, it } from 'vitest'
import * as XLSX from 'xlsx'

describe('SheetJS compatibility', () => {
  it('round-trips an array-of-arrays workbook using the existing import/export API', () => {
    const workbook = XLSX.utils.book_new()
    const worksheet = XLSX.utils.aoa_to_sheet([
      ['SKU', 'Quantity'],
      ['MPL001', 10],
    ])

    XLSX.utils.book_append_sheet(workbook, worksheet, 'Import')

    const fileContents = XLSX.write(workbook, {
      bookType: 'xlsx',
      type: 'array',
    })
    const importedWorkbook = XLSX.read(fileContents, { type: 'array' })
    const importedRows = XLSX.utils.sheet_to_json(
      importedWorkbook.Sheets.Import,
      { header: 1, raw: false },
    )

    expect(importedRows).toEqual([
      ['SKU', 'Quantity'],
      ['MPL001', '10'],
    ])
  })
})