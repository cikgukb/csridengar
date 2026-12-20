import { esc } from "./article.js";
export function exportExcel(records) {
  const fields = [
    "rujukan",
    "dihantar_pada",
    "nama",
    "telefon",
    "negeri",
    "kategori",
    "jenis",
    "catatan",
    "status",
  ];
  const rows = [
    [
      "Rujukan",
      "Tarikh (UTC)",
      "Nama",
      "Telefon",
      "Negeri",
      "Kategori",
      "Jenis",
      "Catatan",
      "Status",
    ],
    ...records.map((r) => fields.map((k) => r[k])),
  ];
  const ns = "http://schemas.openxmlformats.org/",
    rel = ns + "officeDocument/2006/relationships",
    sheet = ns + "spreadsheetml/2006/main";
  const files = {};
  function put(path, xml) {
    files[path] = fflate.strToU8(
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' + xml,
    );
  }
  function link(type, target) {
    return `<Relationships xmlns="${ns}package/2006/relationships"><Relationship Id="rId1" Type="${rel}/${type}" Target="${target}"/></Relationships>`;
  }
  put(
    "[Content_Types].xml",
    `<Types xmlns="${ns}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`,
  );
  put("_rels/.rels", link("officeDocument", "xl/workbook.xml"));
  put("xl/_rels/workbook.xml.rels", link("worksheet", "worksheets/sheet1.xml"));
  put(
    "xl/workbook.xml",
    `<workbook xmlns="${sheet}" xmlns:r="${rel}"><sheets><sheet name="Pertanyaan" sheetId="1" r:id="rId1"/></sheets></workbook>`,
  );
  const xml = rows
    .map(
      (row, i) =>
        '<row r="' +
        (i + 1) +
        '">' +
        row
          .map(
            (value, j) =>
              '<c r="' +
              String.fromCharCode(65 + j) +
              (i + 1) +
              '" t="inlineStr"><is><t xml:space="preserve">' +
              esc(value).replace(/[\x00-\x1f]/g, " ") +
              "</t></is></c>",
          )
          .join("") +
        "</row>",
    )
    .join("");
  put(
    "xl/worksheets/sheet1.xml",
    `<worksheet xmlns="${sheet}"><cols><col min="1" max="7" width="28" customWidth="1"/><col min="8" max="8" width="60" customWidth="1"/><col min="9" max="9" width="20" customWidth="1"/></cols><sheetData>${xml}</sheetData><autoFilter ref="A1:I${rows.length}"/></worksheet>`,
  );
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([fflate.zipSync(files)], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }),
  );
  a.download =
    "iDengar-pertanyaan-" + new Date().toISOString().slice(0, 10) + ".xlsx";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
