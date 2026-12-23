#!/usr/bin/env swift
// Renders the 1280x640 picture GitHub shows when the repository is shared (Settings > General >
// Social preview), with --header, the home page's 1200x514 header image, and, with --app-store, the
// same header at 3840x1646 for the App Store product page's Header asset. Opaque, no alpha.
// Both draw the site's dark background, the icon, "Etunim" in Avenir Next Bold, and "Keep your count."
// in Avenir Next Regular in the dark accent, with faint rings either side in the colors of the app's
// Seconds, Reps and Sets rings (dark appearance).
// Usage: swift scripts/make-social-preview.swift <icon-1024.png> <output.png> [--header | --app-store] [--guides]
//   swift scripts/make-social-preview.swift images/etunim_icon.png social-preview.png
//   swift scripts/make-social-preview.swift images/etunim_icon.png screenshots/web/header/header-1200x514.png --header
//   swift scripts/make-social-preview.swift images/etunim_icon.png ~/Downloads/app-store-header-3840x1646.png --app-store
// <icon-1024.png> is the app icon exported at 1024x1024 from Icon Composer (images/etunim_icon.png).
// --guides draws the 40 px border GitHub may crop (for checking only; never upload that one).
// The social preview is uploaded in GitHub's web UI, and the App Store header in App Store Connect;
// neither is committed.
// Needs macOS (Core Text and the system's Avenir Next).
import CoreGraphics
import CoreText
import Foundation
import ImageIO
import UniformTypeIdentifiers

let args = Array(CommandLine.arguments.dropFirst())
let paths = args.filter { !$0.hasPrefix("--") }
guard paths.count == 2, args.allSatisfy({ !$0.hasPrefix("--") || ["--guides", "--header", "--app-store"].contains($0) }) else {
    FileHandle.standardError.write(Data("Usage: make-social-preview.swift <icon-1024.png> <output.png> [--header | --app-store] [--guides]\n".utf8))
    exit(2)
}
let iconURL = URL(fileURLWithPath: paths[0])
let outURL = URL(fileURLWithPath: paths[1])
let guides = args.contains("--guides")
let appStore = args.contains("--app-store")
let header = appStore || args.contains("--header")

guard let iconSource = CGImageSourceCreateWithURL(iconURL as CFURL, nil),
      let icon = CGImageSourceCreateImageAtIndex(iconSource, 0, nil) else {
    FileHandle.standardError.write(Data("Cannot read icon: \(iconURL.path)\n".utf8))
    exit(1)
}
guard icon.width == 1024, icon.height == 1024 else {
    FileHandle.standardError.write(Data("The icon is \(icon.width)x\(icon.height), expected 1024x1024.\n".utf8))
    exit(1)
}

let (width, height) = appStore ? (3840, 1646) : header ? (1200, 514) : (1280, 640)
let name = "Etunim"
let phrase = "Keep your count."
let sRGB = CGColorSpace(name: CGColorSpace.sRGB)!

func rgb(_ hex: UInt32, _ alpha: CGFloat = 1) -> CGColor {
    CGColor(
        colorSpace: sRGB,
        components: [
            CGFloat((hex >> 16) & 0xFF) / 255, CGFloat((hex >> 8) & 0xFF) / 255, CGFloat(hex & 0xFF) / 255, alpha,
        ]
    )!
}

let background = rgb(0x111214) // the site's dark background
let accent = 0xFF7A1A as UInt32 // the dark accent, AccentColor and RingReps
let ringColors: [UInt32] = [0xFFA552, 0xFF7A1A, 0xD9480F] // RingSeconds, RingReps, RingSets (dark), outer to inner
let paper = rgb(0xECECEE) // the site's dark text
let nameFont = "AvenirNext-Bold"
let phraseFont = "AvenirNext-Regular"

func font(_ postScriptName: String, _ size: CGFloat) -> CTFont {
    let f = CTFontCreateWithName(postScriptName as CFString, size, nil)
    let actual = CTFontCopyPostScriptName(f) as String
    guard actual == postScriptName else {
        FileHandle.standardError.write(Data("Font \(postScriptName) is not installed (got \(actual)).\n".utf8))
        exit(1)
    }
    return f
}

func line(_ text: String, _ font: CTFont, _ color: CGColor, kern: CGFloat = 0) -> CTLine {
    let attributes: [NSAttributedString.Key: Any] = [
        NSAttributedString.Key(kCTFontAttributeName as String): font,
        NSAttributedString.Key(kCTForegroundColorAttributeName as String): color,
        NSAttributedString.Key(kCTKernAttributeName as String): kern,
    ]
    return CTLineCreateWithAttributedString(NSAttributedString(string: text, attributes: attributes))
}

/// Typographic width and ascent/descent of a line.
func metrics(_ l: CTLine) -> (width: CGFloat, ascent: CGFloat, descent: CGFloat) {
    var ascent: CGFloat = 0, descent: CGFloat = 0, leading: CGFloat = 0
    let width = CGFloat(CTLineGetTypographicBounds(l, &ascent, &descent, &leading))
    return (width, ascent, descent)
}

