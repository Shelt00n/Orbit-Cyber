import AppKit
let dir=URL(fileURLWithPath:CommandLine.arguments[1])
for base in [16,32,128,256,512] {
for scale in [1,2] {
 let px=base*scale
 let rep=NSBitmapImageRep(bitmapDataPlanes:nil,pixelsWide:px,pixelsHigh:px,bitsPerSample:8,samplesPerPixel:4,hasAlpha:true,isPlanar:false,colorSpaceName:.deviceRGB,bytesPerRow:0,bitsPerPixel:0)!
 let ctx=NSGraphicsContext(bitmapImageRep:rep)!
 NSGraphicsContext.current=ctx
 let c=ctx.cgContext
 let factor=CGFloat(px)/1024
 c.scaleBy(x:factor,y:factor)
 let path=NSBezierPath(roundedRect:NSRect(x:76,y:76,width:872,height:872),xRadius:201,yRadius:201)
 NSColor(srgbRed:0.43,green:0.823,blue:0.76,alpha:1).setFill()
 path.fill()
 c.translateBy(x:512,y:512)
 c.rotate(by:0.60)
 NSColor(srgbRed:0.04,green:0.10,blue:0.12,alpha:1).setStroke()
 c.setLineWidth(51)
 c.strokeEllipse(in:CGRect(x:-238,y:-238,width:476,height:476))
 c.setLineWidth(31)
 c.strokeEllipse(in:CGRect(x:-409,y:-110,width:818,height:220))
 NSColor(srgbRed:0.04,green:0.10,blue:0.12,alpha:1).setFill()
 c.fillEllipse(in:CGRect(x:273,y:25,width:96,height:96))
 try rep.representation(using:.png,properties:[:])!.write(to:dir.appendingPathComponent("icon_\(base)x\(base)"+(scale==2 ? "@2x" : "")+".png"))
}}
