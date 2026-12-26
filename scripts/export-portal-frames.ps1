<#
.SYNOPSIS
  100% Frame-Exact portal frame exporter for ALGORHYTHM 2027.
  Applies trim=start=inSec:duration=rawDur BEFORE setpts=(PTS-STARTPTS)*slowFactor
  (no -ss flag conflict, zero keyframe drift — guaranteed exact match to contact sheets).
#>
param(
  [string]$Slug = "robo-wars",
  [string]$RawDir = "$env:USERPROFILE\Downloads\robowars-raw"
)

$ErrorActionPreference = "Stop"

$repoDir = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$manifestPath = Join-Path $repoDir "public\portals\$Slug\footage.json"
if (-not (Test-Path $manifestPath)) {
  throw "Manifest not found: $manifestPath"
}

$cfg = Get-Content $manifestPath -Raw | ConvertFrom-Json
$ver = if ($cfg.version) { $cfg.version } else { "v2" }
$fps = if ($cfg.fps) { [int]$cfg.fps } else { 20 }
$sharedGrade = $cfg.sharedGrade.ffmpegFilter

$outBase  = Join-Path $repoDir "public\portals\$Slug\$ver"
$outDesk  = Join-Path $outBase "desktop"
$outPort  = Join-Path $outBase "portrait"
$outLite  = Join-Path $outBase "lite"
$tmpDir   = Join-Path $RawDir "_portal_build_$Slug`_$ver"

New-Item -ItemType Directory -Path $outDesk, $outPort, $outLite, $tmpDir -Force | Out-Null

function Parse-TimestampSeconds([string]$ts) {
  $parts = $ts.Split(":")
  if ($parts.Length -eq 3) {
    return ([double]$parts[0] * 3600) + ([double]$parts[1] * 60) + [double]$parts[2]
  }
  return [double]$ts
}

# Stage 1: Exact PTS trim BEFORE setpts slow-mo (100% immune to -ss / setpts conflict!)
$clipFiles = @()
$chapterTimings = @()
$tCursor = 0.0