/// Draws a line with its baseline at y (CoreGraphics coordinates, origin bottom-left).
func draw(_ l: CTLine, x: CGFloat, baseline y: CGFloat, in ctx: CGContext) {
    ctx.textPosition = CGPoint(x: x, y: y)
    CTLineDraw(l, ctx)
}

guard let ctx = CGContext(
    data: nil, width: width, height: height, bitsPerComponent: 8, bytesPerRow: 0,
    space: sRGB, bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue
) else {
    FileHandle.standardError.write(Data("Cannot make the drawing context.\n".utf8))
    exit(1)
}
let w = CGFloat(width), h = CGFloat(height)

// GitHub may crop about 40 px at each edge; the key art stays well inside that. The header's box keeps
// the social preview's proportions of art to height, and scales with the header's width.
let crop = CGRect(x: 40, y: 40, width: w - 80, height: h - 80)
let box = header
    ? CGRect(x: w * 110 / 1200, y: h * 150 / 640, width: w - w * 220 / 1200, height: h * 340 / 640)
    : CGRect(x: 120, y: 150, width: w - 240, height: h - 300)

// Background, with a soft glow behind the key art.
ctx.setFillColor(background)
ctx.fill(CGRect(x: 0, y: 0, width: w, height: h))
let glow = CGGradient(colorsSpace: sRGB, colors: [rgb(accent, 0.16), rgb(accent, 0)] as CFArray, locations: [0, 1])!
let glowCenter = CGPoint(x: box.midX, y: box.midY)
ctx.drawRadialGradient(glow, startCenter: glowCenter, startRadius: 0, endCenter: glowCenter,
                       endRadius: box.width * 0.75, options: [])

// Key art: icon left, name and phrase right, the group centred in the box.
let iconSide = box.height
let gap = iconSide * 0.14
var nameSize = iconSide * 0.40
var phraseSize = iconSide * 0.15
var nameLine = line(name, font(nameFont, nameSize), paper, kern: nameSize * 0.01)
var phraseLine = line(phrase, font(phraseFont, phraseSize), rgb(accent), kern: phraseSize * 0.02)
let textWidth = max(metrics(nameLine).width, metrics(phraseLine).width)
let available = box.width - iconSide - gap
if textWidth > available {
    let scale = available / textWidth
    nameSize *= scale; phraseSize *= scale
    nameLine = line(name, font(nameFont, nameSize), paper, kern: nameSize * 0.01)
    phraseLine = line(phrase, font(phraseFont, phraseSize), rgb(accent), kern: phraseSize * 0.02)
}
let nm = metrics(nameLine), pm = metrics(phraseLine)
let groupWidth = iconSide + gap + max(nm.width, pm.width)
let x0 = box.midX - groupWidth / 2

// Decoration: three faint concentric rings either side of the group, at its middle, running off the
// edge. They stop short of the group, so they never sit behind the icon or the words.
let pad = h * 0.06
let ringWidth = h * 0.028
let ringStep = ringWidth * 1.9
let outerRadius = h * 0.30
let groupEnd = x0 + groupWidth
ctx.setLineWidth(ringWidth)
for centerX in [x0 - pad - outerRadius - ringWidth / 2, groupEnd + pad + outerRadius + ringWidth / 2] {
    for (index, color) in ringColors.enumerated() {
        let radius = outerRadius - CGFloat(index) * ringStep
        ctx.setStrokeColor(rgb(color, 0.30))
        ctx.strokeEllipse(in: CGRect(x: centerX - radius, y: box.midY - radius, width: radius * 2, height: radius * 2))
    }
}

ctx.draw(icon, in: CGRect(x: x0, y: box.midY - iconSide / 2, width: iconSide, height: iconSide))
let textX = x0 + iconSide + gap
let lineGap = phraseSize * 0.55
let blockHeight = nm.ascent + nm.descent + lineGap + pm.ascent + pm.descent
let top = box.midY + blockHeight / 2
draw(nameLine, x: textX, baseline: top - nm.ascent, in: ctx)
draw(phraseLine, x: textX, baseline: top - nm.ascent - nm.descent - lineGap - pm.ascent, in: ctx)

if guides && !header {
    ctx.setStrokeColor(rgb(0x00FF66))
    ctx.setLineWidth(2)
    ctx.stroke(crop)
}

guard let image = ctx.makeImage(),
      let dest = CGImageDestinationCreateWithURL(outURL as CFURL, UTType.png.identifier as CFString, 1, nil) else {
    FileHandle.standardError.write(Data("Cannot write \(outURL.path)\n".utf8))
    exit(1)
}
CGImageDestinationAddImage(dest, image, nil)
guard CGImageDestinationFinalize(dest) else {
    FileHandle.standardError.write(Data("Cannot write \(outURL.path)\n".utf8))
    exit(1)
}
print("\(outURL.lastPathComponent) \(width)x\(height)")
