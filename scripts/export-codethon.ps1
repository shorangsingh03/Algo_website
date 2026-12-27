<#
.SYNOPSIS
  All-in-one Codethon pipeline:
  1) Masters bgm.mp3 (trims quiet intro, EBU R128 loudness norm, crisp limiter)
  2) Extracts 9 PTS-exact shots (zero keyframe drift, zero human faces, zero GRIP SHOES)
  3) Exports 20fps desktop/portrait/lite WebP sequences + 1-to-1 7-chapter manifest.json
  4) Renders & opens codethon_final_preview.mp4 with the mastered BGM synced
#>
param(
  [string]$RawDir = "$env:USERPROFILE\Downloads\codethon-raw"
)

$ErrorActionPreference = "Stop"

$repoDir = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$manifestPath = Join-Path $repoDir "public\portals\codethon\footage.json"
if (-not (Test-Path $manifestPath)) {
  throw "Manifest not found: $manifestPath"
}

$cfg = Get-Content $manifestPath -Raw | ConvertFrom-Json
$ver = if ($cfg.version) { $cfg.version } else { "v2" }
$fps = if ($cfg.fps) { [int]$cfg.fps } else { 20 }
$sharedGrade = $cfg.sharedGrade.ffmpegFilter

$outBase  = Join-Path $repoDir "public\portals\codethon\$ver"
$outDesk  = Join-Path $outBase "desktop"
$outPort  = Join-Path $outBase "portrait"
$outLite  = Join-Path $outBase "lite"
$tmpDir   = Join-Path $RawDir "_codethon_final_build"

New-Item -ItemType Directory -Path $outDesk, $outPort, $outLite, $tmpDir -Force | Out-Null

# Stage 1: Master Codethon BGM cleanly (idempotent using bgm_raw.mp3 backup)
$pubBgm = Join-Path $repoDir "public\portals\codethon\bgm.mp3"
$rawBgm = Join-Path $RawDir "bgm.mp3"
$bakBgm = Join-Path $RawDir "bgm_raw.mp3"

if (-not (Test-Path $bakBgm)) {
  if (Test-Path $rawBgm) { Copy-Item $rawBgm $bakBgm -Force }
  elseif (Test-Path $pubBgm) { Copy-Item $pubBgm $bakBgm -Force }
}

if (Test-Path $bakBgm) {
  Write-Host "Stage 1/4: Mastering Codethon BGM (skipping quiet intro, -14 LUFS clean limiter)..."
  $bgmDurRaw = (& ffprobe -v error -show_entries format=duration -of csv=p=0 $bakBgm).Trim()
  $bgmDur = if ($bgmDurRaw -as [double]) { [double]$bgmDurRaw } else { 120.0 }
  $trimHead = if ($bgmDur -gt 48.0) { 16.0 } else { 0.0 }
  $keepDur = [math]::Max(20.0, [math]::Round($bgmDur - $trimHead - 2.0, 2))
  $fadeOutAt = [math]::Max(10.0, [math]::Round($keepDur - 2.2, 2))

  & ffmpeg -y -hide_banner -loglevel warning -ss $trimHead -t $keepDur -i $bakBgm `
    -af "highpass=f=32,loudnorm=I=-14:TP=-1.5:LRA=8,afade=t=in:st=0:d=1.2,afade=t=out:st=${fadeOutAt}:d=2.2,alimiter=limit=0.88" `
    -vn -c:a libmp3lame -b:a 192k $pubBgm
  Copy-Item $pubBgm $rawBgm -Force
  Write-Host "  Mastered BGM saved to: $pubBgm"
} else {
  Write-Warning "No bgm.mp3 found in $RawDir or public/portals/codethon/. Continuing without BGM mastering."
}

function Parse-Ts([string]$ts) {
  $p = $ts.Split(":")
  if ($p.Length -eq 3) { return ([double]$p[0] * 3600) + ([double]$p[1] * 60) + [double]$p[2] }
  return [double]$ts
}

function Resolve-Clip([string]$dir, [string]$fileName) {
  $exact = Join-Path $dir $fileName
  if (Test-Path $exact) { return $exact }
  $stem = [System.IO.Path]::GetFileNameWithoutExtension($fileName)
  $found = Get-ChildItem -Path $dir -Filter "${stem}.*" -File | Select-Object -First 1
  if ($found) { return $found.FullName }
  throw "Missing source clip '$fileName' inside $dir"
}

# Stage 2: Extract 9 PTS-exact 1080p shots & stitch master
Write-Host "Stage 2/4: Extracting $($cfg.chapters.Count) PTS-exact shots (zero faces, zero logos)..."
$clipFiles = @()
$shotTimings = @()
$tCursor = 0.0

