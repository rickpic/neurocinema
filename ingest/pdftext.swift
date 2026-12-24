// Q06 PDF text extraction with macOS PDFKit (system framework, nothing downloaded).
// Reads one PDF and prints JSON {pages: [{n, text, chars}], pageCount, encrypted, title?} on stdout.
// Resource caps: file size, page count and characters per page; encrypted or unreadable PDFs are refused, never guessed.
//   swiftc -O ingest/pdftext.swift -o ingest/build/pdftext && ingest/build/pdftext file.pdf
import Foundation
import PDFKit

let MAX_BYTES = 200 * 1024 * 1024, MAX_PAGES = 2000, MAX_CHARS_PAGE = 200_000
func fail(_ code: String, _ msg: String) -> Never {
  FileHandle.standardError.write((#"{"error":"\#(code)","detail":"\#(msg)"}"# + "\n").data(using: .utf8)!); exit(2)
}
guard CommandLine.arguments.count == 2 else { fail("usage", "pdftext <file.pdf>") }
let url = URL(fileURLWithPath: CommandLine.arguments[1])
guard let attrs = try? FileManager.default.attributesOfItem(atPath: url.path), let size = attrs[.size] as? Int else { fail("unreadable", "cannot stat file") }
if size > MAX_BYTES { fail("too_large", "file is \(size) bytes, limit \(MAX_BYTES)") }
guard let fh = try? FileHandle(forReadingFrom: url), let head = try? fh.read(upToCount: 5), head == Data("%PDF-".utf8) else { fail("not_pdf", "missing %PDF- header") }
guard let doc = PDFDocument(url: url) else { fail("unparsable", "PDFKit could not open the document") }
if doc.isEncrypted && doc.isLocked { fail("encrypted", "password-protected PDF") }
if doc.pageCount == 0 { fail("empty", "no pages") }
if doc.pageCount > MAX_PAGES { fail("too_many_pages", "\(doc.pageCount) pages, limit \(MAX_PAGES)") }
var pages: [[String: Any]] = []
for i in 0..<doc.pageCount {
  var t = doc.page(at: i)?.string ?? ""
  if t.count > MAX_CHARS_PAGE { t = String(t.prefix(MAX_CHARS_PAGE)) }
  pages.append(["n": i + 1, "text": t, "chars": t.count])
}
var out: [String: Any] = ["pageCount": doc.pageCount, "encrypted": doc.isEncrypted, "pages": pages, "extractor": "macOS PDFKit"]
if let title = doc.documentAttributes?[PDFDocumentAttribute.titleAttribute] as? String { out["title"] = title }
let data = try! JSONSerialization.data(withJSONObject: out, options: [.sortedKeys])
FileHandle.standardOutput.write(data)
