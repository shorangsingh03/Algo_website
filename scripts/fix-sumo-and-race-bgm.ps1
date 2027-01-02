<#
.SYNOPSIS
  1) Retunes Robo Race BGM (Max Brhon - Cyberpunk) starting at 51.5s (pure instrumental
     bass drop - skips the vocal line completely!)
  2) Re-exports cohesive dark-steel Robo Sumo frames + v2/manifest.json
  3) Renders updated preview MP4s for Robo Sumo & Robo Race in previews_tuned\
#>
param(
  [string]$RawDir = "$env:USERPROFILE\Downloads\arenas-raw"
)

$ErrorActionPreference = "Stop"

$dlDir      = "$env:USERPROFILE\Downloads"
$repoDir    = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$previewDir = Join-Path $RawDir "previews_tuned"
New-Item -ItemType Directory -Path $RawDir, $previewDir -Force | Out-Null

# 1. Fix Robo Race BGM -> pure instrumental drop at 51.5s (skips vocal lyric at 48-51s!)
Write-Host "=== STAGE 1/3: FIXING ROBO RACE BGM (PURE INSTRUMENTAL DROP @ 51.5s) ==="
$rrSrc = Get-ChildItem -Path $dlDir -File -ErrorAction SilentlyContinue | Where-Object {
  ($_.Name -like "*Max Brhon*" -or $_.Name -like "*Cyberpunk*" -or $_.Name -like "*iqoNoU-rm14*") -and
  (@(".mp3", ".m4a", ".webm", ".wav", ".opus", ".aac") -contains $_.Extension.ToLower())
} | Sort-Object LastWriteTime -Descending | Select-Object -First 1

$rrPubBgm = Join-Path $repoDir "public\portals\robo-race\bgm.mp3"
if ($rrSrc) {
  $dRaw = (& ffprobe -v error -show_entries format=duration -of csv=p=0 $rrSrc.FullName).Trim()
  $dur  = if ($dRaw -as [double]) { [double]$dRaw } else { 215.0 }
  $startAt = 51.5
  $keepDur = [math]::Max(30.0, [math]::Round($dur - $startAt - 2.0, 2))
  $fadeOut = [math]::Max(15.0, [math]::Round($keepDur - 2.0, 2))
  Write-Host ("  Mastering '{0}' from {1}s (zero vocals, pure bass drop) -> {2}" -f $rrSrc.Name, $startAt, $rrPubBgm)
  & ffmpeg -y -hide_banner -loglevel warning -ss $startAt -t $keepDur -i $rrSrc.FullName `
    -af "highpass=f=38,bass=g=-1.5:f=90,treble=g=-1.0:f=6000,loudnorm=I=-15:TP=-2.0:LRA=7,afade=t=in:st=0:d=0.45,afade=t=out:st=${fadeOut}:d=2.0,alimiter=limit=0.84" `
    -vn -c:a libmp3lame -b:a 192k $rrPubBgm
} else {
  Write-Warning "Could not find Max Brhon - Cyberpunk in $dlDir"
}

