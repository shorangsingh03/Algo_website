<#
.SYNOPSIS
  Renders the 9-shot real-cinema Codethon preview (1080p 24fps + BGM)
  using PTS-exact trim (zero keyframe drift) + focusX/focusY/zoom cropping
  and generates a 3x3 storyboard verification sheet.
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
$sharedGrade = $cfg.sharedGrade.ffmpegFilter
$fps = 24
$tmpDir = Join-Path $RawDir "_codethon_real_tmp"
New-Item -ItemType Directory -Path $tmpDir -Force | Out-Null

$bgmCandidates = @(
  (Join-Path $repoDir "public\portals\codethon\bgm.mp3"),
  (Join-Path $RawDir "bgm.mp3")
)
$bgmPath = $bgmCandidates | Where-Object { Test-Path $_ } | Select-Object -First 1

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

$clipFiles = @()
$timings = @()
$tCursor = 0.0

Write-Host "Stage 1/3: Extracting $($cfg.chapters.Count) PTS-exact real-cinema shots..."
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
  $timings += [PSCustomObject]@{
    id     = $ch.id
    outDur = $outDur
    xfNext = $xfDur
  }
  $tCursor = [math]::Round($tCursor + $outDur - $xfDur, 3)
}

Write-Host "Stage 2/3: Stitching continuous 1080p 24fps real-cinema edit + Obsidian-Gold grade + BGM (~${tCursor}s)..."
$inputArgs = @()
$filterLines = @()
for ($i = 0; $i -lt $clipFiles.Count; $i++) {
  $inputArgs += @("-i", $clipFiles[$i])
  $filterLines += "[${i}:v]setpts=PTS-STARTPTS,fps=${fps},settb=AVTB,format=yuv420p[c${i}]"
}

$prevLabel = "[c0]"
$accOffset = $timings[0].outDur
for ($k = 1; $k -lt $clipFiles.Count; $k++) {
  $prevCh = $cfg.chapters[$k - 1]
  $xf = if ($prevCh.xfade -and $prevCh.xfade -ne "none") { $prevCh.xfade } else { "fadeblack" }
  $xfDur = $timings[$k - 1].xfNext
  if ($xfDur -le 0) { $xfDur = 0.35 }
  $offset = [math]::Round($accOffset - $xfDur, 3)
  $outLabel = if ($k -eq $clipFiles.Count - 1) { "[merged]" } else { "[x${k}]" }
  $filterLines += "${prevLabel}[c${k}]xfade=transition=${xf}:duration=${xfDur}:offset=${offset}${outLabel}"
  $prevLabel = $outLabel
  $accOffset = $offset + $timings[$k].outDur
}

$fadeOutStart = [math]::Max(0, [math]::Round($accOffset - 0.85, 3))
$filterLines += "[merged]${sharedGrade},vignette=PI/5,fade=t=in:st=0:d=0.35,fade=t=out:st=${fadeOutStart}:d=0.85[outv]"

$fc = $filterLines -join ";"
$outVideo = Join-Path $RawDir "codethon_cinema_v2_preview.mp4"

if ($bgmPath) {
  $audioFadeStart = [math]::Max(0, [math]::Round($accOffset - 1.6, 2))
  $audioIdx = $clipFiles.Count
  Write-Host "  Mixing soundtrack: $bgmPath"
  & ffmpeg -y -hide_banner -loglevel warning @inputArgs -ss 2.0 -stream_loop -1 -i $bgmPath `
    -filter_complex $fc -map "[outv]" -map "${audioIdx}:a:0" `
    -af "volume=0.74,afade=t=in:st=0:d=0.8,afade=t=out:st=${audioFadeStart}:d=1.55,alimiter=limit=0.88" `
    -t ("{0:0.##}" -f $accOffset) `
    -c:v libx264 -preset medium -crf 17 -pix_fmt yuv420p -c:a aac -b:a 192k -shortest $outVideo
} else {
  Write-Host "  (No bgm.mp3 found - rendering silent preview)"
  & ffmpeg -y -hide_banner -loglevel warning @inputArgs `
    -filter_complex $fc -map "[outv]" -an `
    -c:v libx264 -preset medium -crf 17 -pix_fmt yuv420p $outVideo
}

Write-Host "Stage 3/3: Generating 3x3 storyboard sheet..."
$sheetDir = Join-Path $RawDir "sheets_real"
New-Item -ItemType Directory -Path $sheetDir -Force | Out-Null
$outSheet = Join-Path $sheetDir "codethon_v2_storyboard.jpg"
$vInputs = @()
$vFilters = @()
for ($j = 0; $j -lt $clipFiles.Count; $j++) {
  $vInputs += @("-i", $clipFiles[$j])
  $midT = [math]::Round($timings[$j].outDur * 0.5, 2)
  $lbl = ("{0} {1}" -f $cfg.chapters[$j].number, $cfg.chapters[$j].name).Replace("'", "").Replace(":", "")
  $vFilters += "[${j}:v]trim=start=${midT}:duration=0.1,setpts=PTS-STARTPTS,scale=426:240,drawtext=fontfile='C\:/Windows/Fonts/arialbd.ttf':text='${lbl}':x=10:y=10:fontsize=16:fontcolor=#E8B35A:box=1:boxcolor=black@0.78:boxborderw=4[v${j}]"
}
$vStack = (0..($clipFiles.Count - 1) | ForEach-Object { "[v$_]" }) -join ""
$vFc = ($vFilters -join ";") + ";${vStack}xstack=inputs=9:layout=0_0|w0_0|w0+w1_0|0_h0|w0_h0|w0+w1_h0|0_h0+h3|w0_h0+h3|w0+w1_h0+h3[grid]"
& ffmpeg -y -hide_banner -loglevel error @vInputs -filter_complex $vFc -map "[grid]" -frames:v 1 -q:v 2 $outSheet

Write-Host "`nDone!"
Write-Host "  Preview Video : $outVideo (~$([math]::Round($accOffset, 1))s with BGM)"
Write-Host "  Storyboard    : $outSheet"
Start-Process $outVideo