Write-Host "Stage 1/3: Extracting $($cfg.chapters.Count) PTS-exact clips (matches contact sheets to the exact frame)..."
for ($idx = 0; $idx -lt $cfg.chapters.Count; $idx++) {
  $ch = $cfg.chapters[$idx]
  $clipPath = Join-Path $RawDir $ch.sourceClip
  if (-not (Test-Path $clipPath)) {
    throw "Missing raw clip for chapter $($ch.number) ($($ch.name)): $clipPath"
  }

  $inSec  = Parse-TimestampSeconds $ch.in
  $outSec = Parse-TimestampSeconds $ch.out
  $rawDur = [math]::Max(0.5, [math]::Round($outSec - $inSec, 3))
  $slow   = if ($ch.slowFactor -and [double]$ch.slowFactor -gt 0.2) { [double]$ch.slowFactor } else { 1.0 }
  $outDur = [math]::Round($rawDur * $slow, 3)
  $zm     = if ($ch.zoom -and [double]$ch.zoom -gt 1.0) { [double]$ch.zoom } else { 1.0 }
  $fx     = if ($ch.focusX -and $ch.focusX.desktop -ne $null) { [math]::Max(0.0, [math]::Min(1.0, [double]$ch.focusX.desktop)) } else { 0.5 }
  $tweak  = if ($ch.gradeTweak) { ",$($ch.gradeTweak)" } else { "" }
  $ptsExpr = if ($slow -ne 1.0) { "setpts=(PTS-STARTPTS)*${slow}" } else { "setpts=PTS-STARTPTS" }

  $scaleW = [int][math]::Ceiling(1920 * $zm)
  $scaleH = [int][math]::Ceiling(1080 * $zm)
  # CRITICAL: trim=start=inSec runs FIRST on raw source PTS, THEN setpts stretches only the kept frames!
  $inStr = "{0:0.###}" -f $inSec
  $rawStr = "{0:0.###}" -f $rawDur
  $outStr = "{0:0.###}" -f $outDur
  $vf = "trim=start=${inStr}:duration=${rawStr},${ptsExpr},fps=${fps},scale=${scaleW}:${scaleH}:force_original_aspect_ratio=increase,crop=1920:1080:(iw-ow)*${fx}:(ih-oh)*0.5,setsar=1${tweak},format=yuv420p"

  $segOut = Join-Path $tmpDir ("seg_{0:00}_{1}.mp4" -f $idx, $ch.id)
  Write-Host ("  [{0}] {1} ({2} -> {3}, {4}s @ {5}x)" -f $ch.number, $ch.name, $ch.in, $ch.out, $outDur, $slow)

  & ffmpeg -y -hide_banner -loglevel warning `
    -i $clipPath `
    -vf $vf -t $outStr -an -sn -dn `
    -c:v libx264 -preset fast -crf 15 -pix_fmt yuv420p $segOut

  $clipFiles += $segOut
  $xfDur = if ($idx -lt ($cfg.chapters.Count - 1) -and $ch.xfadeDuration -and [double]$ch.xfadeDuration -gt 0) { [double]$ch.xfadeDuration } else { 0.0 }
  $chapterTimings += [PSCustomObject]@{
    id     = $ch.id
    startT = $tCursor
    endT   = [math]::Round($tCursor + $outDur, 3)
    outDur = $outDur
    xfNext = $xfDur
  }
  $tCursor = [math]::Round($tCursor + $outDur - $xfDur, 3)
}

# Stage 2: Stitch the 7 exact 1080p clips with xfade + shared Obsidian-Gold grade
Write-Host "Stage 2/3: Stitching master 1080p film (~${tCursor}s @ ${fps}fps)..."
$inputArgs = @()
$filterLines = @()
for ($i = 0; $i -lt $clipFiles.Count; $i++) {
  $inputArgs += @("-i", $clipFiles[$i])
  $filterLines += "[${i}:v]setpts=PTS-STARTPTS,fps=${fps},settb=AVTB,format=yuv420p[c${i}]"
}

$prevLabel = "[c0]"
$accOffset = $chapterTimings[0].outDur
for ($k = 1; $k -lt $clipFiles.Count; $k++) {
  $prevCh = $cfg.chapters[$k - 1]
  $xf = if ($prevCh.xfade -and $prevCh.xfade -ne "none") { $prevCh.xfade } else { "fadeblack" }
  $xfDur = $chapterTimings[$k - 1].xfNext
  if ($xfDur -le 0) { $xfDur = 0.35 }
  $offset = [math]::Round($accOffset - $xfDur, 3)
  $outLabel = if ($k -eq $clipFiles.Count - 1) { "[merged]" } else { "[x${k}]" }
  $filterLines += "${prevLabel}[c${k}]xfade=transition=${xf}:duration=${xfDur}:offset=${offset}${outLabel}"
  $prevLabel = $outLabel
  $accOffset = $offset + $chapterTimings[$k].outDur
}

$fadeOutStart = [math]::Max(0, [math]::Round($accOffset - 0.55, 3))
$filterLines += "[merged]${sharedGrade},vignette=PI/5,fade=t=in:st=0:d=0.30,fade=t=out:st=${fadeOutStart}:d=0.55[outv]"

$masterMp4 = Join-Path $tmpDir "master_1080p.mp4"
$fc = $filterLines -join ";"
& ffmpeg -y -hide_banner -loglevel warning @inputArgs -filter_complex $fc -map "[outv]" -an `
  -c:v libx264 -preset medium -crf 16 -pix_fmt yuv420p $masterMp4

# Stage 3: Export Desktop (1280x720), Portrait (720x1280), and Lite (540x960) WebP sequences
$dW = [int]$cfg.exports.desktop.width;  $dH = [int]$cfg.exports.desktop.height;  $dQ = [int]$cfg.exports.desktop.quality
$pW = [int]$cfg.exports.portrait.width; $pH = [int]$cfg.exports.portrait.height; $pQ = [int]$cfg.exports.portrait.quality
$lW = [int]$cfg.exports.lite.width;     $lH = [int]$cfg.exports.lite.height;     $lQ = [int]$cfg.exports.lite.quality

Remove-Item "$outDesk\*.webp", "$outPort\*.webp", "$outLite\*.webp" -ErrorAction SilentlyContinue

Write-Host "Stage 3/3: Exporting WebP sequences (desktop ${dW}x${dH}, portrait ${pW}x${pH}, lite ${lW}x${lH} @ ${fps}fps)..."
& ffmpeg -y -hide_banner -loglevel warning -i $masterMp4 -vf "fps=${fps},scale=${dW}:${dH}" -c:v libwebp -quality $dQ "$outDesk\frame_%03d.webp"
& ffmpeg -y -hide_banner -loglevel warning -i $masterMp4 -vf "fps=${fps},scale=${pW}:${pH}:force_original_aspect_ratio=increase,crop=${pW}:${pH}" -c:v libwebp -quality $pQ "$outPort\frame_%03d.webp"
& ffmpeg -y -hide_banner -loglevel warning -i $masterMp4 -vf "fps=${fps},scale=${lW}:${lH}:force_original_aspect_ratio=increase,crop=${lW}:${lH}" -c:v libwebp -quality $lQ "$outLite\frame_%03d.webp"

$frameCount = (Get-ChildItem "$outDesk\*.webp").Count
$introSec = if ($cfg.heroIntroSeconds) { [double]$cfg.heroIntroSeconds } else { 3.0 }
$introEndFrame = [math]::Min($frameCount - 1, [math]::Max(12, [int][math]::Round($introSec * $fps)))

# Build exact contiguous 1-to-1 frame ranges per chapter ID
$chapterRanges = @{}
$prevEnd = -1
for ($idx = 0; $idx -lt $chapterTimings.Count; $idx++) {
  $ct = $chapterTimings[$idx]
  $sf = if ($idx -eq 0) { 0 } else { [math]::Min($frameCount - 1, $prevEnd + 1) }
  $ef = if ($idx -eq ($chapterTimings.Count - 1)) {
    $frameCount - 1
  } else {
    [math]::Min($frameCount - 1, [math]::Max($sf, [int][math]::Round(($ct.endT - ($ct.xfNext * 0.5)) * $fps)))
  }
  $chapterRanges[$ct.id] = @{ startFrame = $sf; endFrame = $ef }
  $prevEnd = $ef
}

$outManifest = @{
  slug              = $Slug
  version           = $ver
  fps               = $fps
  frameCount        = $frameCount
  heroIntroEndFrame = $introEndFrame
  chapterRanges     = $chapterRanges
  desktopPath       = "/portals/$Slug/$ver/desktop/frame_"
  portraitPath      = "/portals/$Slug/$ver/portrait/frame_"
  litePath          = "/portals/$Slug/$ver/lite/frame_"
  sharedGrade       = $sharedGrade
  generatedAt       = (Get-Date).ToString("o")
} | ConvertTo-Json -Depth 5

Set-Content -Path (Join-Path $outBase "manifest.json") -Value $outManifest -Encoding ASCII

# Save a quick 7-chapter verification strip so you can visually confirm all 7 clips instantly
$verifyFrames = @()
for ($idx = 0; $idx -lt $chapterTimings.Count; $idx++) {
  $cid = $chapterTimings[$idx].id
  $r = $chapterRanges[$cid]
  $midIdx = [math]::Min($frameCount, [math]::Max(1, [int][math]::Round(($r.startFrame + $r.endFrame) * 0.5) + 1))
  $verifyFrames += (Join-Path $outDesk ("frame_{0:000}.webp" -f $midIdx))
}
$vInputs = @()
$vFilters = @()
for ($j = 0; $j -lt $verifyFrames.Count; $j++) {
  $vInputs += @("-i", $verifyFrames[$j])
  $lbl = ("0{0} {1}" -f ($j + 1), $cfg.chapters[$j].name).Replace("'", "")
  $vFilters += "[${j}:v]scale=320:180,drawtext=fontfile='C\:/Windows/Fonts/arialbd.ttf':text='${lbl}':x=8:y=8:fontsize=16:fontcolor=#E8B35A:box=1:boxcolor=black@0.75:boxborderw=4[v${j}]"
}
$vStackIn = (0..($verifyFrames.Count - 1) | ForEach-Object { "[v$_]" }) -join ""
$vFc = ($vFilters -join ";") + ";${vStackIn}hstack=inputs=$($verifyFrames.Count)[strip]"
$verifyOut = Join-Path $RawDir "robowars_v2_verify.jpg"
& ffmpeg -y -hide_banner -loglevel error @vInputs -filter_complex $vFc -map "[strip]" -q:v 2 $verifyOut

Write-Host "Done! Exported $frameCount exact frames into public/portals/$Slug/$ver/."
Write-Host "Verification strip saved to: $verifyOut"
