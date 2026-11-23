import Foundation
import AVFoundation

guard CommandLine.arguments.count >= 3 else {
  fputs("Usage: swift export-silent-press.swift SOURCE DESTINATION [SECONDS]\n", stderr)
  exit(2)
}

let source = URL(fileURLWithPath: CommandLine.arguments[1])
let destination = URL(fileURLWithPath: CommandLine.arguments[2])
let requestedSeconds = CommandLine.arguments.count > 3 ? Double(CommandLine.arguments[3]) ?? 8 : 8
let asset = AVURLAsset(url: source)
guard let video = asset.tracks(withMediaType: .video).first else {
  fputs("The source has no video track.\n", stderr)
  exit(1)
}

let duration = min(requestedSeconds, CMTimeGetSeconds(asset.duration))
let composition = AVMutableComposition()
guard let videoOnly = composition.addMutableTrack(withMediaType: .video,
                                                   preferredTrackID: kCMPersistentTrackID_Invalid) else {
  fputs("Unable to create a video-only composition.\n", stderr)
  exit(1)
}
try videoOnly.insertTimeRange(CMTimeRange(start: .zero,
                                          duration: CMTime(seconds: duration, preferredTimescale: 600)),
                              of: video, at: .zero)
videoOnly.preferredTransform = video.preferredTransform

try? FileManager.default.removeItem(at: destination)
guard let export = AVAssetExportSession(asset: composition, presetName: AVAssetExportPresetPassthrough) else {
  fputs("Unable to create a passthrough export.\n", stderr)
  exit(1)
}
export.outputURL = destination
export.outputFileType = .mp4
export.shouldOptimizeForNetworkUse = true
let done = DispatchSemaphore(value: 0)
export.exportAsynchronously { done.signal() }
done.wait()
guard export.status == .completed else {
  fputs("Export failed: \(String(describing: export.error))\n", stderr)
  exit(1)
}
print("Exported \(duration) seconds of video without an audio track to \(destination.path)")