# Re-mux Robo Race preview MP4 (visuals untouched, pure instrumental BGM!)
$rrMaster = Join-Path $RawDir "_tmp_final_robo-race\master_1080p.mp4"
if ((Test-Path $rrMaster) -and (Test-Path $rrPubBgm)) {
  $vDur = [double](& ffprobe -v error -show_entries format=duration -of csv=p=0 $rrMaster).Trim()
  $afadeAt = [math]::Max(0, [math]::Round($vDur - 1.2, 2))
  $rrPrev = Join-Path $previewDir "robo-race_v2_preview.mp4"
  & ffmpeg -y -hide_banner -loglevel warning -i $rrMaster -stream_loop -1 -i $rrPubBgm `
    -map 0:v:0 -map 1:a:0 -t ("{0:0.##}" -f $vDur) `
    -af "volume=0.86,afade=t=in:st=0:d=0.35,afade=t=out:st=${afadeAt}:d=1.2,alimiter=limit=0.86" `
    -c:v copy -c:a aac -b:a 192k -shortest $rrPrev
  Write-Host "  [OK] Updated Robo Race preview: $rrPrev"
}

# 2. Re-export cohesive dark-steel Robo Sumo frames + v2/manifest.json
Write-Host "`n=== STAGE 2/3: EXPORTING COHESIVE DARK-STEEL ROBO SUMO ==="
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

$slug = "robo-sumo"
$manifestPath = Join-Path $repoDir "public\portals\$slug\footage.json"
$cfg = Get-Content $manifestPath -Raw | ConvertFrom-Json
$ver = if ($cfg.version) { $cfg.version } else { "v2" }
$fps = if ($cfg.fps) { [int]$cfg.fps } else { 20 }
$sharedGrade = $cfg.sharedGrade.ffmpegFilter

$outBase = Join-Path $repoDir "public\portals\$slug\$ver"
$outDesk = Join-Path $outBase "desktop"
$outPort = Join-Path $outBase "portrait"
$outLite = Join-Path $outBase "lite"
$tmpDir  = Join-Path $RawDir "_tmp_final_$slug"
New-Item -ItemType Directory -Path $outDesk, $outPort, $outLite, $tmpDir -Force | Out-Null

$clipFiles = @()
$shotTimings = @()
$tCursor = 0.0

for ($idx = 0; $idx -lt $cfg.chapters.Count; $idx++) {
  $ch = $cfg.chapters[$idx]
  $clipPath = Resolve-Clip $RawDir $ch.sourceClip
  $inSec  = Parse-Ts $ch.in
  $outSec = Parse-Ts $ch.out
  $rawDur = [math]::Max(0.4, [math]::Round($outSec - $inSec, 3))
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
  $segOut = Join-Path $tmpDir ("seg_v2_{0:00}_{1}.mp4" -f $idx, $ch.id)
  Write-Host ("  [{0}] {1} ({2} -> {3}, {4}s @ {5}x)" -f $ch.number, $ch.name, $ch.in, $ch.out, $outDur, $slow)

  & ffmpeg -y -hide_banner -loglevel warning -i $clipPath -vf $vf -t $outStr -an -sn -dn `
    -c:v libx264 -preset fast -crf 15 -pix_fmt yuv420p $segOut

  $clipFiles += $segOut
  $xfDur = if ($idx -lt ($cfg.chapters.Count - 1) -and $ch.xfadeDuration -and [double]$ch.xfadeDuration -gt 0) { [double]$ch.xfadeDuration } else { 0.0 }
  $chGroup = if ($ch.chapterId) { $ch.chapterId } else { $ch.id }
  $shotTimings += [PSCustomObject]@{
    chapterId = $chGroup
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

$fadeOutStart = [math]::Max(0, [math]::Round($accOffset - 0.45, 3))
$filterLines += "[merged]${sharedGrade},vignette=PI/5,fade=t=out:st=${fadeOutStart}:d=0.45[outv]"

$masterMp4 = Join-Path $tmpDir "master_1080p.mp4"
$fc = $filterLines -join ";"
& ffmpeg -y -hide_banner -loglevel warning @inputArgs -filter_complex $fc -map "[outv]" -an `
  -c:v libx264 -preset medium -crf 16 -pix_fmt yuv420p $masterMp4

$dW = [int]$cfg.exports.desktop.width;  $dH = [int]$cfg.exports.desktop.height;  $dQ = [int]$cfg.exports.desktop.quality
$pW = [int]$cfg.exports.portrait.width; $pH = [int]$cfg.exports.portrait.height; $pQ = [int]$cfg.exports.portrait.quality
$lW = [int]$cfg.exports.lite.width;     $lH = [int]$cfg.exports.lite.height;     $lQ = [int]$cfg.exports.lite.quality

Remove-Item "$outDesk\*.webp", "$outPort\*.webp", "$outLite\*.webp" -ErrorAction SilentlyContinue
& ffmpeg -y -hide_banner -loglevel warning -i $masterMp4 -vf "fps=${fps},scale=${dW}:${dH}" -c:v libwebp -quality $dQ "$outDesk\frame_%03d.webp"
& ffmpeg -y -hide_banner -loglevel warning -i $masterMp4 -vf "fps=${fps},scale=${pW}:${pH}:force_original_aspect_ratio=increase,crop=${pW}:${pH}" -c:v libwebp -quality $pQ "$outPort\frame_%03d.webp"
& ffmpeg -y -hide_banner -loglevel warning -i $masterMp4 -vf "fps=${fps},scale=${lW}:${lH}:force_original_aspect_ratio=increase,crop=${lW}:${lH}" -c:v libwebp -quality $lQ "$outLite\frame_%03d.webp"

$frameCount = (Get-ChildItem "$outDesk\*.webp").Count
$introSec = if ($cfg.heroIntroSeconds) { [double]$cfg.heroIntroSeconds } else { 2.2 }
$introEndFrame = [math]::Min($frameCount - 1, [math]::Max(18, [int][math]::Round($introSec * $fps)))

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
  slug              = $slug
  version           = $ver
  fps               = $fps
  frameCount        = $frameCount
  heroIntroEndFrame = $introEndFrame
  chapterRanges     = $chapterRanges
  desktopPath       = "/portals/$slug/$ver/desktop/frame_"
  portraitPath      = "/portals/$slug/$ver/portrait/frame_"
  litePath          = "/portals/$slug/$ver/lite/frame_"
  sharedGrade       = $sharedGrade
  generatedAt       = (Get-Date).ToString("o")
} | ConvertTo-Json -Depth 5

Set-Content -Path (Join-Path $outBase "manifest.json") -Value $outManifest -Encoding ASCII

$smPubBgm = Join-Path $repoDir "public\portals\robo-sumo\bgm.mp3"
$smPrev   = Join-Path $previewDir "robo-sumo_v2_preview.mp4"
if (Test-Path $smPubBgm) {
  $afadeAt = [math]::Max(0, [math]::Round($accOffset - 1.2, 2))
  & ffmpeg -y -hide_banner -loglevel warning -i $masterMp4 -stream_loop -1 -i $smPubBgm `
    -map 0:v:0 -map 1:a:0 -t ("{0:0.##}" -f $accOffset) `
    -af "volume=0.88,afade=t=in:st=0:d=0.45,afade=t=out:st=${afadeAt}:d=1.2,alimiter=limit=0.86" `
    -c:v copy -c:a aac -b:a 192k -shortest $smPrev
  Write-Host "  [OK] Updated Robo Sumo ($frameCount frames + BGM): $smPrev"
}

Write-Host "`n=== STAGE 3/3: DONE! Opening updated previews ==="
Start-Process $previewDir
