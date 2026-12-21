// A store screenshot's caption, centred lines in the system font (SF Pro, as in the app): sharp's
// text only sees fonts fontconfig finds, which the system font isn't.
// showcase-caption <out.png> <width> <fontSize> <lineHeight> <#rrggbb> <line>...
import AppKit
import CoreText

let a = CommandLine.arguments
let width = Int(a[2])!
let size = CGFloat(Double(a[3])!)
let lineHeight = CGFloat(Double(a[4])!)
let hex = UInt32(a[5].dropFirst(), radix: 16)!
let lines = Array(a[6...])

let font = NSFont.systemFont(ofSize: size, weight: .bold)
let color = NSColor(
  srgbRed: CGFloat((hex >> 16) & 255) / 255, green: CGFloat((hex >> 8) & 255) / 255,
  blue: CGFloat(hex & 255) / 255, alpha: 1)

let height = Int(ceil(lineHeight * CGFloat(lines.count - 1) + size * 1.3))
let ctx = CGContext(
  data: nil, width: width, height: height, bitsPerComponent: 8, bytesPerRow: 0,
  space: CGColorSpace(name: CGColorSpace.sRGB)!,
  bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
for (i, text) in lines.enumerated() {
  let line = CTLineCreateWithAttributedString(
    NSAttributedString(string: text, attributes: [.font: font, .foregroundColor: color]))
  let w = CGFloat(CTLineGetTypographicBounds(line, nil, nil, nil))
  ctx.textPosition = CGPoint(
    x: (CGFloat(width) - w) / 2, y: CGFloat(height) - size - CGFloat(i) * lineHeight)
  CTLineDraw(line, ctx)
}
try! NSBitmapImageRep(cgImage: ctx.makeImage()!).representation(using: .png, properties: [:])!
  .write(to: URL(fileURLWithPath: a[1]))
