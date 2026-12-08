import XLSX from 'xlsx'
import { jsPDF } from 'jspdf'
import { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, HeadingLevel, AlignmentType } from 'docx'

const columns = [
  { key: 'order_no', label: '订单号' },
  { key: 'type', label: '类型' },
  { key: 'amount', label: '金额' },
  { key: 'status', label: '状态' },
  { key: 'remark', label: '备注' },
  { key: 'created_at', label: '创建时间' }
]

export function buildExcel(rows) {
  const data = rows.map((row) => ({
    订单号: row.order_no,
    类型: row.type,
    金额: Number(row.amount),
    状态: row.status,
    备注: row.remark,
    创建时间: row.created_at
  }))
  const sheet = XLSX.utils.json_to_sheet(data.length ? data : [{ 提示: '暂无订单数据' }])
  sheet['!cols'] = [{ wch: 26 }, { wch: 10 }, { wch: 10 }, { wch: 12 }, { wch: 40 }, { wch: 22 }]
  const book = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(book, sheet, '订单明细')
  return XLSX.write(book, { type: 'buffer', bookType: 'xlsx' })
}

export function buildPdf(rows) {
  const doc = new jsPDF()
  doc.setFillColor(251, 114, 153)
  doc.rect(0, 0, 210, 28, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFontSize(18)
  doc.text('girigiri Orders Report', 14, 18)
  doc.setTextColor(24, 25, 28)
  doc.setFontSize(11)
  doc.text(`Generated: ${new Date().toLocaleString('zh-CN')}`, 14, 38)
  doc.text(`Total records: ${rows.length}`, 14, 45)

  let y = 58
  rows.slice(0, 18).forEach((row, index) => {
    if (y > 270) {
      doc.addPage()
      y = 20
    }
    doc.setFont('helvetica', 'bold')
    doc.text(`${index + 1}. ${row.order_no}`, 14, y)
    doc.setFont('helvetica', 'normal')
    doc.text(`${row.type} | ${row.amount} | ${row.status}`, 70, y)
    y += 10
  })
  if (!rows.length) doc.text('No order data.', 14, 60)
  return Buffer.from(doc.output('arraybuffer'))
}

export async function buildWord(rows) {
  const header = new TableRow({
    children: columns.map((col) => new TableCell({
      children: [new Paragraph({ children: [new TextRun({ text: col.label, bold: true })] })]
    }))
  })
  const body = rows.slice(0, 30).map((row) => new TableRow({
    children: columns.map((col) => new TableCell({
      children: [new Paragraph(String(row[col.key] ?? ''))]
    }))
  }))

  const doc = new Document({
    sections: [{
      children: [
        new Paragraph({ heading: HeadingLevel.HEADING_1, alignment: AlignmentType.CENTER, children: [new TextRun('girigiri 平台订单报表')] }),
        new Paragraph(`生成时间：${new Date().toLocaleString('zh-CN')}`),
        new Paragraph(`订单数量：${rows.length}`),
        new Table({ rows: [header, ...body] })
      ]
    }]
  })
  return Packer.toBuffer(doc)
}
