import Foundation
import AVFoundation
import AppKit
let args=CommandLine.arguments
let source=URL(fileURLWithPath:args[1]),dest=URL(fileURLWithPath:args[2]),poster=URL(fileURLWithPath:args[3])
let asset=AVURLAsset(url:source)
let videos=asset.tracks(withMediaType:.video)
guard let track=videos.first else { fatalError("No video track") }
let composition=AVMutableComposition()
let video=composition.addMutableTrack(withMediaType:.video,preferredTrackID:kCMPersistentTrackID_Invalid)!
try video.insertTimeRange(CMTimeRange(start:.zero,duration:asset.duration),of:track,at:.zero)
video.preferredTransform=track.preferredTransform
try? FileManager.default.removeItem(at:dest)
let session=AVAssetExportSession(asset:composition,presetName:AVAssetExportPresetPassthrough)!
session.outputURL=dest;session.outputFileType = .mp4;session.shouldOptimizeForNetworkUse=true
let done=DispatchSemaphore(value:0);session.exportAsynchronously{done.signal()};done.wait()
guard session.status == .completed else { fatalError(String(describing:session.error)) }
let output=AVURLAsset(url:dest),generator=AVAssetImageGenerator(asset:output);generator.appliesPreferredTrackTransform=true
let seconds=CMTimeGetSeconds(output.duration),time=CMTime(seconds:min(16, seconds * 0.9),preferredTimescale:600)
let frame=try generator.copyCGImage(at:time,actualTime:nil),bitmap=NSBitmapImageRep(cgImage:frame)
try bitmap.representation(using:.jpeg,properties:[.compressionFactor:0.9])!.write(to:poster)
let size=track.naturalSize
print("Prepared silent original video: \(size.width)x\(size.height), \(seconds)s, \(output.tracks(withMediaType:.audio).count) audio tracks")