for ($idx = 0; $idx -lt $cfg.chapters.Count; $idx++) {
  $ch = $cfg.chapters[$idx]
  $clipPath = Resolve-Clip $RawDir $ch.sourceClip

  $inSec  = Parse-Ts $ch.in
  $outSec = Parse-Ts $ch.out
  $rawDur = [math]::Max(0.5, [math]::Round($outSec - $inSec, 3))
  $slow   = if ($ch.slowFactor -and [double]$ch.slowFactor -gt 0.2) { [double]$ch.slowFactor } else { 1.0 }
  $outDur = [math]::Round($rawDur * $slow, 3)
  $zm     = if ($ch.zoom -and [double]$ch.zoom -gt 1.0) { [double]$ch.zoom } else { 1.0 }
  $fx     = if ($ch.focusX -and $ch.focusX.desktop -ne $null) { [math]::Max(0.0, [math]::Min(1.0, [double]$ch.focusX.desktop)) } else { 0.5 }
  $fy     = if ($ch.focusY -ne $null) { [math]::Max(0.0, [math]::Min(1.0, [double]$ch.focusY)) } else { 0.5 }
  $tweak  = if ($ch.gradeTweak) { ",$($ch.gradeTweak)" } else { "" }
  $ptsExpr = if ($slow -ne 1.0) { "setpts=(PTS-STARTPTS)*${slow}" } else { "setpts=PTS-STARTPTS" }

  $scaleW = [int][math]::Ceiling(1920 * $zm)
  $scaleH = [int][math]::Ceiling(1080 * $zm)
  $inStr  = "{0:0.###}" -f $inSec
  $rawStr = "{0:0.###}" -f $rawDur
  $outStr = "{0:0.###}" -f $outDur

  $vf = "trim=start=${inStr}:duration=${rawStr},${ptsExpr},fps=${fps},scale=${scaleW}:${scaleH}:force_original_aspect_ratio=increase,crop=1920:1080:(iw-ow)*${fx}:(ih-oh)*${fy},setsar=1${tweak},format=yuv420p"

  $segOut = Join-Path $tmpDir ("seg_{0:00}_{1}.mp4" -f $idx, $ch.id)
  Write-Host ("  [{0}] {1} ({2} -> {3}, {4}s @ {5}x)" -f $ch.number, $ch.name, $ch.in, $ch.out, $outDur, $slow)

  & ffmpeg -y -hide_banner -loglevel warning `
    -i $clipPath `
    -vf $vf -t $outStr -an -sn -dn `
    -c:v libx264 -preset fast -crf 15 -pix_fmt yuv420p $segOut

  $clipFiles += $segOut
  $xfDur = if ($idx -lt ($cfg.chapters.Count - 1) -and $ch.xfadeDuration -and [double]$ch.xfadeDuration -gt 0) { [double]$ch.xfadeDuration } else { 0.0 }
  $chGroup = if ($ch.chapterId) { $ch.chapterId } else { $ch.id }
  $shotTimings += [PSCustomObject]@{
    chapterId = $chGroup
    id        = $ch.id
    startT    = $tCursor
    endT      = [math]::Round($tCursor + $outDur, 3)
    outDur    = $outDur
    xfNext    = $xfDur
  }
  $tCursor = [math]::Round($tCursor + $outDur - $xfDur, 3)
}

$inputArgs = @()
$filterLines = @()
for ($i = 0; $i -lt $clipFiles.Count; $i++) {
  $inputArgs += @("-i", $clipFiles[$i])
  $filterLines += "[${i}:v]setpts=PTS-STARTPTS,fps=${fps},settb=AVTB,format=yuv420p[c${i}]"
}

$prevLabel = "[c0]"
$accOffset = $shotTimings[0].outDur
for ($k = 1; $k -lt $clipFiles.Count; $k++) {
  $prevCh = $cfg.chapters[$k - 1]
  $xf = if ($prevCh.xfade -and $prevCh.xfade -ne "none") { $prevCh.xfade } else { "fadeblack" }
  $xfDur = $shotTimings[$k - 1].xfNext
  if ($xfDur -le 0) { $xfDur = 0.35 }
  $offset = [math]::Round($accOffset - $xfDur, 3)
  $outLabel = if ($k -eq $clipFiles.Count - 1) { "[merged]" } else { "[x${k}]" }
  $filterLines += "${prevLabel}[c${k}]xfade=transition=${xf}:duration=${xfDur}:offset=${offset}${outLabel}"
  $prevLabel = $outLabel
  $accOffset = $offset + $shotTimings[$k].outDur
}

$fadeOutStart = [math]::Max(0, [math]::Round($accOffset - 0.55, 3))
$filterLines += "[merged]${sharedGrade},vignette=PI/5,fade=t=out:st=${fadeOutStart}:d=0.55[outv]"

$masterMp4 = Join-Path $tmpDir "master_1080p.mp4"
$fc = $filterLines -join ";"
Write-Host "  Stitching master 1080p film (~$([math]::Round($accOffset,2))s @ ${fps}fps)..."
& ffmpeg -y -hide_banner -loglevel warning @inputArgs -filter_complex $fc -map "[outv]" -an `
  -c:v libx264 -preset medium -crf 16 -pix_fmt yuv420p $masterMp4

# Stage 3: Export WebP sequences + 7-chapter manifest.json
$dW = [int]$cfg.exports.desktop.width;  $dH = [int]$cfg.exports.desktop.height;  $dQ = [int]$cfg.exports.desktop.quality
$pW = [int]$cfg.exports.portrait.width; $pH = [int]$cfg.exports.portrait.height; $pQ = [int]$cfg.exports.portrait.quality
$lW = [int]$cfg.exports.lite.width;     $lH = [int]$cfg.exports.lite.height;     $lQ = [int]$cfg.exports.lite.quality

Remove-Item "$outDesk\*.webp", "$outPort\*.webp", "$outLite\*.webp" -ErrorAction SilentlyContinue

Write-Host "Stage 3/4: Exporting WebP sequences (desktop ${dW}x${dH}, portrait ${pW}x${pH}, lite ${lW}x${lH} @ ${fps}fps)..."
& ffmpeg -y -hide_banner -loglevel warning -i $masterMp4 -vf "fps=${fps},scale=${dW}:${dH}" -c:v libwebp -quality $dQ "$outDesk\frame_%03d.webp"
& ffmpeg -y -hide_banner -loglevel warning -i $masterMp4 -vf "fps=${fps},scale=${pW}:${pH}:force_original_aspect_ratio=increase,crop=${pW}:${pH}" -c:v libwebp -quality $pQ "$outPort\frame_%03d.webp"
& ffmpeg -y -hide_banner -loglevel warning -i $masterMp4 -vf "fps=${fps},scale=${lW}:${lH}:force_original_aspect_ratio=increase,crop=${lW}:${lH}" -c:v libwebp -quality $lQ "$outLite\frame_%03d.webp"

$frameCount = (Get-ChildItem "$outDesk\*.webp").Count
$introSec = if ($cfg.heroIntroSeconds) { [double]$cfg.heroIntroSeconds } else { 4.4 }
$introEndFrame = [math]::Min($frameCount - 1, [math]::Max(18, [int][math]::Round($introSec * $fps)))

# Group contiguous shots into the 7 website chapters cleanly
$orderedChapters = @()
foreach ($st in $shotTimings) {
  if ($orderedChapters -notcontains $st.chapterId) { $orderedChapters += $st.chapterId }
}

$chapterRanges = @{}
$prevEnd = -1
for ($ci = 0; $ci -lt $orderedChapters.Count; $ci++) {
  $cid = $orderedChapters[$ci]
  $lastShot = ($shotTimings | Where-Object { $_.chapterId -eq $cid } | Select-Object -Last 1)
  $sf = if ($ci -eq 0) { 0 } else { [math]::Min($frameCount - 1, $prevEnd + 1) }
  $ef = if ($ci -eq ($orderedChapters.Count - 1)) {
    $frameCount - 1
  } else {
    [math]::Min($frameCount - 1, [math]::Max($sf, [int][math]::Round(($lastShot.endT - ($lastShot.xfNext * 0.5)) * $fps)))
  }
  $chapterRanges[$cid] = @{ startFrame = $sf; endFrame = $ef }
  $prevEnd = $ef
}

$outManifest = @{
  slug              = "codethon"
  version           = $ver
  fps               = $fps
  frameCount        = $frameCount
  heroIntroEndFrame = $introEndFrame
  chapterRanges     = $chapterRanges
  desktopPath       = "/portals/codethon/$ver/desktop/frame_"
  portraitPath      = "/portals/codethon/$ver/portrait/frame_"
  litePath          = "/portals/codethon/$ver/lite/frame_"
  sharedGrade       = $sharedGrade
  generatedAt       = (Get-Date).ToString("o")
} | ConvertTo-Json -Depth 5

Set-Content -Path (Join-Path $outBase "manifest.json") -Value $outManifest -Encoding ASCII

# Stage 4: Render final preview MP4 with mastered BGM + open it
$previewOut = Join-Path $RawDir "codethon_final_preview.mp4"
Write-Host "Stage 4/4: Rendering final preview video with mastered BGM -> $previewOut"
if (Test-Path $pubBgm) {
  $audioFadeAt = [math]::Max(0, [math]::Round($accOffset - 1.5, 2))
  & ffmpeg -y -hide_banner -loglevel warning -i $masterMp4 -stream_loop -1 -i $pubBgm `
    -map 0:v:0 -map 1:a:0 -t ("{0:0.##}" -f $accOffset) `
    -af "volume=0.92,afade=t=in:st=0:d=0.6,afade=t=out:st=${audioFadeAt}:d=1.45,alimiter=limit=0.90" `
    -c:v copy -c:a aac -b:a 192k -shortest $previewOut
} else {
  Copy-Item $masterMp4 $previewOut -Force
}

Write-Host "`nDone! Exported $frameCount synced frames into public/portals/codethon/$ver/."
Write-Host "Preview video: $previewOut"
Start-Process $previewOut
